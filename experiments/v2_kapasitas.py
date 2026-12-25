"""python -m experiments.v2_kapasitas <video>: isi video sampai penuh dengan framespread-v2-aes, tulis results/v2/kapasitas_aes_<video>.csv.

"acak" = data yang tidak bisa dikecilkan zlib (batas terendah). "musik" = rekaman musik uji di data/baru/v2/, tidak ikut di repo.
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from experiments.v2_retest import largest_fit
from src import secure, steganalysis, stego, v2, videoio

BYTES_PER_SECOND = 176400  # WAV stereo, 44,1 kHz, 16-bit
PASSWORD = "kata sandi uji 2026"  # hanya untuk uji


def fill(cover, payload):
    """Sisipkan lalu ambil kembali di memori. CapacityError bila tidak muat."""
    cipher, public, position = secure.encrypt(payload, PASSWORD, "a.wav", secure.METHOD_V2)
    s = v2.match(cover, stego.embed(cover, cipher, position), position.seed)
    aes, position = secure._derive(PASSWORD, public)
    data = aes.decrypt(bytes.fromhex(public.nonce), stego.extract(s, position, stego.read_length(s[0], position)),
                       secure._aad(public.method))
    return s, secure.zlib.decompress(data) == payload


def main(name):
    c = videoio.read_frames(f"data/cover/{name}.mp4")
    limit = stego.capacity(secure.METHOD_V2, len(c), c.shape[1:])
    raws = {"acak": np.random.default_rng(1).bytes(limit + 400_000)}
    music = Path("data/baru/v2/panjang.wav")
    if music.exists():
        raw = music.read_bytes()
        raws["musik"] = raw[:44] + raw[44:] * 5
    rows = []
    for label, raw in raws.items():
        n = largest_fit(raw, limit - 16)  # tag AES-GCM 16 byte
        s, exact = fill(c, raw[:n])
        try:
            fill(c, raw[:n + 400_000])
            rejected = False
        except stego.CapacityError:
            rejected = True
        rows.append(dict(video=name, isi=label, frame=len(c), byte_per_frame=(c[0].size - stego.HEADER_BITS) // 8, kapasitas_byte=limit,
                         payload_byte=n, detik=n / BYTES_PER_SECOND, exact=exact, oversize_rejected=rejected,
                         rs_max=max(steganalysis.rs_gap(x) for x in s[::5]), rs_max_asli=max(steganalysis.rs_gap(x) for x in c[::5])))
    pd.DataFrame(rows).to_csv(f"results/v2/kapasitas_aes_{name}.csv", index=False)


if __name__ == "__main__":
    main(sys.argv[1])
