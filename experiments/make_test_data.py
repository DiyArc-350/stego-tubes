"""Buat data uji sintetis jika belum ada.

Cover: 3 video 1280x720, 10 detik, 25 fps (gerakan rendah, sedang, tinggi).
Audio: WAV 44,1 kHz, 16-bit, stereo, durasi 1, 3, 5, 10 detik (nada + noise).

Video nyata lebih baik untuk laporan: letakkan sendiri di data/cover/ dan
hapus video sintetis yang tidak dipakai.

    python -m experiments.make_test_data
"""
import subprocess
from pathlib import Path

import numpy as np
from scipy.io import wavfile

from src.videoio import _tool

ROOT = Path(__file__).resolve().parent.parent
COVER_DIR, AUDIO_DIR = ROOT / "data" / "cover", ROOT / "data" / "audio"
SIZE, RATE, SECONDS = "1280x720", 25, 10
COVERS = {
    "low": f"testsrc2=size={SIZE}:rate={RATE}",
    "medium": f"mandelbrot=size={SIZE}:rate={RATE}",
    "high": f"testsrc2=size={SIZE}:rate={RATE},noise=alls=40:allf=t+u",
}
AUDIO_SECONDS = (1, 3, 5, 10)
SAMPLE_RATE = 44100


def make_covers():
    COVER_DIR.mkdir(parents=True, exist_ok=True)
    if any(COVER_DIR.glob("*.*")):  # cover milik user sudah ada: jangan tambah sintetis
        return
    for name, source in COVERS.items():
        out = COVER_DIR / f"{name}.mp4"
        if out.exists():
            continue
        subprocess.run(
            [_tool("ffmpeg"), "-y", "-v", "error", "-f", "lavfi", "-i", source, "-t", str(SECONDS),
             "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", str(out)],
            check=True,
        )
        print(f"dibuat {out}")


def make_audio():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(2024)
    for seconds in AUDIO_SECONDS:
        out = AUDIO_DIR / f"a{seconds}.wav"
        if out.exists():
            continue
        t = np.arange(seconds * SAMPLE_RATE) / SAMPLE_RATE
        left = 0.5 * np.sin(2 * np.pi * 440 * t) + 0.1 * rng.standard_normal(len(t))
        right = 0.5 * np.sin(2 * np.pi * 660 * t) + 0.1 * rng.standard_normal(len(t))
        samples = np.clip(np.stack([left, right], axis=1), -1, 1)
        wavfile.write(out, SAMPLE_RATE, (samples * 32767).astype(np.int16))
        print(f"dibuat {out}")


if __name__ == "__main__":
    make_covers()
    make_audio()
