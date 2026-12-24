"""Metrik kualitas video dan integritas payload."""
import hashlib

import numpy as np
from skimage.metrics import structural_similarity


def frame_quality(cover: np.ndarray, stego: np.ndarray) -> dict:
    """MSE, PSNR, SSIM per frame (hanya frame yang diberikan), lalu rata-rata dan std.

    PSNR frame dengan MSE 0 bernilai inf.
    """
    mse = np.array([np.mean((c.astype(np.float64) - s) ** 2) for c, s in zip(cover, stego)])
    with np.errstate(divide="ignore"):
        psnr = 10 * np.log10(255.0 ** 2 / mse)
    ssim = np.array([
        structural_similarity(c, s, channel_axis=-1, data_range=255) for c, s in zip(cover, stego)
    ])
    return {
        "psnr_mean": float(np.mean(psnr)), "psnr_std": float(np.std(psnr)),
        "mse_mean": float(np.mean(mse)),
        "ssim_mean": float(np.mean(ssim)), "ssim_std": float(np.std(ssim)),
    }


def ber_percent(original: bytes, extracted: bytes) -> float:
    """Persentase bit berbeda, dihitung sepanjang payload asli.

    Hasil ekstraksi yang lebih pendek dianggap bernilai 0 pada sisa bitnya.
    """
    a = np.frombuffer(original, np.uint8)
    b = np.zeros_like(a)
    got = np.frombuffer(extracted, np.uint8)[: len(a)]
    b[: len(got)] = got
    return float(np.unpackbits(a ^ b).sum() * 100.0 / (8 * len(a)))


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def hash_match(original: bytes, extracted: bytes) -> bool:
    return sha256(original) == sha256(extracted)
