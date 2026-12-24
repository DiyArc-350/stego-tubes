"""Perintah embed / extract.

    python -m src.cli embed   --cover c.mp4 --audio a.wav [--method framespread] --seed 12345 --out s.avi --key keys/s.json
    python -m src.cli extract --stego s.avi --key keys/s.json --out hasil.wav
"""
import argparse
import sys
import time
from pathlib import Path

from . import metrics, pipeline, stego


def main(argv=None):
    parser = argparse.ArgumentParser(prog="python -m src.cli")
    sub = parser.add_subparsers(dest="command", required=True)

    e = sub.add_parser("embed", help="sisipkan file audio ke video")
    e.add_argument("--cover", required=True)
    e.add_argument("--audio", required=True)
    e.add_argument("--method", default="framespread", choices=stego.METHODS, help="default: framespread")
    e.add_argument("--seed", type=int, required=True)
    e.add_argument("--out", required=True, help="video stego, sebaiknya .avi")
    e.add_argument("--key", required=True, help="file kunci JSON yang dibuat")

    x = sub.add_parser("extract", help="ambil kembali file audio")
    x.add_argument("--stego", required=True)
    x.add_argument("--key", required=True)
    x.add_argument("--out", required=True)

    args = parser.parse_args(argv)
    try:
        if args.command == "embed":
            Path(args.out).parent.mkdir(parents=True, exist_ok=True)
            Path(args.key).parent.mkdir(parents=True, exist_ok=True)
            t0 = time.perf_counter()
            res = pipeline.embed_file(args.cover, args.audio, args.method, args.seed, args.out)
            elapsed = time.perf_counter() - t0
            res.key.save(args.key)
            q = metrics.frame_quality(res.cover_frames, res.stego_frames)
            print(f"Embed selesai dalam {elapsed:.2f} s: {res.frames_used} frame dipakai, "
                  f"codec {res.codec}, PSNR {q['psnr_mean']:.2f} dB, SSIM {q['ssim_mean']:.5f}")
            print(f"Video stego: {args.out}\nKunci: {args.key}")
        else:
            key = stego.Key.load(args.key)
            data, status = pipeline.extract_file(args.stego, key)
            Path(args.out).parent.mkdir(parents=True, exist_ok=True)
            Path(args.out).write_bytes(data)
            print(f"Extract selesai ({status}): {len(data)} byte ke {args.out}")
            print(f"SHA-256: {metrics.sha256(data)}")
    except (stego.CapacityError, RuntimeError, FileNotFoundError) as err:
        print(f"Error: {err}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
