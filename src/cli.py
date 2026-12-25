"""Perintah embed / extract.

    python -m src.cli embed   --cover c.mp4 --audio a.wav [--method framespread-v2] --seed 12345 --out s.avi --key keys/s.json
    python -m src.cli extract --stego s.avi --key keys/s.json --out hasil.wav

Dengan --method framespread-aes, --seed tidak dipakai dan password diminta lewat terminal.
"""
import argparse
import getpass
import sys
import time
from pathlib import Path

from . import metrics, pipeline, secure, stego, v2


def _new_password():
    password = getpass.getpass("Password baru: ")
    if getpass.getpass("Ulangi password: ") != password:
        raise secure.PasswordError("Kedua password tidak sama")
    return password


def main(argv=None):
    parser = argparse.ArgumentParser(prog="python -m src.cli")
    sub = parser.add_subparsers(dest="command", required=True)

    e = sub.add_parser("embed", help="sisipkan file audio ke video")
    e.add_argument("--cover", required=True)
    e.add_argument("--audio", required=True)
    e.add_argument("--method", default=v2.METHOD, choices=(*stego.METHODS, v2.METHOD, secure.METHOD), help=f"default: {v2.METHOD}")
    e.add_argument("--seed", type=int, help="wajib, kecuali untuk framespread-aes")
    e.add_argument("--out", required=True, help="video stego, sebaiknya .avi")
    e.add_argument("--key", required=True, help="file kunci JSON yang dibuat")

    x = sub.add_parser("extract", help="ambil kembali file audio")
    x.add_argument("--stego", required=True)
    x.add_argument("--key", required=True)
    x.add_argument("--out", required=True)

    args = parser.parse_args(argv)
    if args.command == "embed" and (args.seed is None) != (args.method == secure.METHOD):
        parser.error(f"--seed wajib untuk semua metode, kecuali {secure.METHOD} yang memakai password")
    try:
        if args.command == "embed":
            Path(args.out).parent.mkdir(parents=True, exist_ok=True)
            Path(args.key).parent.mkdir(parents=True, exist_ok=True)
            password = _new_password() if args.method == secure.METHOD else None
            t0 = time.perf_counter()
            if args.method == v2.METHOD:
                res = v2.embed_file(args.cover, args.audio, args.seed, args.out)
                key = res.key
            elif password is None:
                res = pipeline.embed_file(args.cover, args.audio, args.method, args.seed, args.out)
                key = res.key
            else:
                res, key = secure.embed_file(args.cover, args.audio, password, args.out)
            elapsed = time.perf_counter() - t0
            key.save(args.key)
            q = metrics.frame_quality(res.cover_frames, res.stego_frames)
            print(f"Embed selesai dalam {elapsed:.2f} s: {res.frames_used} frame dipakai, "
                  f"codec {res.codec}, PSNR {q['psnr_mean']:.2f} dB, SSIM {q['ssim_mean']:.5f}")
            print(f"Video stego: {args.out}\nKunci: {args.key}")
        else:
            if secure.is_key_file(args.key):
                data = secure.extract_file(args.stego, secure.load_key(args.key), getpass.getpass("Password: "))
                status = "ok"
            elif v2.is_key_file(args.key):
                data, status = v2.extract_file(args.stego, stego.Key.load(args.key)), "ok"
            else:
                data, status = pipeline.extract_file(args.stego, stego.Key.load(args.key))
            Path(args.out).parent.mkdir(parents=True, exist_ok=True)
            Path(args.out).write_bytes(data)
            print(f"Extract selesai ({status}): {len(data)} byte ke {args.out}")
            print(f"SHA-256: {metrics.sha256(data)}")
    except (stego.CapacityError, secure.PasswordError, v2.ExtractError, RuntimeError, FileNotFoundError) as err:
        print(f"Error: {err}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
