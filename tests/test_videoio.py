import numpy as np

from src import videoio


def test_lossless_roundtrip_bit_exact(tmp_path):
    frames = np.random.default_rng(0).integers(0, 256, (5, 64, 64, 3), dtype=np.uint8)
    out = tmp_path / "a.avi"

    assert videoio.write_lossless(out, frames) == "ffv1"
    assert np.array_equal(videoio.read_frames(out), frames)


def test_head_replaces_only_first_frames(tmp_path):
    rng = np.random.default_rng(1)
    cover = rng.integers(0, 256, (6, 32, 48, 3), dtype=np.uint8)
    head = rng.integers(0, 256, (2, 32, 48, 3), dtype=np.uint8)
    videoio.write_lossless(tmp_path / "cover.avi", cover)

    videoio.write_lossless(tmp_path / "stego.avi", head, src=tmp_path / "cover.avi")

    got = videoio.read_frames(tmp_path / "stego.avi")
    assert np.array_equal(got[:2], head)
    assert np.array_equal(got[2:], cover[2:])
