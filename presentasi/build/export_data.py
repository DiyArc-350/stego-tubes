"""Ekspor results/*.csv ke data.json yang dibaca build_presentasi.js.

    python presentasi/build/export_data.py
"""
import json
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
RESULTS = HERE.parent.parent / "results"
OLD = ["sequential", "bitshuffle", "xor", "randompos"]
FS = "framespread"
DUR = [1, 3, 5, 10]

r = pd.read_csv(RESULTS / "results.csv")
x = pd.read_csv(RESULTS / "extra_metrics.csv")
cap = pd.read_csv(RESULTS / "capacity_test.csv").set_index("method")
s12, s3, s4, s5 = (r[r.scenario == s] for s in ("S1-S2", "S3", "S4", "S5"))
base, spread = s12[s12.method.isin(OLD)], s12[s12.method == FS]


def rows(df):
    return json.loads(df.to_json(orient="records"))


def one(df, method, col):
    return df.loc[df.method == method, col].iloc[0]


def by_duration(df, method, col):
    return df[df.method == method].set_index("audio_seconds").loc[DUR, col].tolist()


old5 = x[x.method.isin(OLD)]
data = dict(
    durations=DUR,
    psnr={m: [round(v, 2) for v in by_duration(s12, m, "psnr_mean")] for m in OLD},
    frames=[int(v) for v in by_duration(s12, "xor", "frames_used")],
    payload=[int(v) for v in by_duration(s12, "xor", "payload_bytes")],
    ssim_min=int(base.ssim_mean.min() * 1000) / 1000,
    n_trials=len(base), all_hash=bool(s12.hash_match.astype(bool).all()), ber_max=float(s12.ber_percent.max()),
    chi2={"kopdes": {m: round(one(s3, m, "chi2_pvalue"), 3) for m in ["cover", *OLD, FS]}},
    crf=[0, 18, 23, 28],
    ber_crf={m: [round(v, 1) for v in s4[s4.method == m].sort_values("crf").ber_percent] for m in [*OLD, FS]},
    wrong={m: round(one(s5, m, "ber_percent"), 1) for m in [*OLD, FS]},
    wrong_wav={m: bool(one(s5, m, "wav_parseable")) for m in [*OLD, FS]},
    embed_s=round(base.embed_time_s.mean(), 1), extract_s=round(base.extract_time_s.mean(), 1),
    old=rows(pd.read_csv(RESULTS / "compare_old.csv").round(3)),
    time={m: [round(s12[s12.method == m][c].mean(), 2) for c in ("embed_time_s", "extract_time_s")] for m in [*OLD, FS]},
    extra=dict(
        dist=rows(old5.groupby("audio_seconds")[["mse", "rmse", "psnr", "ssim", "r", "q", "bpp_used", "bpp_video"]].mean()),
        rs={m: round(one(x[x.audio_seconds == 5], m, "rs_gap_frame0"), 1) for m in ["cover", *OLD]},
        pdh={m: round(one(x[x.audio_seconds == 5], m, "pdh_percent"), 1) for m in OLD},
        cap=dict(bytes=int(cap.capacity_bytes["xor"]), seconds=float(cap.audio_seconds["xor"]),
                 frames=int(cap.frames_used["xor"]), psnr=float(cap.psnr["xor"]))),
    rs_max10={m: float(one(x[x.audio_seconds == 10], m, "rs_gap_max")) for m in [*OLD, FS]},
    # tahap 2: xor (dasar) dibandingkan dengan framespread, per durasi
    spread={m: rows(x[x.method == m].set_index("audio_seconds").loc[DUR].reset_index()[
        ["audio_seconds", "frames_used", "psnr", "psnr_video", "mse_video", "ssim", "rs_gap_frame0", "rs_gap_mean",
         "rs_gap_max", "rs_gap_video", "frames_over_limit"]]) for m in ("cover", "xor", FS)},
    spread_test=dict(
        hash_ok=int(spread.hash_match.astype(bool).sum()), n=len(spread), ber_max=float(spread.ber_percent.max()),
        cap={m: rows(cap.loc[[m]])[0] for m in ("xor", FS)},
        time10={m: [float(s12[(s12.method == m) & (s12.audio_seconds == 10)][c].iloc[0])
                    for c in ("embed_time_s", "extract_time_s")] for m in ("xor", FS)}),
)
(HERE / "data.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
