"""Jalankan skenario S1-S5 dan tulis results/results.csv serta grafik.

    python -m experiments.run_all           # 3 cover x durasi 1, 3, 5, 10 detik
    python -m experiments.run_all --quick   # 1 cover x durasi 1, 5 detik
    python -m experiments.run_all --cover danau --out results/per_cover/danau

S1 (kualitas) dan S2 (integritas) memakai percobaan yang sama, jadi ditulis
sebagai satu baris dengan scenario "S1-S2". S3, S4, S5 memakai video stego
durasi 5 detik dari percobaan itu.
"""
import argparse
import io
import time
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from scipy.io import wavfile  # noqa: E402

from experiments import make_test_data  # noqa: E402
from src import metrics, pipeline, stego, steganalysis, videoio  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
RESULTS, FIGURES, KEYS = ROOT / "results", ROOT / "results" / "figures", ROOT / "keys"
WORK = RESULTS / "work"
SEED, WRONG_SEED = 12345, 54321
CRFS = (0, 18, 23, 28)
COLUMNS = [
    "scenario", "cover", "method", "audio_seconds", "payload_bytes", "frames_used", "crf",
    "psnr_mean", "psnr_std", "mse_mean", "ssim_mean", "ssim_std", "ber_percent", "hash_match",
    "extract_status", "chi2_pvalue", "embed_time_s", "extract_time_s",
    "audio_sample_rate", "audio_bits", "audio_channels", "wav_parseable", "lsb_one_ratio",
]


def audio_format(path):
    rate, data = wavfile.read(path)
    channels = 1 if data.ndim == 1 else data.shape[1]
    return {"audio_sample_rate": rate, "audio_bits": data.dtype.itemsize * 8, "audio_channels": channels}


def parses_as_wav(data: bytes) -> bool:
    try:
        wavfile.read(io.BytesIO(data))
        return True
    except Exception:  # file acak bisa gagal dengan berbagai jenis error
        return False


def timed_extract(video, key):
    t0 = time.perf_counter()
    data, status = pipeline.extract_file(video, key)
    return data, status, time.perf_counter() - t0


class Recorder:
    def __init__(self, path):
        self.path, self.rows = path, []

    def add(self, **row):
        self.rows.append(row)
        pd.DataFrame(self.rows, columns=COLUMNS).to_csv(self.path, index=False)  # simpan tiap baris


def run(quick, cover_name=None, out=RESULTS):
    figures = out / "figures"
    make_test_data.make_covers()
    make_test_data.make_audio()
    covers = sorted((ROOT / "data" / "cover").glob("*.*"))[: 1 if quick else None]
    if cover_name:
        covers = [c for c in (ROOT / "data" / "cover").glob("*.*") if c.stem == cover_name]
        if not covers:
            raise SystemExit(f"Cover {cover_name} tidak ada di data/cover")
    durations = (1, 5) if quick else make_test_data.AUDIO_SECONDS
    for d in (out, figures, KEYS, WORK):
        d.mkdir(parents=True, exist_ok=True)

    rec = Recorder(out / "results.csv")
    curves, hists = {}, {}

    for cover in covers:
        cover_frame0 = videoio.read_frames(cover, 1)[0]
        curves[cover.stem] = {"cover": steganalysis.chi2_curve(cover_frame0)}
        _, cover_lsb = steganalysis.lsb_histogram(cover_frame0)
        rec.add(scenario="S3", cover=cover.stem, method="cover",
                chi2_pvalue=steganalysis.chi2_pvalue(cover_frame0), lsb_one_ratio=cover_lsb)

        for method in stego.METHODS:
            for seconds in durations:
                audio = ROOT / "data" / "audio" / f"a{seconds}.wav"
                original = audio.read_bytes()
                base = dict(cover=cover.stem, method=method, audio_seconds=seconds,
                            payload_bytes=len(original), **audio_format(audio))
                stego_path = WORK / f"{cover.stem}_{method}_{seconds}s.avi"
                print(f"[{cover.stem}] {method} {seconds}s ...", flush=True)

                t0 = time.perf_counter()
                res = pipeline.embed_file(cover, audio, method, SEED, stego_path)
                embed_time = time.perf_counter() - t0
                res.key.save(KEYS / f"{stego_path.stem}.json")
                data, status, extract_time = timed_extract(stego_path, res.key)
                base["frames_used"] = res.frames_used

                # S1 + S2: kualitas dan integritas pada AVI lossless
                rec.add(scenario="S1-S2", **base, **metrics.frame_quality(res.cover_frames, res.stego_frames),
                        ber_percent=metrics.ber_percent(original, data),
                        hash_match=metrics.hash_match(original, data), extract_status=status,
                        embed_time_s=embed_time, extract_time_s=extract_time)

                if seconds == 5:
                    # S3: deteksi statistik pada frame 0 (frame pertama yang penuh payload)
                    frame0 = res.stego_frames[0]
                    curves[cover.stem][method] = steganalysis.chi2_curve(frame0)
                    hist, lsb = steganalysis.lsb_histogram(frame0)
                    if cover == covers[0]:
                        hists[method] = (steganalysis.lsb_histogram(res.cover_frames[0])[0], hist)
                    rec.add(scenario="S3", **base, chi2_pvalue=steganalysis.chi2_pvalue(frame0),
                            lsb_one_ratio=lsb)

                    # S4: kompresi ulang H.264
                    for crf in CRFS:
                        mp4 = WORK / f"{stego_path.stem}_crf{crf}.mp4"
                        videoio.reencode(stego_path, mp4, crf)
                        data, status, t = timed_extract(mp4, res.key)
                        rec.add(scenario="S4", **base, crf=crf, ber_percent=metrics.ber_percent(original, data),
                                hash_match=metrics.hash_match(original, data), extract_status=status,
                                extract_time_s=t)
                        mp4.unlink()

                    # S5: kunci dengan seed salah
                    wrong = stego.make_key(method, WRONG_SEED, res.key.payload_len, res.key.filename)
                    data, status, t = timed_extract(stego_path, wrong)
                    rec.add(scenario="S5", **base, ber_percent=metrics.ber_percent(original, data),
                            hash_match=metrics.hash_match(original, data), extract_status=status,
                            extract_time_s=t, wav_parseable=parses_as_wav(data))

                stego_path.unlink()  # AVI lossless besar; hasil sudah tercatat

    df = pd.DataFrame(rec.rows, columns=COLUMNS)
    plot_all(df, curves, hists, figures)
    print(f"Selesai: {out / 'results.csv'} ({len(df)} baris), grafik di {figures}")


