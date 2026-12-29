@echo off
setlocal
title FrameSpread v2-AES
cd /d "%~dp0"
set "PY=.venv\Scripts\python.exe"

where ffmpeg >nul 2>nul
if errorlevel 1 goto noffmpeg
if exist "%PY%" "%PY%" -c "import numpy, scipy, skimage, pandas, cryptography, pytest" >nul 2>nul && goto menu

echo Pertama kali dijalankan: memasang paket Python. Tunggu beberapa menit.
if not exist "%PY%" python -m venv .venv
if not exist "%PY%" goto nopython
"%PY%" -m pip install -r requirements.txt
if errorlevel 1 goto noinstall

:menu
echo.
echo ==== FrameSpread v2-AES ====
echo  1. Sisipkan audio ke video
echo  2. Ambil audio dari video
echo  3. Jalankan tes
echo  0. Keluar
set "PILIH="
set /p "PILIH=Pilih nomor: "
if not defined PILIH goto end
set "PILIH=%PILIH:"=%"
if "%PILIH%"=="1" goto embed
if "%PILIH%"=="2" goto extract
if "%PILIH%"=="3" goto test
if "%PILIH%"=="0" goto end
echo Pilihan tidak ada.
goto menu

:embed
echo.
echo Seret file ke jendela ini atau ketik lokasinya. Enter saja = pakai contoh.
set "COVER=data\cover\kopdes.mp4"
set "AUDIO=data\audio\a10.wav"
set "NAMA=demo"
set /p "COVER=Video asli [%COVER%]: "
set /p "AUDIO=Audio WAV [%AUDIO%]: "
set /p "NAMA=Nama folder hasil [%NAMA%]: "
set "COVER=%COVER:"=%"
set "AUDIO=%AUDIO:"=%"
set "NAMA=%NAMA:"=%"
if not exist "%COVER%" echo Video tidak ditemukan: "%COVER%"& goto menu
if not exist "%AUDIO%" echo Audio tidak ditemukan: "%AUDIO%"& goto menu
rem Jangan timpa: kunci lama yang hilang membuat video lama tidak bisa dibuka.
if exist "out\%NAMA%\kunci.json" echo Folder "out\%NAMA%" sudah berisi hasil. Pakai nama lain.& goto menu
echo Buat password minimal 12 karakter. Ketikan tidak tampil di layar.
"%PY%" -m src.cli embed --cover "%COVER%" --audio "%AUDIO%" --out "out\%NAMA%\stego.avi" --key "out\%NAMA%\kunci.json"
if errorlevel 1 echo GAGAL. Baca pesan di atas.& goto menu
echo SELESAI. Hasil ada di "out\%NAMA%". Simpan password-nya: kalau hilang, audio tidak bisa dibuka.
goto menu

:extract
echo.
echo Seret file ke jendela ini atau ketik lokasinya. Enter saja = pakai contoh.
set "STEGO=out\demo\stego.avi"
set /p "STEGO=Video berisi audio [%STEGO%]: "
set "STEGO=%STEGO:"=%"
if not exist "%STEGO%" echo Video tidak ditemukan: "%STEGO%"& goto menu
for %%F in ("%STEGO%") do set "FOLDER=%%~dpF"
set "KUNCI=%FOLDER%kunci.json"
set /p "KUNCI=File kunci [%KUNCI%]: "
set "KUNCI=%KUNCI:"=%"
if not exist "%KUNCI%" echo File kunci tidak ditemukan: "%KUNCI%"& goto menu
"%PY%" -m src.cli extract --stego "%STEGO%" --key "%KUNCI%" --out "%FOLDER%hasil.wav"
if errorlevel 1 echo GAGAL. Audio tidak ditulis.& goto menu
echo SELESAI. Audio ada di "%FOLDER%hasil.wav"
goto menu

:test
"%PY%" -m pytest -q
goto menu

:noffmpeg
echo FFmpeg belum ada. Pasang dengan: winget install --id Gyan.FFmpeg -e
echo Setelah itu tutup jendela ini dan buka lagi run.bat.
goto stop

:nopython
echo Python belum ada. Pasang Python 3.10 atau lebih baru dari python.org, centang "Add to PATH".
goto stop

:noinstall
echo Pemasangan paket gagal. Cek koneksi internet, lalu coba lagi.

:stop
pause
exit /b 1

:end
endlocal
