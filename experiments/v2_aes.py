"""python -m experiments.v2_aes <video>: ukur framespread-v2-aes lewat file AVI.

Menulis results/v2/aes_<video>.csv (ringkasan audio 10 detik) dan aes_rs_<video>.csv (RS tiap frame).
Rekaman suara di data/baru/v2/ ikut diuji bolak-balik bila ada.
"""
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import pandas as pd

from experiments.v2_experiment import DETECTORS, auc
from experiments.v2_temporal import temporal
from src import secure, videoio

PASSWORD = "kata sandi uji 2026"  # hanya untuk uji


def accepted(video, public, password, payload):
    """True = payload kembali sama persis; False = ditolak."""
    try:
        data = secure.extract_file(video, public, password)
    except secure.PasswordError:
        return False
    assert data == payload, "data salah diterima"
    return True


def main(name):
    cover, audio = f"data/cover/{name}.mp4", Path("data/audio/a10.wav")
    wav = audio.read_bytes()
    with tempfile.TemporaryDirectory(dir="results/work") as d:
        avi, h264 = Path(d) / "s.avi", Path(d) / "h264.mp4"
        t0 = time.perf_counter()
        res, public = secure.embed_file(cover, audio, PASSWORD, avi, secure.METHOD_V2)
        t1 = time.perf_counter()
        exact = accepted(avi, public, PASSWORD, wav)
        t2 = time.perf_counter()
        wrong = accepted(avi, public, PASSWORD + "x", wav)
        s = videoio.read_frames(avi)
        videoio.reencode(avi, h264, 18)
        after_h264 = accepted(h264, public, PASSWORD, wav)
        voices = {}
        for v in ("suara_kopdes", "suara_shibuya"):
            f = Path(f"data/baru/v2/{v}.wav")
            if f.exists():
                _, p = secure.embed_file(cover, f, PASSWORD, avi, secure.METHOD_V2)
                voices[f"exact_{v}"] = accepted(avi, p, PASSWORD, f.read_bytes())
    c = res.cover_frames
    base, new = ({k: np.array([f(x) for x in v]) for k, f in DETECTORS.items()} for v in (c, s))
    mse = np.mean([np.mean((a.astype(np.int16) - b) ** 2.0) for a, b in zip(c, s)])
    row = dict(video=name, method=secure.METHOD_V2, exact=exact, **voices, wrong_password_rejected=not wrong,
               h264_crf18_rejected=not after_h264, payload=public.payload_len, psnr=10 * np.log10(65025 / mse),
               rs_max=new["rs"].max(), rs_video=new["rs"].mean(), over=int((new["rs"] > base["rs"].max()).sum()),
               **{f"auc_{k}": auc(base[k], new[k]) for k in DETECTORS}, auc_temporal=auc(temporal(c), temporal(s)),
               embed_s=t1 - t0, extract_s=t2 - t1)
    pd.DataFrame([row]).to_csv(f"results/v2/aes_{name}.csv", index=False)
    pd.DataFrame({"asli": base["rs"], "aes": new["rs"]}).round(2).to_csv(f"results/v2/aes_rs_{name}.csv", index=False)


if __name__ == "__main__":
    Path("results/work").mkdir(parents=True, exist_ok=True)
    main(sys.argv[1])
