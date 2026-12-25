"""python -m experiments.v2_waktu: waktu sisip dan ekstrak (detik) lewat file AVI, audio 10 detik. Jalankan tanpa proses lain.

Argumen opsional membatasi metode: python -m experiments.v2_waktu framespread v2 v2-aes
"""
import sys
import time
from pathlib import Path

from src import secure, v2, videoio

Path("results/work").mkdir(parents=True, exist_ok=True)
wav = Path("data/audio/a10.wav").read_bytes()
only = sys.argv[1:] or ["framespread", "v2", "v2-aes"]
print("video,metode,sisip,ekstrak,utuh")
for name in ("kopdes", "danau", "shibuya"):
    for label, on in (("framespread", False), ("v2", True)):
        if label not in only:
            continue
        t0 = time.perf_counter()
        s, key = v2.embed(videoio.read_frames(f"data/cover/{name}.mp4"), wav, 12345, compress=on, matching=on)
        videoio.write_lossless("results/work/w.avi", s, src=f"data/cover/{name}.mp4")
        t1 = time.perf_counter()
        got = v2.extract(videoio.read_frames("results/work/w.avi"), key, compress=on)
        print(f"{name},{label},{t1 - t0:.1f},{time.perf_counter() - t1:.1f},{got == wav}", flush=True)
    if "v2-aes" in only:
        t0 = time.perf_counter()
        _, public = secure.embed_file(f"data/cover/{name}.mp4", "data/audio/a10.wav", "kata sandi uji 2026", "results/work/w.avi", secure.METHOD_V2)
        t1 = time.perf_counter()
        got = secure.extract_file("results/work/w.avi", public, "kata sandi uji 2026")
        print(f"{name},v2-aes,{t1 - t0:.1f},{time.perf_counter() - t1:.1f},{got == wav}", flush=True)
