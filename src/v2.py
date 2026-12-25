"""framespread-v2: kompres zlib, lalu sebar rata ke semua frame dengan LSB matching.

LSB matching: bila bit terakhir piksel tidak cocok dengan pesan, piksel ditambah atau dikurangi 1
secara acak. Bit terakhirnya sama dengan LSB biasa, jadi ekstraksi tidak berubah. Yang hilang adalah
pasangan nilai (2k, 2k+1) yang dicari RS dan chi-square.
"""
import json
import zlib
from pathlib import Path

import numpy as np

from . import stego, videoio
from .pipeline import EmbedResult

METHOD = "framespread-v2"


class ExtractError(ValueError):
    pass


def match(cover: np.ndarray, replaced: np.ndarray, seed) -> np.ndarray:
    """Ubah hasil LSB replacement menjadi LSB matching."""
    out = cover.copy()
    for i in range(len(cover)):
        changed = np.flatnonzero(cover[i] != replaced[i])
        old = cover[i].reshape(-1)[changed].astype(np.int16)
        step = stego._rng(seed, f"sign{i}").integers(0, 2, len(changed)) * 2 - 1
        step[old == 0] = 1
        step[old == 255] = -1
        out[i].reshape(-1)[changed] = old + step
    return out


def embed(frames, payload: bytes, seed, filename="audio.wav", compress=True, matching=True):
    """Kembalikan (frame stego, kunci). Opsi hanya untuk mengukur pengaruh tiap bagian."""
    data = zlib.compress(payload, 9) if compress else payload
    key = stego.Key(METHOD, int(seed), len(data), filename)
    out = stego.embed(frames, data, key)
    return (match(frames, out, seed) if matching else out), key


def extract(frames, key, compress=True) -> bytes:
    length = stego.read_length(frames[0], key)
    if length != key.payload_len:
        raise ExtractError("Kunci salah atau video rusak")
    data = stego.extract(frames, key, length)
    try:
        return zlib.decompress(data) if compress else data
    except zlib.error as err:
        raise ExtractError("Kunci salah atau video rusak") from err


def is_key_file(path) -> bool:
    return json.loads(Path(path).read_text(encoding="utf-8")).get("method") == METHOD


def embed_file(cover, audio, seed, out) -> EmbedResult:
    frames = videoio.read_frames(cover)
    stego_frames, key = embed(frames, Path(audio).read_bytes(), seed, Path(audio).name)
    codec = videoio.write_lossless(out, stego_frames, src=cover)
    return EmbedResult(key, len(frames), frames, stego_frames, codec)


def extract_file(video, key) -> bytes:
    return extract(videoio.read_frames(video), key)
