import numpy as np
import pytest

from src import stego

RNG = np.random.default_rng(42)
FRAMES = RNG.integers(0, 256, (5, 64, 64, 3), dtype=np.uint8)
PAYLOAD = RNG.integers(0, 256, 4000, dtype=np.uint8).tobytes()  # memakai >1 frame


@pytest.mark.parametrize("method", stego.METHODS)
def test_roundtrip(method):
    key = stego.make_key(method, 12345, len(PAYLOAD), "a.wav")
    out = stego.embed(FRAMES, PAYLOAD, key)

    assert stego.read_length(out[0], key) == len(PAYLOAD)
    assert stego.extract(out, key, len(PAYLOAD)) == PAYLOAD
    # hanya LSB yang boleh berubah
    assert np.all((out ^ FRAMES) <= 1)


def test_sequential_header_is_plain_and_first():
    key = stego.make_key("sequential", 1, len(PAYLOAD), "a.wav")
    out = stego.embed(FRAMES, PAYLOAD, key)
    bits = out[0].reshape(-1)[:32] & 1
    assert int("".join(map(str, bits)), 2) == len(PAYLOAD)


def test_payload_too_large_rejected():
    capacity = (FRAMES.size - 32) // 8
    key = stego.make_key("sequential", 1, capacity + 1, "a.wav")
    with pytest.raises(stego.CapacityError):
        stego.embed(FRAMES, bytes(capacity + 1), key)


def test_exact_capacity_fits():
    capacity = (FRAMES.size - 32) // 8
    data = bytes(range(256)) * (capacity // 256) + bytes(capacity % 256)
    key = stego.make_key("randompos", 7, capacity, "a.wav")
    assert stego.extract(stego.embed(FRAMES, data, key), key, capacity) == data


def test_framespread_capacity_limit():
    limit = stego.capacity("framespread", len(FRAMES), FRAMES.shape[1:])
    data = RNG.integers(0, 256, limit, dtype=np.uint8).tobytes()
    key = stego.make_key("framespread", 7, limit, "a.wav")
    assert stego.extract(stego.embed(FRAMES, data, key), key, limit) == data
    with pytest.raises(stego.CapacityError):
        stego.embed(FRAMES, data + b"\0", key)


def test_framespread_fills_every_frame_evenly():
    key = stego.make_key("framespread", 7, len(PAYLOAD), "a.wav")
    slots = FRAMES[0].size
    parts = [idx for _, idx in stego._payload_slots(key, 8 * len(PAYLOAD) + 3, slots, len(FRAMES))]
    sizes = [len(i) for i in parts]
    assert len(sizes) == len(FRAMES) and sum(sizes) == 8 * len(PAYLOAD) + 3
    assert max(sizes) - min(sizes) <= 1
    assert parts[0].min() >= stego.HEADER_BITS  # slot header tidak tersentuh
    assert all(len(set(i.tolist())) == len(i) for i in parts)


@pytest.mark.parametrize("method", ["bitshuffle", "xor", "randompos", "framespread"])
def test_wrong_key_does_not_recover(method):
    key = stego.make_key(method, 12345, len(PAYLOAD), "a.wav")
    wrong = stego.make_key(method, 54321, len(PAYLOAD), "a.wav")
    out = stego.embed(FRAMES, PAYLOAD, key)
    assert stego.extract(out, wrong, len(PAYLOAD)) != PAYLOAD


def test_sequential_has_no_secret():
    # sequential tidak memakai seed: kunci "salah" tetap membuka payload
    key = stego.make_key("sequential", 12345, len(PAYLOAD), "a.wav")
    wrong = stego.make_key("sequential", 54321, len(PAYLOAD), "a.wav")
    assert stego.extract(stego.embed(FRAMES, PAYLOAD, key), wrong, len(PAYLOAD)) == PAYLOAD


def test_key_roundtrip_json(tmp_path):
    key = stego.make_key("bitshuffle", 9, 10, "a.wav")
    key.save(tmp_path / "k.json")
    assert stego.Key.load(tmp_path / "k.json") == key
    assert sorted(key.perms[0]) == list(range(8)) and len(key.perms) == 10


@pytest.mark.parametrize("method", ["bitshuffle", "xor", "randompos", "framespread"])
def test_header_is_encrypted(method):
    key = stego.make_key(method, 12345, len(PAYLOAD), "a.wav")
    out = stego.embed(FRAMES, PAYLOAD, key)
    plain = int(np.packbits(out[0].reshape(-1)[:32] & 1).view(">u4")[0])
    wrong = stego.make_key(method, 54321, len(PAYLOAD), "a.wav")
    assert plain != len(PAYLOAD)
    assert stego.read_length(out[0], wrong) != len(PAYLOAD)
