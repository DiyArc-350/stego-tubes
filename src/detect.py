"""Dua detektor tambahan untuk LSB matching, yang tidak terlihat oleh RS dan chi-square."""
import numpy as np


def _com(values):
    h = np.abs(np.fft.rfft(np.bincount(values.ravel(), minlength=256)))
    return (np.arange(len(h)) * h).sum() / h.sum()


def hcf(frame):
    """HCF-COM terkalibrasi (Ker, 2005): turun bila ada derau +-1. Dibanding versi gambar yang diperkecil."""
    h, w = (n // 2 * 2 for n in frame.shape[:2])
    x = frame[:h, :w].astype(np.int32)
    small = (x[::2, ::2] + x[1::2, ::2] + x[::2, 1::2] + x[1::2, 1::2]) // 4
    return float(np.mean([_com(x[..., c]) / _com(small[..., c]) for c in range(3)]))


def flat(frame):
    """Jumlah tetangga berselisih 1 dibanding yang sama persis: naik bila area polos diberi derau."""
    d = np.abs(np.diff(frame.astype(np.int16), axis=1))
    return float((d == 1).sum() / max((d == 0).sum(), 1))
