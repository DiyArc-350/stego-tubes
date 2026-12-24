"""Bandingkan framespread dan framespread-aes pada audio 10 detik, lewat file AVI sungguhan.

    python -m experiments.aes_compare kopdes danau shibuya
"""
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import pandas as pd

from src import metrics, pipeline, secure, steganalysis, videoio

ROOT = Path(__file__).resolve().parent.parent
PASSWORD = "password khusus pengujian"


def measure(name, method, tmp):
    cover, audio, out = ROOT / "data/cover" / f"{name}.mp4", ROOT / "data/audio/a10.wav", Path(tmp) / "s.avi"
    wrong_rejected = None
    t0 = time.perf_counter()
    if method == secure.METHOD:
        res, public = secure.embed_file(cover, audio, PASSWORD, out)
        t1 = time.perf_counter()
        data = secure.extract_file(out, public, PASSWORD)
        t2 = time.perf_counter()
        try:
            secure.extract_file(out, public, PASSWORD + "x")
            wrong_rejected = False
        except secure.PasswordError:
            wrong_rejected = True
    else:
        res = pipeline.embed_file(cover, audio, method, 12345, out)
        t1 = time.perf_counter()
        data = pipeline.extract_file(out, res.key)[0]
        t2 = time.perf_counter()
    gaps = np.array([steganalysis.rs_gap(f) for f in res.stego_frames])
    mse = np.mean([np.mean((c.astype(float) - s) ** 2) for c, s in zip(res.cover_frames, res.stego_frames)])
    return dict(cover=name, method=method, hash_match=metrics.hash_match(audio.read_bytes(), data),
                wrong_password_rejected=wrong_rejected, psnr_video=10 * np.log10(255 ** 2 / mse),
                rs_gap_max=gaps.max(), rs_gap_video=gaps.mean(), chi2_frame0=steganalysis.chi2_pvalue(res.stego_frames[0]),
                embed_s=t1 - t0, extract_s=t2 - t1)


if __name__ == "__main__":
    rows = []
    for name in sys.argv[1:]:
        for method in ("framespread", secure.METHOD):
            with tempfile.TemporaryDirectory(dir=ROOT / "results") as tmp:
                rows.append(measure(name, method, tmp))
    table = pd.DataFrame(rows)
    table.to_csv(ROOT / "results" / "aes_compare.csv", index=False)
    print(table.round(3).to_string())