def plot_all(df, curves, hists, figures=FIGURES):
    s12 = df[df.scenario == "S1-S2"].replace([np.inf], np.nan)
    fig, ax = plt.subplots(figsize=(7, 4.5))
    for method, g in s12.groupby("method"):
        m = g.groupby("audio_seconds").psnr_mean.mean()
        ax.plot(m.index, m.values, marker="o", label=method)
    ax.set(xlabel="Durasi audio (detik)", ylabel="PSNR rata-rata frame tersentuh (dB)",
           title="PSNR vs durasi payload")
    ax.grid(alpha=0.3)
    ax.legend()
    fig.tight_layout()
    fig.savefig(figures / "psnr_vs_durasi.png", dpi=150)
    plt.close(fig)

    s4 = df[df.scenario == "S4"]
    fig, ax = plt.subplots(figsize=(7, 4.5))
    for method, g in s4.groupby("method"):
        m = g.groupby("crf").ber_percent.mean()
        ax.plot(m.index, m.values, marker="o", label=method)
    ax.axhline(50, color="gray", ls="--", lw=1)
    ax.set(xlabel="CRF H.264 (0 = libx264rgb lossless)", ylabel="BER (%)", title="BER vs CRF",
           xticks=CRFS)
    ax.grid(alpha=0.3)
    ax.legend()
    fig.tight_layout()
    fig.savefig(figures / "ber_vs_crf.png", dpi=150)
    plt.close(fig)

    for cover, by_method in curves.items():
        fig, ax = plt.subplots(figsize=(7, 4.5))
        for name, (pct, p) in by_method.items():
            ax.plot(pct, p, marker=".", label=name, ls="--" if name == "cover" else "-")
        ax.set(xlabel="Sampel frame 0 yang dipindai (%)", ylabel="p-value chi-square",
               title=f"Kurva chi-square, cover {cover}", ylim=(-0.05, 1.05))
        ax.grid(alpha=0.3)
        ax.legend()
        fig.tight_layout()
        fig.savefig(figures / f"chi2_kurva_{cover}.png", dpi=150)
        plt.close(fig)

    if hists:
        fig, axes = plt.subplots(2, 3, figsize=(15, 7), sharex=True)
        for ax, (method, (h_cover, h_stego)) in zip(axes.ravel(), hists.items()):
            ax.plot(h_cover, lw=0.8, label="cover")
            ax.plot(h_stego, lw=0.8, label="stego")
            ax.set(title=method, xlabel="Nilai piksel channel R", ylabel="Frekuensi")
            ax.legend()
        for ax in axes.ravel()[len(hists):]:
            ax.axis("off")
        fig.suptitle("Histogram frame 0 cover vs stego (audio 5 detik)")
        fig.tight_layout()
        fig.savefig(figures / "histogram_cover_vs_stego.png", dpi=150)
        plt.close(fig)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--quick", action="store_true", help="1 cover, durasi 1 dan 5 detik")
    parser.add_argument("--cover", help="nama cover tanpa ekstensi; default semua cover")
    parser.add_argument("--out", type=Path, default=RESULTS, help="folder hasil")
    args = parser.parse_args()
    run(args.quick, args.cover, args.out)
