"""Bandingkan program lama kelompok (stego_kelompok) dengan implementasi baru.

Input sama untuk semua: cover_1.mp4 + audio_1.wav dari folder lama. Semua hasil
diukur dengan kode yang sama (FFmpeg rgb24; decode OpenCV terbukti identik).

    python -m experiments.compare_old path\\ke\\stego_kelompok
"""
import shutil
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd

from src import metrics, pipeline, stego, steganalysis, videoio

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / "results" / "work_compare"


def old_runner(old_root: Path):
    python = old_root / ".venv" / "Scripts" / "python.exe"
    cover, audio, keys = old_root / "data" / "cover_1.mp4", old_root / "data" / "audio_1.wav", old_root / "data" / "keys"

    def embed(method, out):
        subprocess.run([str(python), "-W", "ignore", "main.py", "video", "-i", str(cover), "-o", str(out),
                        "-m", str(audio), "-encode", method],
                       cwd=old_root, check=True, capture_output=True)

    def extract(video):
        result = video.parent / audio.name  # program lama menulis ke folder video
        result.unlink(missing_ok=True)
        subprocess.run([str(python), "-W", "ignore", "main.py", "video", "-i", str(video), "-k", str(keys),
                        "-decode"], cwd=old_root, check=True, capture_output=True)
        return result.read_bytes() if result.exists() else b""

    return cover, audio, keys, embed, extract


def quality(cover, stego_video):
    """MSE per frame terhadap cover, dihitung per frame agar hemat memori."""
    mse, touched_cover, touched_stego = [], [], []
    for c, s in zip(videoio.iter_frames(cover), videoio.iter_frames(stego_video)):
        m = float(np.mean((c.astype(np.float64) - s) ** 2))
        mse.append(m)
        if m > 0:
            touched_cover.append(c.copy())
            touched_stego.append(s.copy())
    mse = np.array(mse)
    q = metrics.frame_quality(np.stack(touched_cover), np.stack(touched_stego))
    return {
        "frames_used": len(touched_cover),
        "psnr_touched_mean": q["psnr_mean"],
        "psnr_worst": 10 * np.log10(255**2 / mse.max()),
        "psnr_all_frames": 10 * np.log10(255**2 / mse.mean()),  # cara hitung evaluate.py lama
        "ssim_touched_mean": q["ssim_mean"],
        "chi2_pvalue_frame0": steganalysis.chi2_pvalue(touched_stego[0]),
    }


def evaluate(label, cover, original, stego_video, embed_time, extract):
    row = {"program": label.split(":")[0], "method": label.split(":")[1], "embed_time_s": embed_time,
           "stego_size_mb": stego_video.stat().st_size / 1e6, **quality(cover, stego_video)}
    t0 = time.perf_counter()
    data = extract(stego_video)
    row["extract_time_s"] = time.perf_counter() - t0
    row["ber_avi"] = metrics.ber_percent(original, data)
    row["hash_match_avi"] = metrics.hash_match(original, data)
    mp4 = stego_video.with_name("crf23.mp4")
    videoio.reencode(stego_video, mp4, 23)
    try:
        row["ber_crf23"] = metrics.ber_percent(original, extract(mp4))
    except (subprocess.CalledProcessError, ValueError, RuntimeError) as err:
        row["ber_crf23"], row["crf23_error"] = float("nan"), type(err).__name__
    return row


def main(old_root):
    cover, audio, keys, old_embed, old_extract = old_runner(Path(old_root))
    original = audio.read_bytes()
    backup = keys.with_name("keys.bak_compare")
    shutil.copy2(keys, backup)
    rows = []
    try:
        for method in ("basic", "shuffle"):
            d = WORK / f"old_{method}"
            d.mkdir(parents=True, exist_ok=True)
            out = d / "stego.avi"
            t0 = time.perf_counter()
            old_embed(method, out)
            rows.append(evaluate(f"lama:{method}", cover, original, out, time.perf_counter() - t0, old_extract))
            print(rows[-1], flush=True)
    finally:
        shutil.copy2(backup, keys)  # kembalikan kunci asli kelompok
        backup.unlink()

    for method in stego.METHODS:
        d = WORK / f"new_{method}"
        d.mkdir(parents=True, exist_ok=True)
        out = d / "stego.avi"
        t0 = time.perf_counter()
        key = pipeline.embed_file(cover, audio, method, 12345, out).key
        rows.append(evaluate(f"baru:{method}", cover, original, out, time.perf_counter() - t0,
                             lambda v, key=key: pipeline.extract_file(v, key)[0]))
        print(rows[-1], flush=True)

    df = pd.DataFrame(rows)
    df.to_csv(ROOT / "results" / "compare_old.csv", index=False)
    shutil.rmtree(WORK)
    print(df.round(3).to_string(index=False))


if __name__ == "__main__":
    main(sys.argv[1])
