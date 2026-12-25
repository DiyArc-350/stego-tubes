"""Kumpulkan angka dan gambar untuk framespread_v6.pptx dari hasil uji v2.

    <venv stego-spread-v2>/python export_v6.py D:/stego-spread-v2 <cmp_all.jsonl hasil uji repo GitHub>
"""
import csv
import hashlib
import json
import sys
import zlib
from pathlib import Path

import numpy as np
from skimage.io import imsave
from skimage.transform import resize

V2, CMP = Path(sys.argv[1]), Path(sys.argv[2])
sys.path.insert(0, str(V2))
from src import steganalysis, stego, v2, videoio  # noqa: E402

HERE = Path(__file__).parent
IMG = HERE / "v6"
IMG.mkdir(exist_ok=True)
VIDEOS = ("kopdes", "danau", "shibuya")
wav = (V2 / "data/a10.wav").read_bytes()
rows = lambda f: list(csv.DictReader(open(f, encoding="utf-8")))
num = lambda r: {k: (float(x) if x.replace(".", "", 1).replace("-", "").replace("e", "").isdigit() else x) for k, x in r.items()}
out = {"rs": {}, "exp": {}, "retest": {}, "temporal": rows(V2 / "results/temporal.csv"), "waktu": rows(V2 / "results/waktu.csv")}


def cut(frame, ratio):
    """Potong tengah ke rasio lebar:tinggi."""
    h, w = frame.shape[:2]
    nw, nh = (w, int(w / ratio)) if w / h < ratio else (int(h * ratio), h)
    return frame[(h - nh) // 2:(h - nh) // 2 + nh, (w - nw) // 2:(w - nw) // 2 + nw]


strip = []
for name in VIDEOS:
    c = videoio.read_frames(V2 / f"data/{name}.mp4")
    x = stego.embed(c, wav, stego.make_key("xor", 12345, len(wav), "a10.wav"))
    f = v2.embed(c, wav, 12345, compress=False, matching=False)[0]
    s, key = v2.embed(c, wav, 12345)
    assert v2.extract(s, key) == wav
    out["rs"][name] = {k: [round(steganalysis.rs_gap(a), 2) for a in fr] for k, fr in (("asli", c), ("xor", x), ("framespread", f), ("v2", s))}
    out["exp"][name] = [num(r) for r in rows(V2 / f"results/{name}.csv")]
    out["retest"][name] = [num(r) for r in rows(V2 / f"results/retest_{name}.csv")]
    imsave(IMG / f"{name}.png", cut(c[125], 16 / 9), check_contrast=False)
    strip += [cut(c[i], 16 / 9) for i in (30, 200)]
    if name == "kopdes":
        for label, fr in (("asli", c), ("v2", s)):
            imsave(IMG / f"demo_{label}.png", fr[5], check_contrast=False)
        for label, fr in (("xor", x), ("v2", s)):  # putih = piksel yang berubah di frame ke-6
            changed = (fr[5] != c[5]).any(axis=2)
            out[f"changed_{label}"] = float(changed.mean() * 100)
            m = np.full((*changed.shape, 3), (53, 24, 74), np.uint8)
            m[changed] = (217, 116, 43) if label == "xor" else (205, 184, 221)
            imsave(IMG / f"peta_{label}.png", m, check_contrast=False)
imsave(IMG / "sampul.png", (np.hstack([resize(a, (270, 480), anti_aliasing=True) for a in (strip[4], strip[2], strip[5], strip[3])]) * 255).astype(np.uint8), check_contrast=False)

out["zlib"] = {n: len(zlib.compress(d, 9)) / len(d) for n in ("a10", "suara_kopdes", "suara_shibuya", "panjang") for d in [(V2 / f"data/{n}.wav").read_bytes()]}
out["sha"] = hashlib.sha256(wav).hexdigest()
out["payload"] = [len(wav), key.payload_len]
out["repo"] = [json.loads(l) for l in open(CMP, encoding="utf-8") if '"sec": 10' in l]
(HERE / "v6_data.json").write_text(json.dumps(out), encoding="utf-8")
print({n: {k: max(q) for k, q in r.items()} for n, r in out["rs"].items()}, out["changed_xor"], out["changed_v2"], out["zlib"], len(out["repo"]))
