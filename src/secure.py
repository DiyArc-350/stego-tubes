"""Metode dengan AES-256-GCM: framespread-aes dan framespread-v2-aes.

framespread-aes: payload dienkripsi, lalu disebar seperti framespread.
framespread-v2-aes: zlib, AES-256-GCM, sebar rata, lalu LSB matching seperti framespread-v2.

Password + salt acak masuk ke scrypt dan menghasilkan 64 byte: 32 byte kunci AES dan 32 byte seed
posisi. File kunci hanya berisi salt, nonce, dan panjang data, yang tidak rahasia. Password tidak
pernah disimpan.
"""
import json
import os
import zlib
from dataclasses import asdict, dataclass
from pathlib import Path

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt

from . import pipeline, stego, v2, videoio

METHOD = "framespread-aes"
METHOD_V2 = "framespread-v2-aes"
METHODS = (METHOD, METHOD_V2)
MIN_PASSWORD = 12


class PasswordError(ValueError):
    pass


@dataclass
class PublicKey:
    """Isi file kunci JSON. salt dan nonce dalam heksadesimal."""
    method: str
    salt: str
    nonce: str
    payload_len: int  # panjang ciphertext, termasuk tag 16 byte
    filename: str

    def save(self, path):
        Path(path).write_text(json.dumps(asdict(self), indent=2), encoding="utf-8")


def is_key_file(path) -> bool:
    return json.loads(Path(path).read_text(encoding="utf-8")).get("method") in METHODS


def load_key(path) -> PublicKey:
    return PublicKey(**json.loads(Path(path).read_text(encoding="utf-8")))


def _derive(password, public):
    """Kembalikan (AESGCM, kunci posisi untuk modul stego)."""
    raw = Scrypt(salt=bytes.fromhex(public.salt), length=64, n=2**17, r=8, p=1).derive(password.encode())
    position = stego.Key(public.method, int.from_bytes(raw[32:], "big"), public.payload_len, public.filename)
    return AESGCM(raw[:32]), position


def _aad(method):
    """Ikat nama metode ke tag, supaya file kunci yang metodenya diganti ditolak. framespread-aes tetap tanpa AAD."""
    return method.encode() if method == METHOD_V2 else None


def encrypt(payload: bytes, password: str, filename: str, method=METHOD):
    """Kembalikan (ciphertext, PublicKey, kunci posisi). Salt dan nonce selalu baru."""
    if len(password) < MIN_PASSWORD:
        raise PasswordError(f"Password minimal {MIN_PASSWORD} karakter")
    if method == METHOD_V2:
        payload = zlib.compress(payload, 9)
    public = PublicKey(method, os.urandom(16).hex(), os.urandom(12).hex(), len(payload) + 16, filename)
    aes, position = _derive(password, public)
    return aes.encrypt(bytes.fromhex(public.nonce), payload, _aad(method)), public, position


def embed_file(cover, payload_path, password, out, method=METHOD):
    """Kembalikan (EmbedResult, PublicKey)."""
    path = Path(payload_path)
    cipher, public, position = encrypt(path.read_bytes(), password, path.name, method)
    if method == METHOD_V2:
        frames = videoio.read_frames(cover)
        stego_frames = v2.match(frames, stego.embed(frames, cipher, position), position.seed)
        codec = videoio.write_lossless(out, stego_frames, src=cover)
        return pipeline.EmbedResult(position, len(frames), frames, stego_frames, codec), public
    return pipeline.embed_bytes(cover, cipher, position, out), public


def extract_file(stego_video, public, password) -> bytes:
    """Payload asli, atau PasswordError bila password salah atau data berubah."""
    aes, position = _derive(password, public)
    cipher, _ = pipeline.extract_file(stego_video, position)
    try:
        data = aes.decrypt(bytes.fromhex(public.nonce), cipher, _aad(public.method))
    except InvalidTag:
        raise PasswordError("Password salah, atau video/file kunci sudah berubah. Tidak ada file yang ditulis.") from None
    return zlib.decompress(data) if public.method == METHOD_V2 else data
