import json

import numpy as np
import pytest

from src import cli, secure, stego, videoio

PASSWORD = "kata sandi uji 2026"
WAV = np.random.default_rng(4).integers(0, 256, 3000, dtype=np.uint8).tobytes()


@pytest.fixture
def files(tmp_path):
    frames = np.random.default_rng(3).integers(0, 256, (5, 64, 64, 3), dtype=np.uint8)
    videoio.write_lossless(tmp_path / "cover.avi", frames)
    (tmp_path / "a.wav").write_bytes(WAV)
    return tmp_path


@pytest.fixture(params=secure.METHODS)
def embedded(files, request):
    res, public = secure.embed_file(files / "cover.avi", files / "a.wav", PASSWORD, files / "s.avi", request.param)
    return files, res, public


def test_roundtrip_and_wrong_password(embedded):
    d, res, public = embedded
    assert res.frames_used == 5
    assert secure.extract_file(d / "s.avi", public, PASSWORD) == WAV
    with pytest.raises(secure.PasswordError):
        secure.extract_file(d / "s.avi", public, PASSWORD + "x")


def test_one_flipped_payload_bit_is_rejected(embedded):
    d, res, public = embedded
    _, position = secure._derive(PASSWORD, public)
    frames = res.stego_frames.copy()
    frame, idx = next(iter(stego._payload_slots(position, 8 * public.payload_len, 64 * 64 * 3, 5)))
    frames.reshape(5, -1)[frame, idx[0]] ^= 1
    videoio.write_lossless(d / "rusak.avi", frames)
    with pytest.raises(secure.PasswordError):
        secure.extract_file(d / "rusak.avi", public, PASSWORD)


def test_swapped_method_in_key_file_is_rejected(embedded):
    d, _, public = embedded
    public.method = next(m for m in secure.METHODS if m != public.method)
    with pytest.raises(secure.PasswordError):
        secure.extract_file(d / "s.avi", public, PASSWORD)


def test_v2_uses_lsb_matching(files):
    res, public = secure.embed_file(files / "cover.avi", files / "a.wav", PASSWORD, files / "s.avi", secure.METHOD_V2)
    step = res.stego_frames.astype(int) - res.cover_frames
    even = (res.cover_frames % 2 == 0) & (step != 0)
    assert np.abs(step).max() == 1 and (step[even] < 0).any()  # LSB biasa hanya menaikkan nilai genap


def test_same_password_gives_new_key_each_time():
    (c1, p1, k1), (c2, p2, k2) = (secure.encrypt(WAV, PASSWORD, "a.wav") for _ in range(2))
    assert p1.salt != p2.salt and k1.seed != k2.seed and c1 != c2


def test_short_password_rejected():
    with pytest.raises(secure.PasswordError):
        secure.encrypt(WAV, "12345", "a.wav")


def test_too_large_rejected(files):
    limit = stego.capacity(secure.METHOD, 5, (64, 64, 3))
    (files / "a.wav").write_bytes(bytes(limit - 15))  # tag 16 byte membuatnya lebih 1 byte
    with pytest.raises(stego.CapacityError):
        secure.embed_file(files / "cover.avi", files / "a.wav", PASSWORD, files / "s.avi")


@pytest.mark.parametrize("method", secure.METHODS)
def test_cli(files, monkeypatch, method):
    typed = []
    monkeypatch.setattr(cli.getpass, "getpass", lambda _: typed.pop(0))
    embed = ["embed", "--cover", str(files / "cover.avi"), "--audio", str(files / "a.wav"), 
             "--out", str(files / "s.avi"), "--key", str(files / "k.json")]
    if method != secure.METHOD_V2:  # metode default
        embed += ["--method", method]
    extract = ["extract", "--stego", str(files / "s.avi"), "--key", str(files / "k.json"), "--out", str(files / "o.wav")]
    typed[:] = [PASSWORD, "salah ketik ulang"]
    assert cli.main(embed) == 1 and not (files / "s.avi").exists()
    typed[:] = [PASSWORD, PASSWORD]
    assert cli.main(embed) == 0
    text = (files / "k.json").read_text()
    assert json.loads(text)["method"] == method
    assert set(json.loads(text)) == {"method", "salt", "nonce", "payload_len", "filename"} and PASSWORD not in text
    typed[:] = ["password yang salah"]
    assert cli.main(extract) == 1 and not (files / "o.wav").exists()
    typed[:] = [PASSWORD]
    assert cli.main(extract) == 0 and (files / "o.wav").read_bytes() == WAV
    with pytest.raises(SystemExit):
        cli.main([*embed, "--seed", "1"])
    with pytest.raises(SystemExit):
        cli.main([*embed, "--method", "framespread"])  # tanpa --seed
