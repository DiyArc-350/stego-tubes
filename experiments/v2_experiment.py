"""python -m experiments.v2_experiment <video>: ukur pengaruh zlib dan LSB matching, tulis results/v2/<video>.csv."""
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import rankdata

from src import detect, steganalysis, stego, v2, videoio

DETECTORS = {"rs": steganalysis.rs_gap, "hcf": detect.hcf, "flat": detect.flat}
VARIANTS = {"framespread": (False, False), "+zlib": (True, False), "+matching": (False, True), "v2 (keduanya)": (True, True)}


def auc(a, b):
    """0,5 = frame asli dan stego tidak bisa dibedakan detektor ini; 1 = selalu bisa."""
    r = rankdata(np.concatenate([a, b]))[len(a):].sum()
    u = (r - len(b) * (len(b) + 1) / 2) / (len(a) * len(b))
    return max(u, 1 - u)


def main(name):
    path = f"data/cover/{name}.mp4"
    c = videoio.read_frames(path)
    base = {k: np.array([f(x) for x in c]) for k, f in DETECTORS.items()}
    rows = [dict(video=name, method="video asli", rs_max=base["rs"].max(), rs_video=base["rs"].mean(),
                 chi2_max=max(steganalysis.chi2_pvalue(x) for x in c[::10]))]
    for sec in (5, 10):
        wav = Path(f"data/audio/a{sec}.wav").read_bytes()
        for label, (compress, matching) in VARIANTS.items():
            t = time.perf_counter()
            s, key = v2.embed(c, wav, 12345, compress=compress, matching=matching)
            took = time.perf_counter() - t
            if label.startswith("v2"):  # lewat file AVI sungguhan
                with tempfile.TemporaryDirectory(dir="results/work") as d:
                    videoio.write_lossless(Path(d) / "s.avi", s, src=path)
                    s = videoio.read_frames(Path(d) / "s.avi")
            got = {k: np.array([f(x) for x in s]) for k, f in DETECTORS.items()}
            mse = np.mean([np.mean((a.astype(np.int16) - b) ** 2.0) for a, b in zip(c, s)])
            rows.append(dict(video=name, sec=sec, method=label, exact=v2.extract(s, key, compress) == wav,
                             payload=key.payload_len, psnr=10 * np.log10(65025 / mse), changed_pct=100 * mse,
                             rs_max=got["rs"].max(), rs_video=got["rs"].mean(), over=int((got["rs"] > base["rs"].max()).sum()),
                             chi2_max=max(steganalysis.chi2_pvalue(x) for x in s[::10]),
                             **{f"auc_{k}": auc(base[k], got[k]) for k in DETECTORS}, embed_s=took))
    pd.DataFrame(rows).to_csv(f"results/v2/{name}.csv", index=False)


if __name__ == "__main__":
    Path("results/work").mkdir(parents=True, exist_ok=True)
    main(sys.argv[1])
