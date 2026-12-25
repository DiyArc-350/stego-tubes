"""Inti steganografi LSB: header, urutan slot, dan lima metode. Tanpa I/O.

Slot LSB = urutan C dari frame.reshape(-1) (baris, kolom, channel), frame demi
frame, 1 bit per channel. 32 slot pertama frame 0 selalu berisi header:
panjang payload (uint32 big-endian, byte), dienkripsi dengan seed kecuali pada
sequential yang memang tanpa kunci. Setiap metode = (transformasi byte,
tata letak slot):

    sequential  identitas         berurutan
    bitshuffle  permutasi bit     berurutan
    xor         keystream SHA-256 berurutan
    randompos   identitas         acak per frame
    framespread keystream SHA-256 dibagi rata ke semua frame, acak per frame

Empat metode pertama mengisi frame sampai penuh satu per satu. framespread
menyentuh semua frame, jadi embed/extract harus diberi seluruh video.
"""
import hashlib
import json
from dataclasses import asdict, dataclass
from math import ceil

import numpy as np

HEADER_BITS = 32
METHODS = ("sequential", "bitshuffle", "xor", "randompos", "framespread")
# *-aes: payload sudah dienkripsi secure.py; framespread-v2: lewat v2.py
SPREAD = ("framespread", "framespread-aes", "framespread-v2", "framespread-v2-aes")


class CapacityError(ValueError):
    pass


@dataclass
class Key:
    method: str
    seed: int
    payload_len: int
    filename: str
    perms: list | None = None  # hanya bitshuffle: 10 permutasi range(8)

    def save(self, path):
        with open(path, "w", encoding="utf-8") as f:
            json.dump(asdict(self), f, indent=2)

    @classmethod
    def load(cls, path):
        with open(path, encoding="utf-8") as f:
            return cls(**json.load(f))


def _rng(seed, tag):
    """RNG deterministik per (seed, tag); seed diturunkan lewat SHA-256."""
    digest = hashlib.sha256(f"{seed}:{tag}".encode()).digest()
    return np.random.default_rng(int.from_bytes(digest[:8], "big"))


def make_key(method, seed, payload_len, filename) -> Key:
    if method not in METHODS:
        raise ValueError(f"Metode tidak dikenal: {method}. Pilihan: {', '.join(METHODS)}")
    perms = None
    if method == "bitshuffle":
        rng = _rng(seed, "bitshuffle")
        perms = [rng.permutation(8).tolist() for _ in range(10)]
    return Key(method, int(seed), int(payload_len), filename, perms)


def slots_per_frame(frame_shape) -> int:
    return int(np.prod(frame_shape))


def frames_needed(payload_len, frame_shape) -> int:
    return ceil((HEADER_BITS + 8 * payload_len) / slots_per_frame(frame_shape))


def frames_touched(method, payload_len, frame_shape, n_frames) -> int:
    """Jumlah frame awal yang harus dimuat untuk embed/extract."""
    return n_frames if method in SPREAD else frames_needed(payload_len, frame_shape)


def capacity(method, n_frames, frame_shape) -> int:
    """Payload terbesar (byte) yang muat."""
    slots = slots_per_frame(frame_shape)
    if method in SPREAD:  # dibagi rata, jadi frame 0 yang memuat header membatasi semua frame
        return n_frames * (slots - HEADER_BITS) // 8
    return (n_frames * slots - HEADER_BITS) // 8


# --- transformasi byte -------------------------------------------------------

def _keystream(seed, n) -> np.ndarray:
    seed_bytes = str(seed).encode()
    blocks = b"".join(
        hashlib.sha256(seed_bytes + i.to_bytes(8, "big")).digest() for i in range(ceil(n / 32))
    )
    return np.frombuffer(blocks[:n], np.uint8)


def _byte_perms(key, n) -> np.ndarray:
    # bit di posisi j pada byte ke-i pindah ke posisi perms[i % 10][j]
    return np.asarray(key.perms, dtype=np.int64)[np.arange(n) % 10]


def _encode(data: np.ndarray, key) -> np.ndarray:
    if key.method in ("xor", "framespread", "framespread-v2"):
        return data ^ _keystream(key.seed, len(data))
    if key.method == "bitshuffle":
        bits = np.unpackbits(data[:, None], axis=1)
        out = np.empty_like(bits)
        np.put_along_axis(out, _byte_perms(key, len(data)), bits, axis=1)
        return np.packbits(out, axis=1).ravel()
    return data


