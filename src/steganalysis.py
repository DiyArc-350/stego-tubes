"""Steganalisis: chi-square attack (Westfeld & Pfitzmann) dan histogram LSB.

p-value mendekati 1 berarti pasangan nilai (2k, 2k+1) sudah seimbang, ciri
khas LSB yang ditimpa data acak. Cover alami biasanya memberi p-value rendah.
"""
import numpy as np
from scipy.stats import chi2


def chi2_pvalue(values: np.ndarray) -> float:
    """p-value chi-square untuk sampel nilai piksel uint8 (semua channel digabung)."""
    hist = np.bincount(np.asarray(values, np.uint8).ravel(), minlength=256).astype(np.float64)
    observed, expected = hist[0::2], (hist[0::2] + hist[1::2]) / 2
    keep = expected >= 5
    if keep.sum() < 2:
        return float("nan")
    stat = np.sum((observed[keep] - expected[keep]) ** 2 / expected[keep])
    return float(chi2.sf(stat, keep.sum() - 1))


def chi2_curve(frame: np.ndarray, step=5):
    """p-value terhadap persentase sampel frame yang dipindai dari awal (urutan slot)."""
    flat = frame.reshape(-1)
    percents = np.arange(step, 101, step)
    pvalues = [chi2_pvalue(flat[: int(len(flat) * p / 100)]) for p in percents]
    return percents, np.array(pvalues)


def lsb_histogram(frame: np.ndarray, channel=0):
    """Histogram nilai 0-255 satu channel dan proporsi LSB = 1 (semua channel)."""
    hist = np.bincount(frame[..., channel].ravel(), minlength=256)
    return hist, float(np.mean(frame & 1))


def _rs_diff(groups, mask):
    """(R - S) / jumlah grup setelah piksel ber-mask dibalik (mask 1: F1, mask -1: F-1)."""
    flipped = groups.copy()
    m = mask != 0
    shift = 0 if mask.max() > 0 else 1
    flipped[:, m] = ((groups[:, m] + shift) ^ 1) - shift
    before = np.abs(np.diff(groups, axis=1)).sum(axis=1)
    after = np.abs(np.diff(flipped, axis=1)).sum(axis=1)
    return (np.count_nonzero(after > before) - np.count_nonzero(after < before)) / len(groups)


def rs_gap(frame: np.ndarray) -> float:
    """RS Analysis (Fridrich dkk., 2001): (R-S) mask negatif dikurangi (R-S) mask positif, dalam persen.

    Gambar bersih: keduanya hampir sama, jadi mendekati 0. LSB terisi pesan: nilainya membesar.
    Penduga panjang pesan RS tidak dipakai karena tidak stabil saat frame terisi hampir penuh.
    Grup 4 piksel mendatar per channel, mask [0, 1, 1, 0].
    """
    h, w, c = frame.shape
    x = frame[:, : w - w % 4].astype(np.int32).transpose(2, 0, 1).reshape(-1, 4)
    mask = np.array([0, 1, 1, 0])
    return 100 * (_rs_diff(x, -mask) - _rs_diff(x, mask))


def pdh_distance(cover: np.ndarray, stego: np.ndarray) -> float:
    """Pixel Difference Histogram: beda histogram selisih piksel bertetangga, 0-100 persen."""
    hists = []
    for f in (cover, stego):
        d = np.diff(f.astype(np.int32), axis=1).ravel() + 255
        hists.append(np.bincount(d, minlength=511) / d.size)
    return float(50 * np.abs(hists[0] - hists[1]).sum())
