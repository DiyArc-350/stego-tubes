import numpy as np
import pytest
from scipy.ndimage import gaussian_filter

from src import steganalysis


@pytest.fixture
def smooth():
    rng = np.random.default_rng(1)
    noise = gaussian_filter(rng.normal(size=(400, 400, 3)), (3, 3, 0))
    return np.clip(128 + noise / noise.std() * 40, 0, 255).astype(np.uint8)


def test_rs_gap_grows_with_embedding_rate(smooth):
    rng = np.random.default_rng(2)
    bits = rng.integers(0, 2, smooth.shape, dtype=np.uint8)
    order = rng.random(smooth.shape)
    clean, half, full = (steganalysis.rs_gap(np.where(order < r, (smooth & 0xFE) | bits, smooth)) for r in (0, 0.5, 1))
    assert abs(clean) < 2
    assert clean + 5 < half < full - 5


def test_pdh_distance(smooth):
    assert steganalysis.pdh_distance(smooth, smooth) == 0
    assert 0 < steganalysis.pdh_distance(smooth, smooth ^ 1) <= 100
