import numpy as np
import pytest

from src import cli, pipeline, stego, videoio


@pytest.fixture
def cover(tmp_path):
    frames = np.random.default_rng(3).integers(0, 256, (5, 64, 64, 3), dtype=np.uint8)
    path = tmp_path / "cover.avi"
    videoio.write_lossless(path, frames)
    return path


@pytest.fixture
def payload(tmp_path):
    path = tmp_path / "secret.wav"
    path.write_bytes(np.random.default_rng(4).integers(0, 256, 3000, dtype=np.uint8).tobytes())
    return path


@pytest.mark.parametrize("method", stego.METHODS)
def test_file_roundtrip(tmp_path, cover, payload, method):
    res = pipeline.embed_file(cover, payload, method, 12345, tmp_path / "s.avi")
    data, status = pipeline.extract_file(tmp_path / "s.avi", res.key)
    assert (data, status) == (payload.read_bytes(), "ok")


def test_crf0_libx264rgb_is_lossless(tmp_path, cover, payload):
    res = pipeline.embed_file(cover, payload, "xor", 1, tmp_path / "s.avi")
    videoio.reencode(tmp_path / "s.avi", tmp_path / "s.mp4", 0)
    assert pipeline.extract_file(tmp_path / "s.mp4", res.key)[0] == payload.read_bytes()


def test_payload_larger_than_video_rejected(tmp_path, cover):
    big = tmp_path / "big.wav"
    big.write_bytes(bytes(5 * 64 * 64 * 3 // 8))
    with pytest.raises(stego.CapacityError):
        pipeline.embed_file(cover, big, "sequential", 1, tmp_path / "s.avi")


def test_cli_embed_extract(tmp_path, cover, payload):
    out, key, got = tmp_path / "s.avi", tmp_path / "k.json", tmp_path / "got.wav"
    assert cli.main(["embed", "--cover", str(cover), "--audio", str(payload), "--method", "randompos",
                     "--seed", "7", "--out", str(out), "--key", str(key)]) == 0
    assert cli.main(["extract", "--stego", str(out), "--key", str(key), "--out", str(got)]) == 0
    assert got.read_bytes() == payload.read_bytes()
