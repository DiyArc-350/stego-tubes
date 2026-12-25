"""python -m experiments.v2_temporal <video>: detektor antar frame, tanpa video asli maupun kunci. Audio 10 detik."""
import sys

import numpy as np

from experiments.v2_experiment import auc
from src import v2, videoio


def temporal(frames):
    """Per pasangan frame: piksel yang berselisih 1 dibanding yang sama persis."""
    out = []
    for a, b in zip(frames[:-1], frames[1:]):
        d = np.abs(a.astype(np.int16) - b)
        out.append((d == 1).sum() / max((d == 0).sum(), 1))
    return np.array(out)


if __name__ == "__main__":
    c = videoio.read_frames(f"data/cover/{sys.argv[1]}.mp4")
    wav = open("data/audio/a10.wav", "rb").read()
    base = temporal(c)
    for label, (z, m) in {"framespread": (False, False), "v2": (True, True)}.items():
        got = temporal(v2.embed(c, wav, 12345, compress=z, matching=m)[0])
        print(f"{sys.argv[1]},{label},{np.median(base):.3f},{np.median(got):.3f},{auc(base, got):.3f}", flush=True)
