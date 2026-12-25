"""Buat aes_data.json dan dua gambar framespread-v2-aes untuk build_presentasi.js. Jalankan dari akar repo:

    python presentasi/framespread/export_aes.py

Butuh results/v2/aes_*.csv (experiments.v2_aes), kapasitas_aes_*.csv (experiments.v2_kapasitas), waktu.csv, dan results/demo/stego.avi.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from skimage.io import imsave

sys.path.insert(0, ".")
from src import videoio  # noqa: E402

HERE = Path(__file__).parent
VIDEOS = ("kopdes", "danau", "shibuya")
summary = {v: json.loads(pd.read_csv(f"results/v2/aes_{v}.csv").to_json(orient="records"))[0] for v in VIDEOS}
for v, r in summary.items():
    bad = [k for k, x in r.items() if (k.startswith("exact") or k.endswith("rejected")) and x is not True]
    assert not bad, f"{v}: {bad}"
waktu = pd.read_csv("results/v2/waktu.csv").query("metode == 'v2-aes'")
kapasitas = pd.concat([pd.read_csv(f"results/v2/kapasitas_aes_{v}.csv") for v in VIDEOS])
assert kapasitas[["exact", "oversize_rejected"]].all(axis=None)
cover, stego = (videoio.read_frames(f, 6)[5] for f in ("data/cover/kopdes.mp4", "results/demo/stego.avi"))
changed = (cover != stego).any(axis=2)
peta = np.full((*changed.shape, 3), (53, 24, 74), np.uint8)
peta[changed] = (205, 184, 221)
imsave(HERE / "v6/demo_aes.png", stego, check_contrast=False)
imsave(HERE / "v6/peta_aes.png", peta, check_contrast=False)
(HERE / "aes_data.json").write_text(json.dumps({
    "rs": {v: pd.read_csv(f"results/v2/aes_rs_{v}.csv")["aes"].tolist() for v in VIDEOS},
    "exp": summary, "changed": float(changed.mean() * 100), "waktu": waktu.to_dict(orient="records"),
    "kapasitas": json.loads(kapasitas.to_json(orient="records"))}), encoding="utf-8")