def _decode(data: np.ndarray, key) -> np.ndarray:
    if key.method in ("xor", "framespread", "framespread-v2"):
        return data ^ _keystream(key.seed, len(data))
    if key.method == "bitshuffle":
        bits = np.unpackbits(data[:, None], axis=1)
        return np.packbits(np.take_along_axis(bits, _byte_perms(key, len(data)), axis=1), axis=1).ravel()
    return data


# --- tata letak slot ---------------------------------------------------------

def _spread_slots(key, n_bits, slots, n_frames):
    """framespread: setiap frame mendapat jumlah bit yang sama (selisih paling banyak 1)."""
    size, extra = divmod(n_bits, n_frames)
    for frame in range(n_frames):
        start = HEADER_BITS if frame == 0 else 0
        take = size + (frame < extra)
        yield frame, start + _rng(key.seed, f"spread{frame}").permutation(slots - start)[:take]


def _payload_slots(key, n_bits, slots, n_frames):
    """Hasilkan (frame_idx, indeks slot) berurutan sampai n_bits terpenuhi.

    Slot header (0..31 frame 0) tidak pernah dipakai payload.
    """
    if key.method in SPREAD:
        yield from _spread_slots(key, n_bits, slots, n_frames)
        return
    frame, start, remaining = 0, HEADER_BITS, n_bits
    while remaining > 0:
        take = min(slots - start, remaining)
        if key.method == "randompos":
            # permutasi slot milik frame ini saja (bukan seluruh video: hemat memori)
            idx = start + _rng(key.seed, f"frame{frame}").permutation(slots - start)[:take]
        else:
            idx = np.arange(start, start + take)
        yield frame, idx
        frame, start, remaining = frame + 1, 0, remaining - take


def _check_capacity(frames, payload_len, method):
    limit = capacity(method, len(frames), frames.shape[1:])
    if payload_len > limit:
        raise CapacityError(
            f"Payload {payload_len} byte melebihi kapasitas {limit} byte "
            f"({len(frames)} frame, {frames.shape[2]}x{frames.shape[1]})"
        )


def _crypt_header(data: np.ndarray, key) -> np.ndarray:
    """XOR 4 byte header dengan keystream terpisah dari payload; dipanggil dua kali = semula."""
    return data if key.method == "sequential" else data ^ _keystream(f"{key.seed}:header", 4)


# --- antarmuka ---------------------------------------------------------------

def embed(frames: np.ndarray, payload: bytes, key) -> np.ndarray:
    """Sisipkan header + payload ke LSB. Mengembalikan salinan frame."""
    _check_capacity(frames, len(payload), key.method)
    out = frames.copy()
    flat = out.reshape(len(out), -1)
    slots = flat.shape[1]

    header = np.unpackbits(_crypt_header(np.array([len(payload)], ">u4").view(np.uint8), key))
    flat[0, :HEADER_BITS] = (flat[0, :HEADER_BITS] & 0xFE) | header

    bits = np.unpackbits(_encode(np.frombuffer(payload, np.uint8), key))
    pos = 0
    for f, idx in _payload_slots(key, len(bits), slots, len(out)):
        flat[f, idx] = (flat[f, idx] & 0xFE) | bits[pos:pos + len(idx)]
        pos += len(idx)
    return out


def read_length(frame0: np.ndarray, key) -> int:
    """Panjang payload (byte) dari header di frame 0; kunci salah memberi angka acak."""
    bits = frame0.reshape(-1)[:HEADER_BITS] & 1
    return int(_crypt_header(np.packbits(bits), key).view(">u4")[0])


def extract(frames: np.ndarray, key, length: int) -> bytes:
    """Ambil `length` byte payload dan balikkan transformasi metode."""
    _check_capacity(frames, length, key.method)
    flat = frames.reshape(len(frames), -1)
    bits = np.concatenate(
        [flat[f, idx] & 1 for f, idx in _payload_slots(key, 8 * length, flat.shape[1], len(frames))]
        or [np.empty(0, np.uint8)]
    )
    return _decode(np.packbits(bits), key).tobytes()
