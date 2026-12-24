"""Parameter evaluasi tambahan: kapasitas, bpp, RMSE, R, Q, RS Analysis, PDH.

Penyisipan dilakukan di memori; AVI lossless terbukti identik (S2), jadi nilainya sama.
Uji kapasitas memakai file sungguhan: audio diulang sampai tepat memenuhi video.

    python -m experiments.extra_metrics data/cover/kopdes.mp4 "data/baru/Jet Crash..mp3.mp3" [folder_hasil]
"""
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd

from src import metrics, pipeline, steganalysis, stego, videoio

ROOT = Path(__file__).resolve().parent.parent
SEED = 12345
WORKERS = int(os.environ.get("WORKERS", 4))  # tiap proses framespread memuat 2-3 salinan video (173 MB per salinan)


def correlation(c, s):
    return float(np.corrcoef(c.ravel(), s.ravel())[0, 1])


def quality_index(c, s):
    """Universal Image Quality Index (Wang & Bovik) versi global per frame."""
    c, s = c.astype(np.float64).ravel(), s.astype(np.float64).ravel()
    cov = np.mean((c - c.mean()) * (s - s.mean()))
    return float(4 * cov * c.mean() * s.mean() / ((c.var() + s.var()) * (c.mean() ** 2 + s.mean() ** 2)))


def cover_gaps_of(cover):
    return np.array([steganalysis.rs_gap(f) for f in videoio.iter_frames(cover)])


def quality_row(cover, info, cover_gaps, method, seconds):
    """Satu metode dan durasi. Kolom *_video dan rs_gap_max memakai seluruh video, supaya metode
    yang mengisi sedikit frame bisa dibandingkan adil dengan framespread yang mengisi semuanya."""
    payload = (ROOT / "data" / "audio" / f"a{seconds}.wav").read_bytes()
    pixels = info.width * info.height
    n = stego.frames_touched(method, len(payload), info.shape, info.n_frames)
    c = videoio.read_frames(cover, n, info)
    s = stego.embed(c, payload, stego.make_key(method, SEED, len(payload), "a.wav"))
    q = metrics.frame_quality(c, s)
    gaps = np.array([steganalysis.rs_gap(f) for f in s])
    video_gaps = np.concatenate([gaps, cover_gaps[n:]])
    mse_video = q["mse_mean"] * n / info.n_frames
    return dict(
        method=method, audio_seconds=seconds, frames_used=n,
        bpp_used=len(payload) * 8 / (n * pixels), bpp_video=len(payload) * 8 / (info.n_frames * pixels),
        mse=q["mse_mean"], rmse=np.mean([np.sqrt(np.mean((a.astype(float) - b) ** 2)) for a, b in zip(c, s)]),
        psnr=q["psnr_mean"], ssim=q["ssim_mean"],
        r=np.mean([correlation(a, b) for a, b in zip(c, s)]),
        q=np.mean([quality_index(a, b) for a, b in zip(c, s)]),
        rs_gap_frame0=gaps[0], rs_gap_mean=gaps.mean(),
        pdh_percent=np.mean([steganalysis.pdh_distance(a, b) for a, b in zip(c, s)]),
        mse_video=mse_video, psnr_video=10 * np.log10(255 ** 2 / mse_video),
        rs_gap_video=video_gaps.mean(), rs_gap_max=gaps.max(),
        frames_over_limit=int((video_gaps > cover_gaps.max()).sum()))


def quality_rows(cover, info, pool):
    gaps = cover_gaps_of(cover)
    jobs = []
    for seconds in (1, 3, 5, 10):
        n = stego.frames_needed((ROOT / "data" / "audio" / f"a{seconds}.wav").stat().st_size, info.shape)
        yield dict(method="cover", audio_seconds=seconds, rs_gap_frame0=gaps[0], rs_gap_mean=gaps[:n].mean(),
                   rs_gap_video=gaps.mean(), rs_gap_max=gaps.max(), frames_over_limit=0)
        jobs += [pool.submit(quality_row, cover, info, gaps, m, seconds) for m in stego.METHODS]
    yield from (j.result() for j in jobs)


def capacity_test(cover, audio, info, method):
    """Sisipkan WAV tepat sebesar kapasitas, ambil kembali, lalu pastikan +1 byte ditolak."""
    cap = stego.capacity(method, info.n_frames, info.shape)
    with tempfile.TemporaryDirectory(dir=ROOT / "results") as tmp:
        wav, out = Path(tmp) / "max.wav", Path(tmp) / "max.avi"
        subprocess.run([videoio._tool("ffmpeg"), "-v", "error", "-stream_loop", "-1", "-i", str(audio), "-map", "0:a:0",
                        "-map_metadata", "-1", "-bitexact", "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le",
                        "-af", f"aresample=44100,atrim=end_sample={(cap - 44) // 4}", str(wav)], check=True)
        payload = wav.read_bytes()
        assert len(payload) == cap, (len(payload), cap)
        res = pipeline.embed_file(cover, wav, method, SEED, out)
        data = pipeline.extract_file(out, res.key)[0]
        psnr = metrics.frame_quality(res.cover_frames, res.stego_frames)["psnr_mean"]
        wav.write_bytes(payload + bytes(cap + 1 - len(payload)))
        try:
            pipeline.embed_file(cover, wav, method, SEED, out)
            rejected = False
        except stego.CapacityError:
            rejected = True
    return dict(method=method, capacity_bytes=cap, payload_bytes=len(payload), audio_seconds=(len(payload) - 44) / 176400,
                frames_used=res.frames_used, bpp=len(payload) * 8 / (info.n_frames * info.width * info.height),
                psnr=psnr, ber_percent=metrics.ber_percent(payload, data),
                hash_match=metrics.hash_match(payload, data), oversize_rejected=rejected,
                rs_gap_mean=np.mean([steganalysis.rs_gap(f) for f in res.stego_frames]))


if __name__ == "__main__":
    cover, audio = Path(sys.argv[1]), Path(sys.argv[2])
    out = Path(sys.argv[3]) if len(sys.argv) > 3 else ROOT / "results"
    out.mkdir(parents=True, exist_ok=True)
    info = videoio.probe(cover)
    with ProcessPoolExecutor(WORKERS) as pool:
        pd.DataFrame(quality_rows(cover, info, pool)).to_csv(out / "extra_metrics.csv", index=False)
    pd.DataFrame([capacity_test(cover, audio, info, m) for m in ("xor", "framespread")]).to_csv(out / "capacity_test.csv", index=False)
