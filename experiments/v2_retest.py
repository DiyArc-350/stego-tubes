"""python -m experiments.v2_retest <video> [folder repo stevejowett]: v2 dengan kunci dan audio lain, stevejowett, dan kapasitas."""
import io
import sys
import zlib
from pathlib import Path

import numpy as np
import pandas as pd

from experiments.v2_experiment import DETECTORS, auc
from src import stego, v2, videoio
from experiments.v2_temporal import temporal


def measure(frames):
    return {**{k: np.array([f(x) for x in frames]) for k, f in DETECTORS.items()}, "temporal": temporal(frames)}


def steve(c, wav, repo):
    """Blob asli stevejowett (zlib + AES-GCM), LSB 1 bit pada RGB. Kembalikan (stego, jumlah frame terisi)."""
    sys.path.insert(0, repo)
    from videostego import bitstream, container, crypto, lsb
    pw, blob = "password khusus pengujian", io.BytesIO()
    pending = container.write_blob(crypto.iter_record(wav), pw, blob)
    container.finalize_blob(blob, pending, 1, 1, 1)
    bits, n, seed, s = np.unpackbits(np.frombuffer(blob.getvalue(), np.uint8)), c[0].size, crypto.permutation_seed(pw), c.copy()
    for i, o in enumerate(range(0, len(bits), n)):
        f = bytearray(c[i].tobytes())
        lsb.embed_bits(f, bits[o:o + n], bitstream.frame_permutation(seed, i, n), 1)
        s[i] = np.frombuffer(f, np.uint8).reshape(c[i].shape)
    return s, i + 1


def largest_fit(raw, limit):
    """Panjang raw terbesar (kelipatan 4 byte) yang hasil zlib-nya masih muat."""
    lo, hi = 0, len(raw) // 4
    while hi - lo > 2000:  # ketelitian 8 KB, sekitar 0,05 detik audio
        mid = (lo + hi) // 2
        lo, hi = (mid, hi) if len(zlib.compress(raw[:mid * 4], 9)) <= limit else (lo, mid)
    return lo * 4


def main(name, repo=None):
    c = videoio.read_frames(f"data/cover/{name}.mp4")
    base = measure(c)
    rows = []

    def add(method, audio, seed, s, exact, used, payload):
        got = measure(s)
        mse = np.mean([np.mean((a.astype(np.int16) - b) ** 2.0) for a, b in zip(c, s)])
        rows.append(dict(video=name, method=method, audio=audio, seed=seed, exact=exact, payload=payload, frames_used=used,
                         psnr=10 * np.log10(65025 / mse), rs_max=got["rs"].max(), rs_video=got["rs"].mean(),
                         over=int((got["rs"] > base["rs"].max()).sum()), rs_max_cover=base["rs"].max(), rs_video_cover=base["rs"].mean(),
                         **{f"auc_{k}": auc(base[k], got[k]) for k in got},
                         **{f"auc_isi_{k}": auc(base[k][:used], got[k][:used]) for k in got}))

    for path, seed in (("data/audio/a10.wav", 2024), ("data/audio/a10.wav", 987654321),
                       ("data/baru/v2/suara_kopdes.wav", 12345), ("data/baru/v2/suara_shibuya.wav", 12345)):
        audio, wav = Path(path).stem, Path(path).read_bytes()
        s, key = v2.embed(c, wav, seed)
        add("v2", audio, seed, s, v2.extract(s, key) == wav, len(c), key.payload_len)
    if repo:
        s, used = steve(c, "data/audio/a10.wav", repo)
        add("stevejowett (RGB)", "a10", "", s, "", used, "")

    raw = Path("data/baru/v2/panjang.wav").read_bytes()
    raw = raw[:44] + raw[44:] * 5
    limit = stego.capacity("framespread", len(c), c.shape[1:])
    n = largest_fit(raw, limit)
    s, key = v2.embed(c, raw[:n], 12345)
    ok = v2.extract(s, key) == raw[:n]
    try:
        v2.embed(c, raw[:n + 400_000], 12345)
        rejected = False
    except stego.CapacityError:
        rejected = True
    pd.DataFrame(rows).to_csv(f"results/v2/retest_{name}.csv", index=False)
    print(f"{name}: kapasitas v2 {n / 176400:.1f} detik (tanpa zlib {limit / 176400:.1f}), utuh {ok}, kelebihan ditolak {rejected}", flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
