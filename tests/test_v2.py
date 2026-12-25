import numpy as np
import pytest

from src import cli, stego, v2, videoio

RNG = np.random.default_rng(1)
FRAMES = RNG.integers(0, 256, (5, 64, 64, 3), dtype=np.uint8)
FRAMES[:, :8] = 0      # tepi rentang: tidak boleh melipat ke 255
FRAMES[:, 8:16] = 255
PAYLOAD = bytes(range(200)) * 15


@pytest.mark.parametrize("compress", [True, False])
@pytest.mark.parametrize("matching", [True, False])
def test_roundtrip(compress, matching):
    before = FRAMES.copy()
    s, key = v2.embed(FRAMES, PAYLOAD, 7, compress=compress, matching=matching)
    assert v2.extract(s, key, compress) == PAYLOAD
    assert np.abs(s.astype(int) - FRAMES).max() == 1 and (FRAMES == before).all()


def test_matching_changes_same_pixels_in_both_directions():
    a, _ = v2.embed(FRAMES, PAYLOAD, 7, compress=False, matching=False)
    b, _ = v2.embed(FRAMES, PAYLOAD, 7, compress=False)
    assert ((a != FRAMES) == (b != FRAMES)).all()
    mid = (FRAMES > 0) & (FRAMES < 255) & (FRAMES % 2 == 0) & (b != FRAMES)
    assert (b[mid] < FRAMES[mid]).any() and (b[mid] > FRAMES[mid]).any()  # replacement hanya bisa naik di sini


def test_wrong_key_and_damage_rejected():
    s, key = v2.embed(FRAMES, PAYLOAD, 7)
    with pytest.raises(v2.ExtractError):
        v2.extract(s, stego.Key(v2.METHOD, 8, key.payload_len, "a"))
    with pytest.raises(v2.ExtractError):
        v2.extract(s ^ np.uint8(1), key)


def test_too_large_rejected():
    with pytest.raises(stego.CapacityError):
        v2.embed(FRAMES, RNG.bytes(5 * 64 * 64 * 3 // 8), 7)


def test_cli(tmp_path):
    cover, wav, s, k, o = (tmp_path / n for n in ("c.avi", "a.wav", "s.avi", "k.json", "o.wav"))
    videoio.write_lossless(cover, FRAMES)
    wav.write_bytes(PAYLOAD)
    extract = ["extract", "--stego", str(s), "--key", str(k), "--out", str(o)]
    assert cli.main(["embed", "--cover", str(cover), "--audio", str(wav), "--method", v2.METHOD, "--seed", "12345",
                     "--out", str(s), "--key", str(k)]) == 0
    assert v2.is_key_file(k)
    assert cli.main(extract) == 0 and o.read_bytes() == PAYLOAD
    o.unlink()
    k.write_text(k.read_text().replace("12345", "54321"))
    assert cli.main(extract) == 1 and not o.exists()
