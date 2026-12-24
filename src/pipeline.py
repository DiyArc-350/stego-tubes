"""Embed/extract tingkat file: menggabungkan videoio dan stego.

Dipakai oleh CLI dan eksperimen, supaya alurnya hanya ada di satu tempat.
Hanya frame yang tersentuh payload yang dimuat ke memori; frame lain
dialirkan langsung dari cover ke video stego. framespread menyentuh semua
frame, jadi seluruh video dimuat.
"""
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from . import stego, videoio


@dataclass
class EmbedResult:
    key: stego.Key
    frames_used: int
    cover_frames: np.ndarray  # frame cover yang tersentuh (untuk metrik)
    stego_frames: np.ndarray  # frame yang sama setelah disisipi
    codec: str


def embed_file(cover, payload_path, method, seed, out) -> EmbedResult:
    payload = Path(payload_path).read_bytes()
    return embed_bytes(cover, payload, stego.make_key(method, seed, len(payload), Path(payload_path).name), out)


def embed_bytes(cover, payload: bytes, key, out) -> EmbedResult:
    info = videoio.probe(cover)
    capacity = stego.capacity(key.method, info.n_frames, info.shape)
    if len(payload) > capacity:
        raise stego.CapacityError(
            f"Payload {len(payload)} byte tidak muat, cover hanya {info.n_frames} frame "
            f"(kapasitas {capacity} byte)"
        )
    need = stego.frames_touched(key.method, len(payload), info.shape, info.n_frames)
    cover_frames = videoio.read_frames(cover, need, info)
    stego_frames = stego.embed(cover_frames, payload, key)
    codec = videoio.write_lossless(out, stego_frames, src=cover)
    return EmbedResult(key, need, cover_frames, stego_frames, codec)


def extract_file(stego_video, key):
    """Kembalikan (payload, status).

    status: "ok"; "length_mismatch" bila header terbaca wajar tetapi berbeda dari
    kunci; "header_corrupt" bila header tidak masuk akal (0 atau melebihi
    kapasitas) sehingga panjang dari kunci yang dipakai.
    """
    info = videoio.probe(stego_video)
    capacity = stego.capacity(key.method, info.n_frames, info.shape)
    length = stego.read_length(videoio.read_frames(stego_video, 1, info)[0], key)
    if length == 0 or length > capacity:
        status, length = "header_corrupt", key.payload_len
    else:
        status = "ok" if length == key.payload_len else "length_mismatch"
    need = stego.frames_touched(key.method, length, info.shape, info.n_frames)
    frames = videoio.read_frames(stego_video, need, info)
    return stego.extract(frames, key, length), status
