"""python -m experiments.v2_waktu: waktu sisip dan ekstrak (detik) lewat file AVI, audio 10 detik. Jalankan tanpa proses lain."""
import time
from pathlib import Path

from src import v2, videoio

Path("results/work").mkdir(parents=True, exist_ok=True)
wav = Path("data/audio/a10.wav").read_bytes()
print("video,metode,sisip,ekstrak,utuh")
for name in ("kopdes", "danau", "shibuya"):
    for label, on in (("framespread", False), ("v2", True)):
        t0 = time.perf_counter()
        s, key = v2.embed(videoio.read_frames(f"data/cover/{name}.mp4"), wav, 12345, compress=on, matching=on)
        videoio.write_lossless("results/work/w.avi", s, src=f"data/cover/{name}.mp4")
        t1 = time.perf_counter()
        got = v2.extract(videoio.read_frames("results/work/w.avi"), key, compress=on)
        print(f"{name},{label},{t1 - t0:.1f},{time.perf_counter() - t1:.1f},{got == wav}", flush=True)
