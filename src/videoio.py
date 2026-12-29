"""Baca/tulis frame video lewat pipe FFmpeg dalam format raw rgb24.

Ini satu-satunya modul yang tahu FFmpeg. Modul lain hanya melihat array
NumPy (frame, H, W, 3) uint8.
"""
import hashlib
import json
import shutil
import subprocess
import warnings
from dataclasses import dataclass
from itertools import islice

import numpy as np

# Urutan percobaan codec lossless. Kandidat pertama yang lolos verifikasi dipakai.
LOSSLESS_CODECS = [("ffv1", "bgr0"), ("rawvideo", "bgr24")]


def _tool(name):
    path = shutil.which(name)
    if path is None:
        raise RuntimeError(
            f"{name} tidak ditemukan. Pasang FFmpeg dengan "
            "'winget install --id Gyan.FFmpeg -e', lalu buka ulang terminal."
        )
    return path


@dataclass(frozen=True)
class VideoInfo:
    width: int
    height: int
    fps: str  # pecahan dari ffprobe, mis. "25/1"
    n_frames: int

    @property
    def shape(self):
        return (self.height, self.width, 3)

    @property
    def frame_bytes(self):
        return self.width * self.height * 3


def probe(path) -> VideoInfo:
    """Metadata stream video pertama. Jumlah frame dihitung dengan decode penuh."""
    out = subprocess.run(
        [_tool("ffprobe"), "-v", "error", "-select_streams", "v:0", "-count_frames",
         "-show_entries", "stream=width,height,r_frame_rate,nb_read_frames",
         "-of", "json", str(path)],
        capture_output=True, text=True, check=True,
    )
    s = json.loads(out.stdout)["streams"][0]
    return VideoInfo(int(s["width"]), int(s["height"]), s["r_frame_rate"], int(s["nb_read_frames"]))


def iter_frames(path, info=None):
    """Hasilkan frame satu per satu (read-only), hemat memori."""
    info = info or probe(path)
    proc = subprocess.Popen(
        # passthrough: setiap frame tersimpan dibaca tepat sekali. Tanpa ini FFmpeg
        # menduplikasi/membuang frame bila timestamp tidak rata (urutan frame bergeser).
        [_tool("ffmpeg"), "-v", "error", "-i", str(path), "-fps_mode", "passthrough",
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
    )
    try:
        while True:
            buf = proc.stdout.read(info.frame_bytes)
            if len(buf) < info.frame_bytes:
                break
            yield np.frombuffer(buf, np.uint8).reshape(info.shape)
    finally:
        proc.stdout.close()
        if proc.poll() is None:
            proc.kill()
        proc.wait()


def read_frames(path, n=None, info=None) -> np.ndarray:
    """n frame pertama (semua jika n=None) sebagai array (n, H, W, 3) yang bisa ditulis."""
    frames = list(islice(iter_frames(path, info), n))
    if not frames:
        raise ValueError(f"Tidak ada frame yang terbaca dari {path}")
    return np.stack(frames)


def _frame_stream(head, src, info):
    yield from head
    if src is not None:
        yield from islice(iter_frames(src, info), len(head), None)


def _encode(out, frames, info, codec, pix_fmt, sound=None) -> str:
    # "1:a?": suara dari `sound` ikut disalin bila ada; video tanpa suara tetap diterima
    extra = ["-i", str(sound), "-map", "0:v", "-map", "1:a?", "-c:a", "pcm_s16le"] if sound else []
    proc = subprocess.Popen(
        [_tool("ffmpeg"), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{info.width}x{info.height}", "-r", info.fps, "-i", "-", *extra,
         "-c:v", codec, "-pix_fmt", pix_fmt, str(out)],
        stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
    )
    digest = hashlib.sha256()
    try:
        for frame in frames:
            data = np.ascontiguousarray(frame, dtype=np.uint8).tobytes()
            digest.update(data)
            proc.stdin.write(data)
    finally:
        proc.stdin.close()
    err = proc.stderr.read().decode(errors="replace")
    if proc.wait() != 0:
        raise RuntimeError(f"FFmpeg gagal menulis {out}: {err.strip()}")
    return digest.hexdigest()


def _digest(frames) -> str:
    digest = hashlib.sha256()
    for frame in frames:
        digest.update(frame.tobytes())
    return digest.hexdigest()


def write_lossless(out, head, src=None, fps="25/1") -> str:
    """Tulis video lossless: frame `head`, lalu sisa frame `src` (mulai indeks len(head)) dan suara `src`.

    Hasil selalu dibaca ulang dan dibandingkan bit per bit dengan yang ditulis.
    Jika codec pertama tidak identik, codec berikutnya dicoba (dengan peringatan).
    Mengembalikan nama codec yang lolos; error jika tidak ada yang lolos.
    """
    head = np.asarray(head, dtype=np.uint8)
    if src is not None:
        info = probe(src)
        if head.shape[1:] != info.shape:
            raise ValueError(f"Ukuran frame head {head.shape[1:]} != cover {info.shape}")
    else:
        info = VideoInfo(head.shape[2], head.shape[1], fps, len(head))

    for codec, pix_fmt in LOSSLESS_CODECS:
        written = _encode(out, _frame_stream(head, src, info), info, codec, pix_fmt, src)
        if _digest(iter_frames(out, probe(out))) == written:
            return codec
        warnings.warn(f"{codec}/{pix_fmt} tidak identik bit per bit, mencoba codec berikutnya")
    raise RuntimeError(f"Tidak ada codec lossless yang menghasilkan frame identik untuk {out}")


def reencode(src, out, crf: int):
    """Kompres ulang ke H.264. CRF 0 memakai libx264rgb (benar-benar lossless)."""
    if crf == 0:
        codec = ["-c:v", "libx264rgb", "-crf", "0", "-preset", "veryfast", "-pix_fmt", "rgb24"]
    else:
        codec = ["-c:v", "libx264", "-crf", str(crf), "-preset", "veryfast", "-pix_fmt", "yuv420p"]
    subprocess.run([_tool("ffmpeg"), "-y", "-v", "error", "-i", str(src), *codec, str(out)], check=True)
    return out
