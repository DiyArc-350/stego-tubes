# Steganografi Audio pada Video AVI

Eksperimen untuk penelitian *Pengaruh Pra-pemrosesan Payload Audio pada Steganografi LSB Video AVI*.
File WAV utuh (termasuk header WAV) disisipkan ke LSB frame video dengan empat cara pra-pemrosesan,
lalu diukur kualitas video, integritas audio, kemudahan deteksi statistik, dan ketahanan terhadap
kompresi ulang H.264.

Dari hasil itu dibuat metode kelima, `framespread`: isi audio dienkripsi seperti `xor`, lalu bitnya
dibagi rata ke semua frame. Versi keduanya, `framespread-v2`, menambahkan kompresi zlib dan LSB matching
supaya jejak RS mendekati video asli. `framespread-v2-aes` mengganti XOR di versi itu dengan AES-256-GCM, dan
menjadi metode utama sekaligus default program.

Kode dikembangkan dari
[rafaeloliveira00/Steganography](https://github.com/rafaeloliveira00/Steganography), lalu ditulis ulang
dengan NumPy (vektorisasi). Metode `bitshuffle` berasal dari metode `shuffle` di repo itu.

## Instalasi

Butuh Python 3.10+ dan FFmpeg (`ffmpeg -version`). Jika FFmpeg belum ada:

```
winget install --id Gyan.FFmpeg -e
```

Buka ulang terminal, lalu:

```
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
```

## Cara menjalankan

Cara termudah di Windows: klik dua kali `run.bat`, lalu pilih menu sisipkan, ambil, atau tes. Paket Python
dipasang otomatis saat pertama kali; Python dan FFmpeg harus sudah ada. Hasilnya disimpan di `out\<nama>\`.

Lewat terminal:

```
.venv\Scripts\python -m pytest
.venv\Scripts\python -m src.cli embed   --cover data\cover\kopdes.mp4 --audio data\audio\a5.wav --out out\a.avi --key keys\a.json
.venv\Scripts\python -m src.cli extract --stego out\a.avi --key keys\a.json --out out\a_extracted.wav
.venv\Scripts\python -m experiments.run_all --cover kopdes
.venv\Scripts\python -m experiments.run_all --cover danau --out results\per_cover\danau
.venv\Scripts\python -m experiments.extra_metrics data\cover\kopdes.mp4 "data\baru\Jet Crash..mp3.mp3"
.venv\Scripts\python -m experiments.extra_metrics data\cover\danau.mp4 "data\baru\Jet Crash..mp3.mp3" results\per_cover\danau
```

`--method` boleh dihilangkan: metode default adalah `framespread-v2-aes`, metode utama program ini. Password
(minimal 12 karakter) diketik di terminal dan tidak disimpan di file kunci, jadi harus dikirim lewat jalur
terpisah. Password yang hilang tidak bisa dipulihkan. Password salah atau data yang berubah ditolak tanpa
menulis file. Kekurangannya, seluruh video dimuat ke memori dan prosesnya lebih lambat.

Contoh hasilnya ada di `results/demo/`. Password contoh itu `demo-keamanan-informasi`, sengaja dibuka untuk demo;
jangan dipakai untuk pesan sungguhan.

### Memakai metode lain

```
.venv\Scripts\python -m src.cli embed   --cover data\cover\kopdes.mp4 --audio data\audio\a5.wav --method framespread-v2 --seed 12345 --out out\a.avi --key keys\a.json
```

`sequential`, `bitshuffle`, `xor`, `randompos`, `framespread`, dan `framespread-v2` memakai `--seed`, bukan
password. `framespread-aes` memakai password, tetapi tanpa zlib dan LSB matching. Perintah `extract` sama untuk
semua metode, karena nama metodenya ada di file kunci.

### Menguji FrameSpread v2

```
.venv\Scripts\python -m experiments.v2_experiment kopdes
.venv\Scripts\python -m experiments.v2_temporal kopdes
.venv\Scripts\python -m experiments.v2_retest kopdes
.venv\Scripts\python -m experiments.v2_waktu
.venv\Scripts\python -m experiments.v2_aes kopdes
.venv\Scripts\python -m experiments.v2_kapasitas kopdes
```

`v2_experiment`, `v2_retest`, `v2_aes`, dan `v2_kapasitas` menimpa CSV di
`results/v2/`; dua lainnya hanya mencetak hasil. `v2_retest` butuh rekaman di `data/baru/v2/`, yang tidak
ikut di repo. Baris pembanding stevejowett hanya dibuat bila folder repo itu diberikan sebagai argumen kedua.
Kolom `auc_*` menunjukkan seberapa baik satu detektor membedakan frame asli dan frame stego: 0,5 berarti
tidak bisa, 1 berarti selalu bisa.

Tanpa `--cover`, semua video di `data/cover/` diuji. `--quick` memakai 1 cover dan audio 1 serta
5 detik. Tanpa `--out`, hasil ditulis ke `results/results.csv` dan `results/figures/`, menimpa yang lama. Video stego hasil eksperimen dihapus setelah diukur karena ukurannya besar;
file kuncinya disimpan di `keys/` (tidak ikut di repo).

Jika drive C: penuh, arahkan folder sementara ke drive lain sebelum menjalankan pytest:
`$env:TMP = "D:\stego-audio-video\.tmp"; $env:TEMP = $env:TMP`.

## Data uji

| File | Asal | Isi |
|---|---|---|
| `data/cover/kopdes.mp4` | 10 detik pertama `Lokasi Kopdes Merah Putih Paling Anomali.mp4` (720x1280, 30 fps) | 360x640, 25 fps, 251 frame |
| `data/cover/danau.mp4` | 10 detik pertama rekaman danau (1280x720, 30 fps) | 640x360, 25 fps, 250 frame |
| `data/cover/shibuya.mp4` | 10 detik pertama `Tokyo Shibuya crossing.mp4` (1280x720, 29,97 fps) | 640x360, 25 fps, 250 frame |
| `data/audio/a1.wav`, `a3.wav`, `a5.wav`, `a10.wav` | `Jet Crash..mp3.mp3`, mulai detik 10 | 1, 3, 5, 10 detik; 44,1 kHz, 16-bit, stereo |

Media asli (`data/baru/`) serta video danau dan Shibuya tidak ikut di repo. Uji kapasitas di
`extra_metrics` butuh file audio asli; file audio lain juga bisa dipakai. Hasil Kopdes ada di
`results/`, hasil danau dan Shibuya di `results/per_cover/`.

Catatan:

- Audio diambil mulai detik 10 karena detik pertama file asli sunyi total.
- Suara asli video sumber ditempel ke ketiga cover tanpa mengubah gambarnya. Saat embed, suara cover otomatis ikut ke
  video stego sebagai trek audio; audio rahasia tetap tersimpan di piksel. Cover tanpa suara tetap bisa dipakai.
- Baru ada 3 cover, 1 rekaman audio, dan 1 kunci. Besar jejak RS dan hasil chi-square berbeda antar video.
- `results/compare_old.csv` dibuat dengan salinan program lama yang diberi `kopdes.mp4` dan `a5.wav`
  sebagai `cover_1.mp4` dan `audio_1.wav`.

`experiments/make_test_data.py` membuat cover dan audio sintetis hanya bila folder data kosong.

## Struktur

| Modul | Tugas |
|---|---|
| `src/videoio.py` | satu-satunya modul yang memanggil FFmpeg: `probe`, `read_frames`, `write_lossless`, `reencode` |
| `src/stego.py` | inti tanpa I/O: header, urutan slot, lima metode, `embed`/`extract` |
| `src/secure.py` | `framespread-aes` dan `framespread-v2-aes`: scrypt, AES-256-GCM, file kunci tanpa rahasia |
| `src/v2.py` | `framespread-v2`: zlib, sebar rata, LSB matching |
| `src/detect.py` | detektor HCF dan area polos, untuk menguji LSB matching |
| `src/pipeline.py` | embed/extract tingkat file, dipakai bersama oleh CLI dan eksperimen |
| `src/metrics.py` | MSE, PSNR, SSIM, BER, SHA-256 |
| `src/steganalysis.py` | chi-square attack, kurva p-value, histogram LSB, RS Analysis, Pixel Difference Histogram |
| `src/cli.py` | perintah `embed` dan `extract` |
| `experiments/run_all.py` | skenario S1-S5, CSV, grafik |
| `experiments/aes_compare.py` | membandingkan `framespread` dan `framespread-aes`; hasil di `results/aes_compare.csv` |
| `experiments/v2_*.py` | uji `framespread-v2`; hasil di `results/v2/` |
| `experiments/extra_metrics.py` | kapasitas, bpp, RMSE, R, Q, RS, PDH, serta PSNR dan RS seluruh video; hasil di `results/extra_metrics.csv` dan `results/capacity_test.csv` |

Kompresi ulang ada di `videoio.reencode`, bukan di `compress.py` terpisah, supaya semua perintah
FFmpeg ada di satu tempat.

## Keputusan desain

- **Video I/O.** Frame dibaca dan ditulis lewat pipe FFmpeg dalam format `rgb24`, bukan OpenCV
  `VideoWriter`. Video stego ditulis dengan FFV1 (`-pix_fmt bgr0`). Setiap penulisan dibaca ulang dan
  dibandingkan dengan SHA-256 seluruh frame. Jika tidak identik, `rawvideo` dicoba sebagai cadangan
  dan muncul peringatan. Pada pengujian ini FFV1 selalu identik.
- **Hemat memori.** Hanya frame yang tersentuh payload yang dimuat ke memori (audio 5 detik =
  11 frame 360p). Frame lain dialirkan langsung dari cover ke video stego.
  Pengecualian: `framespread` menyentuh semua frame, jadi seluruh video dimuat.
- **Urutan slot.** Frame demi frame, lalu baris, kolom, channel (urutan C dari `reshape(-1)`),
  1 bit LSB per channel. Bit disusun MSB lebih dulu (`np.unpackbits`).
- **Header terenkripsi.** 32 bit pertama frame 0 berisi panjang payload (uint32 big-endian), di-XOR
  dengan keystream dari seed. Kecuali `sequential`, yang memang tanpa kunci. Video stego yang dibuat
  sebelum perubahan ini harus dibuat ulang. Pada `randompos` slot header dikeluarkan dari permutasi frame 0. Akibatnya 32 nilai
  piksel pertama selalu termodifikasi secara berurutan; pengaruhnya pada chi-square sangat kecil.
- **Kapasitas.** frame x tinggi x lebar x 3 bit, dikurangi 32 bit header. Payload yang melebihi
  kapasitas ditolak dengan pesan error. Pada `framespread` batasnya frame x (slot - 32) bit, karena
  semua frame mendapat bagian yang sama dengan frame 0. Satu frame 360p memuat 86.396 byte, sekitar 0,49
  detik audio WAV stereo 44,1 kHz 16-bit. Video uji 10 detik memuat sekitar 122 detik; dengan zlib bisa lebih,
  tergantung audionya (209 detik untuk musik uji). Hasil uji `framespread-v2-aes`: `results/v2/kapasitas_aes_*.csv`.
- **Metode = transformasi byte + tata letak slot.**

  | Metode | Transformasi byte | Tata letak slot |
  |---|---|---|
  | `sequential` | tidak ada | berurutan |
  | `bitshuffle` | bit ke-j byte ke-i pindah ke posisi `perms[i % 10][j]` | berurutan |
  | `xor` | XOR dengan keystream `sha256(seed + counter 8 byte big-endian)` | berurutan |
  | `randompos` | tidak ada | permutasi slot per frame dari RNG ber-seed `sha256(seed:frame)` |
  | `framespread` | sama dengan `xor` | bit dibagi rata ke semua frame, posisi acak di tiap frame |
  | `framespread-aes` | AES-256-GCM (tambah tag 16 byte) | sama dengan `framespread` |
  | `framespread-v2` | zlib, lalu sama dengan `xor` | sama dengan `framespread`, piksel diubah +1/-1 secara acak |
  | `framespread-v2-aes` | zlib, lalu AES-256-GCM (tambah tag 16 byte) | sama dengan `framespread-v2` |

  Keystream memakai SHA-256 mode counter, bukan RNG NumPy, supaya hasilnya tidak bergantung pada
  versi NumPy. `randompos` membuat permutasi per frame, bukan satu permutasi untuk seluruh video.
- **File kunci** (`keys/*.json`) berisi `method`, `seed`, `payload_len`, `filename`, dan untuk
  `bitshuffle` 10 permutasi. Permutasi itu diturunkan dari seed oleh `make_key`; ekstraksi memakai
  permutasi di file kunci. Uji kunci salah (S5) membuat kunci baru dari seed yang salah. Payload dan
  keystream tidak pernah disimpan.
- **Status ekstraksi.** Panjang payload diambil dari header. Jika bernilai 0 atau melebihi kapasitas,
  status `header_corrupt` dan panjang dari file kunci dipakai supaya BER tetap bisa dihitung. Jika
  wajar tetapi berbeda dari kunci, status `length_mismatch`. Karena header terenkripsi, kunci salah
  hampir selalu menghasilkan `header_corrupt`.
- **Membandingkan `framespread` dengan metode lain.** Kolom `psnr`, `ssim`, dan `rs_gap_mean` hanya
  merata-ratakan frame yang berisi audio (21 frame untuk 10 detik), sedangkan `framespread` mengisi 251
  frame. Pakai kolom `psnr_video`, `mse_video`, `rs_gap_video`, `rs_gap_max`, dan `frames_over_limit`.
- **BER** dihitung sepanjang payload asli; bit yang tidak terbaca dianggap 0.
- **S1 dan S2** memakai percobaan yang sama, jadi ditulis satu baris dengan `scenario = S1-S2`.
  S3 memakai frame 0 (frame pertama yang penuh payload pada audio 5 detik). Kolom tambahan:
  `audio_sample_rate`, `audio_bits`, `audio_channels`, `wav_parseable` (S5), `lsb_one_ratio` (S3).
- Seed tetap: 12345 untuk kunci benar, 54321 untuk kunci salah.

## Batasan keamanan tiap metode

- **`sequential`** tidak punya rahasia. Siapa pun yang tahu skemanya bisa membaca payload; seed
  tidak dipakai, sehingga uji kunci salah tetap mengembalikan audio utuh.
- **`bitshuffle`** hanya pengaburan. Satu permutasi punya 8! = 40.320 kemungkinan, dan header WAV
  yang sudah diketahui ("RIFF", "WAVE", "fmt ") cukup untuk menebak permutasinya. Permutasi bit juga
  mempertahankan jumlah bit 1 per byte, sehingga BER dengan kunci salah di bawah 50%.
- **`xor`** aman sejauh seed rahasia dan tidak dipakai ulang untuk payload lain. Seed berupa
  bilangan bulat yang mudah ditebak tidak aman; untuk pemakaian nyata gunakan kunci acak panjang.
- **`randompos`** tidak mengenkripsi isi. Posisinya tersembunyi, tetapi isinya tetap byte WAV polos.
- **`framespread`** punya kerahasiaan isi yang sama dengan `xor`. Jejak di tiap frame jauh lebih kecil,
  tetapi rata-rata seluruh video tidak turun (di video danau naik dari 3,9% ke 7,0%), jadi pesannya
  masih bisa dideteksi. Kunci posisinya paling
  banyak 64 bit karena `_rng` hanya memakai 64 bit pertama SHA-256; `randompos` juga begitu.
- **`framespread-aes`** memakai kunci dari scrypt (password + salt acak), jadi kunci berbeda tiap pesan dan
  tebakan password lebih lambat. Password salah atau payload yang berubah ditolak. Kunci posisinya juga
  paling banyak 64 bit. Penyisipannya tetap bisa dideteksi: pada audio 10 detik di tiga video, PSNR dan RS
  hampir sama dengan `framespread`.
- **`framespread-v2`** punya kerahasiaan isi yang sama dengan `xor` dan tidak punya autentikasi. Jejak RS
  mendekati video asli karena LSB matching tidak meninggalkan pola yang dicari RS. Itu bukan bukti bahwa pesan
  tidak bisa dideteksi: detektor area polos masih mencapai AUC sekitar 0,73, dan detektor machine learning
  belum diuji. Frame dalam satu video saling mirip, jadi AUC hanya petunjuk.
- **`framespread-v2-aes`** punya kerahasiaan dan autentikasi seperti `framespread-aes`, dengan jejak seperti
  `framespread-v2`: pada audio 10 detik, RS frame terburuk 5,7% / 1,0% / 1,7% (Kopdes / danau / Shibuya) dan AUC
  area polos rata-rata 0,73. AES tidak membuat pesan lebih sulit dideteksi. Salt baru di
  setiap penyisipan membuat angkanya sedikit berubah tiap kali diuji.
- Semua metode adalah LSB 1 bit: rusak total oleh kompresi lossy (BER sekitar 50% pada CRF 18-28),
  dan tidak tahan terhadap upload ke media sosial atau pengiriman sebagai video di aplikasi chat.
