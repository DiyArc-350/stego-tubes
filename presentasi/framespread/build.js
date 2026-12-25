// Presentasi baru: masalah, solusi, bukti, batasan. Angka dibaca dari ../build/data.json.
//   node build.js <path apply_theme.js>
const pptxgen = require("pptxgenjs");
const path = require("path");
const fs = require("fs");
const D = require("../build/data.json");
const SN = require("../build/snippets.json");

const THEME = {
  name: "Frame Plum", headFontFace: "Century Schoolbook", bodyFontFace: "Calibri",
  colors: {
    dk1: "231C29", lt1: "FFFFFF", dk2: "35184A", lt2: "F3EEF7", accent1: "7A3BA8", accent2: "D9742B",
    accent3: "2F7D5B", accent4: "B83246", accent5: "766D80", accent6: "CDB8DD", hlink: "7A3BA8", folHlink: "35184A",
  },
};
const T = THEME.colors, GRID = "DDD5E3";
const fmt = (n, d = 1) => n.toFixed(d).replace(".", ",");
const OLD = ["sequential", "bitshuffle", "xor", "randompos"];
const X = D.spread.xor, F = D.spread.framespread, V = D.spread.cover; // per durasi 1, 3, 5, 10 detik
const capX = D.spread_test.cap.xor, capF = D.spread_test.cap.framespread;
const tX = D.spread_test.time10.xor, tF = D.spread_test.time10.framespread;

// Hasil per video, dibaca langsung dari CSV eksperimen. Kopdes = data utama di data.json.
const RES = path.join(__dirname, "..", "..", "results");
const csv = (f) => { const [h, ...rows] = fs.readFileSync(f, "utf8").trim().split(/\r?\n/).map(l => l.split(",")); return rows.map(v => Object.fromEntries(h.map((k, i) => [k, v[i]]))); };
const VID = [["Kopdes", RES], ["Danau", path.join(RES, "per_cover", "danau")], ["Shibuya", path.join(RES, "per_cover", "shibuya")]].map(([name, dir]) => {
  const x = csv(path.join(dir, "extra_metrics.csv")), res = csv(path.join(dir, "results.csv"));
  const rs = (m, k) => Number(x.find(q => q.method === m && Number(q.audio_seconds) === 10)[k]);
  const s12 = res.filter(q => q.scenario === "S1-S2");
  if (s12.length !== 20 || !s12.every(q => q.hash_match === "True")) throw new Error(`audio ${name} tidak utuh`);
  return { name, max: (m) => rs(m, "rs_gap_max"), avg: (m) => rs(m, "rs_gap_video"), over: (m) => rs(m, "frames_over_limit"),
    chi: (m) => Number(res.find(q => q.scenario === "S3" && q.method === m).chi2_pvalue) };
});
const range = (f) => { const v = VID.map(f); return `${fmt(Math.min(...v))}-${fmt(Math.max(...v))}%`; };
const FSP = "framespread";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.title = "Steganografi Audio pada Video AVI Berbasis LSB dengan Enkripsi XOR dan Penyebaran Bit Antar-Frame (FrameSpread)";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// Nomor halaman otomatis: teks "Halaman" di layout, angkanya field PowerPoint.
const num = (color) => ({ x: 12.2, y: 6.92, w: 0.5, h: 0.36, fontSize: 14, bold: true, color, align: "right", valign: "middle", margin: 0 });
const page = (color) => ({ text: { text: "Halaman", options: { x: 11.0, y: 6.92, w: 1.3, h: 0.36, fontSize: 14, color, align: "right", valign: "middle", margin: 0 } } });
const TITLE = { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.45, w: 12.1, h: 0.8, fontSize: 30, bold: true, color: C.text2, align: "left", valign: "top", margin: 0 }, text: "" } };
// Penanda bagian di atas judul, diisi dari nama section.
const TAG = (x, y, color) => ({ placeholder: { options: { name: "bagian", type: "body", x, y, w: 11.6, h: 0.28, fontSize: 14, bold: true, color, align: "left", valign: "top", margin: 0 }, text: "" } });
const foot = (t) => ({ text: { text: t, options: { x: 0.6, y: 6.98, w: 9, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } });
pres.defineSlideMaster({ title: "UTAMA", background: { color: C.background1 }, objects: [TITLE, TAG(0.6, 0.2, C.accent1), page(C.accent5), foot("XOR + FrameSpread  ·  Keamanan Informasi")], slideNumber: num(C.accent1) });
pres.defineSlideMaster({ title: "CADANGAN", background: { color: C.background1 }, objects: [TITLE, TAG(0.6, 0.2, C.accent1), page(C.accent5), foot("Cadangan untuk tanya jawab")], slideNumber: num(C.accent1) });
pres.defineSlideMaster({
  title: "GELAP", background: { color: C.text2 }, objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 0.6, w: 11.7, h: 0.8, fontSize: 32, bold: true, color: C.background1, align: "left", valign: "top", margin: 0 }, text: "" } }, TAG(0.8, 0.3, C.accent6), page(C.accent6)], slideNumber: num(C.background1),
});
pres.defineSlideMaster({
  title: "SAMPUL", background: { color: C.text2 }, objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 0.9, w: 11.6, h: 2.3, fontSize: 32, bold: true, color: C.background1, align: "left", valign: "top", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 3.3, w: 11.6, h: 0.5, fontSize: 18, color: C.accent6, valign: "top", margin: 0 }, text: "" } }, { placeholder: { options: { name: "anggota", type: "body", x: 0.8, y: 3.75, w: 11.6, h: 0.5, fontSize: 18, color: C.background1, valign: "top", margin: 0 }, text: "" } }],
});

// --- komponen ---------------------------------------------------------------
let section = "";
let part = 0;
const tag = () => `Bagian ${part}: ${section}`;
const begin = (t) => { section = t; part++; pres.addSection({ title: t }); };
function slide(title, notes, masterName = "UTAMA") {
  const s = pres.addSlide({ masterName, sectionTitle: section });
  s.addText(section === "Cadangan" ? section : tag(), { placeholder: "bagian" });
  s.addText(title, { placeholder: "title" });
  s.addNotes(notes);
  return s;
}
const text = (s, t, x, y, w, h, o = {}) => s.addText(t, { x, y, w, h, fontSize: 16, color: C.text1, margin: 0, valign: "top", isTextBox: true, ...o });
const card = (s, x, y, w, h, name, color = C.background2) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color }, line: { type: "none" }, objectName: name });
const bullets = (lines) => lines.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < lines.length - 1 } }));
const H = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 } } });
const B = (t, color = C.text1) => ({ text: t, options: { bold: true, color } });
const good = (t) => B(t, C.accent3), bad = (t) => B(t, C.accent4);
const hi = (t) => ({ text: t, options: { bold: true, fill: { color: C.background2 } } });
const table = (s, head, rows, x, y, w, colW, o = {}) => s.addTable([head.map(H), ...rows], { x, y, w, colW, fontSize: 14, color: C.text1, rowH: 0.45, border: { type: "solid", pt: 0.5, color: GRID }, valign: "middle", objectName: "tabel", ...o });
const headBody = (s, head, body, x, y, w, h, o = {}) => text(s, [
  { text: head, options: { bold: true, fontSize: 18, color: o.headColor || C.text2, breakLine: true } }, { text: body, options: { fontSize: o.size || 15 } }], x, y, w, h, { paraSpaceAfter: 5 });
function code(s, t, x, y, w, h, size, name) {
  card(s, x, y, w, h, name, C.text2);
  text(s, t, x + 0.15, y + 0.18, w - 0.3, h - 0.36, { fontFace: "Consolas", fontSize: size, color: C.background1, objectName: `${name}-teks` });
}
const CHART = {
  catAxisLabelColor: T.dk1, valAxisLabelColor: T.dk1, catAxisLabelFontSize: 13, valAxisLabelFontSize: 12,
  catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", dataLabelFontSize: 13, dataLabelColor: T.dk1,
  valGridLine: { color: GRID, size: 0.5 }, catGridLine: { style: "none" }, showTitle: true, titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: T.dk1,
  legendFontFace: "+mn-lt", legendFontSize: 13, legendColor: T.dk1, valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20,
  showValAxisTitle: true, valAxisTitle: "Selisih RS (%)", valAxisTitleFontFace: "+mn-lt", valAxisTitleFontSize: 12, valAxisTitleColor: T.dk1,
};
// Motif: deretan frame. mode "penuh" = 1 dari 12 frame penuh; "sebar" = semua frame terisi 8%.
const DOTS = [[0.08, 0.15], [0.52, 0.08], [0.3, 0.42], [0.66, 0.55], [0.12, 0.74], [0.46, 0.86], [0.8, 0.28], [0.22, 0.6], [0.6, 0.72]];
function strip(s, x, y, w, h, gap, mode, dark = false) {
  const dot = Math.sqrt(0.08 * w * h / 6);
  for (let i = 0; i < 12; i++) {
    const fx = x + i * (w + gap), full = mode === "penuh" && i === 0;
    s.addShape(pres.shapes.RECTANGLE, { x: fx, y, w, h, fill: full ? { color: C.accent2 } : { color: dark ? C.text2 : C.background2 }, line: { color: C.accent6, width: 0.75 }, objectName: `frame-${mode}-${i}` });
    if (mode === "sebar") for (let k = 0; k < 6; k++) {
      const [dx, dy] = DOTS[(i * 4 + k) % DOTS.length];
      s.addShape(pres.shapes.RECTANGLE, { x: fx + dx * w, y: y + dy * h, w: dot, h: dot, fill: { color: dark ? C.accent6 : C.accent1 }, objectName: `bit-${i}-${k}` });
    }
  }
}

// === A. Masalah ==============================================================
begin("Masalah");
let s = pres.addSlide({ masterName: "SAMPUL", sectionTitle: section });
s.addText([{ text: "Steganografi Audio pada Video AVI Berbasis LSB" }, { text: "dengan Enkripsi XOR dan Penyebaran Bit", options: { softBreakBefore: true } }, { text: "Antar-Frame (FrameSpread)", options: { softBreakBefore: true } }], { placeholder: "title" });
s.addText("Mata kuliah Keamanan Informasi", { placeholder: "body" });
s.addText("[Isi nama dan NIM anggota kelompok]", { placeholder: "anggota" });
strip(s, 0.8, 4.7, 0.8, 1.4, 0.18, "sebar", true);
s.addNotes("Perkenalkan anggota kelompok dulu. Lalu: kami menyembunyikan file audio di dalam video, dan mencoba membuat jejaknya lebih sulit ditemukan di setiap frame.");

s = slide("Pesan rahasia butuh dua perlindungan", "Misalnya ada narasumber yang mau mengirim rekaman suara ke jurnalis. Kalau rekamannya hanya dienkripsi, isinya memang aman, tetapi orang yang melihat file itu langsung tahu ada sesuatu yang dirahasiakan. Karena itu kami butuh dua hal: isinya tidak bisa dibaca, dan keberadaannya sulit diketahui. Yang pertama dikerjakan enkripsi, yang kedua dibantu steganografi. Dua-duanya kami uji.");
[["Isinya tidak terbaca", "Kalau video jatuh ke orang lain, rekamannya tetap tidak bisa diputar.", "Dijawab dengan enkripsi XOR", C.accent2],
 ["Keberadaannya sulit diketahui", "Orang yang memeriksa video tidak mudah menemukan tanda ada pesan.", "Dibantu dengan FrameSpread", C.accent1]].forEach(([h, b, a, col], i) => {
  const x = 0.6 + i * 6.2;
  card(s, x, 1.6, 5.9, 3.5, `kebutuhan-${i}`);
  s.addShape(pres.shapes.OVAL, { x: x + 0.35, y: 1.95, w: 0.7, h: 0.7, fill: { color: col }, line: { type: "none" }, objectName: `nomor-${i}` });
  text(s, String(i + 1), x + 0.35, 1.95, 0.7, 0.7, { fontSize: 22, bold: true, color: C.background1, align: "center", valign: "middle" });
  text(s, h, x + 1.3, 1.95, 4.4, 0.7, { fontSize: 22, bold: true, color: C.text2, valign: "middle" });
  text(s, b, x + 0.35, 2.95, 5.2, 0.95, { fontSize: 18 });
  text(s, a, x + 0.35, 4.2, 5.2, 0.5, { fontSize: 18, bold: true, color: col });
});
text(s, "Contoh: narasumber mengirim rekaman suara ke jurnalis lewat video yang terlihat biasa.", 0.6, 5.55, 12.1, 0.5, { fontSize: 18, italic: true });

s = slide("LSB: audio disimpan di bit warna paling akhir", "Setiap piksel punya tiga angka warna: merah, hijau, dan biru. Tiap angka terdiri dari delapan bit, dan bit terakhirnya kami ganti dengan satu bit audio. Di contoh ini 154 berubah jadi 155. Selisihnya cuma satu dari 255, jadi mata tidak bisa melihatnya. Satu frame video kami muat sekitar 84 kilobyte. Kalau ditanya hitungannya: 360 x 640 x 3 = 691.200 bit = 86.400 byte = 84,4 KiB.");
[["Warna asli", "154", "1001101", "0", C.accent5], ["Setelah disisipi bit audio 1", "155", "1001101", "1", C.accent1]].forEach(([l, v, a, z, col], i) => {
  const y = 1.6 + i * 1.75;
  text(s, l, 0.6, y, 4, 0.35, { fontSize: 16, bold: true });
  text(s, v, 0.6, y + 0.4, 1.7, 0.9, { fontSize: 48, bold: true, color: col, fontFace: THEME.headFontFace, valign: "middle" });
  [...a, z].forEach((b, k) => {
    const last = k === 7;
    s.addShape(pres.shapes.RECTANGLE, { x: 2.5 + k * 0.68, y: y + 0.45, w: 0.6, h: 0.8, fill: { color: last ? col : C.background2 }, line: { type: "none" }, objectName: `bit-${i}-${k}` });
    text(s, b, 2.5 + k * 0.68, y + 0.45, 0.6, 0.8, { fontSize: 24, bold: true, align: "center", valign: "middle", color: last ? C.background1 : C.text1 });
  });
});
card(s, 8.6, 1.6, 4.1, 3.0, "kapasitas-frame");
text(s, "±84 KB", 8.9, 1.85, 3.5, 0.9, { fontSize: 44, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
text(s, "muat di satu frame 360×640: tiga warna per piksel, satu bit per warna", 8.9, 2.85, 3.5, 1.5, { fontSize: 18 });
card(s, 0.6, 5.05, 12.1, 1.45, "kelemahan", C.accent4);
text(s, [{ text: "Kelemahan LSB", options: { bold: true, fontSize: 22, breakLine: true } }, { text: "Meninggalkan pola statistik yang bisa dideteksi, dan rusak kalau video dikompres.", options: { fontSize: 20 } }], 0.9, 5.05, 11.5, 1.45, { color: C.background1, valign: "middle", paraSpaceAfter: 4 });

const HYP = [["H1", "Kualitas video keempat metode hampir sama"], ["H2", "Audio kembali utuh pada AVI lossless"], ["H3", "Posisi acak paling sulit dideteksi"], ["H4", "Rusak setelah H.264, kecuali pada CRF 0"]];
s = slide("Pertanyaan dan dugaan awal", "Tujuannya menyembunyikan audio supaya isinya tidak terbaca dan jejaknya sulit ditemukan. Empat pertanyaan ini kami tulis sebelum eksperimen, lengkap dengan hipotesisnya. Pertanyaan yang di bawah baru muncul setelah kami melihat hasil awal, jadi memang tidak punya hipotesis.");
text(s, [B("Tujuan: ", C.accent1), { text: "menyembunyikan audio di video supaya isinya tidak terbaca dan jejaknya di setiap frame sulit ditemukan." }], 0.6, 1.4, 12.1, 0.75, { fontSize: 18 });
table(s, ["", "Pertanyaan", "Hipotesis sebelum eksperimen"], [
  [B("H1", C.accent1), "Apakah cara mengolah audio memengaruhi kualitas video?", HYP[0][1]],
  [B("H2", C.accent1), "Apakah audio kembali sama persis?", HYP[1][1]],
  [B("H3", C.accent1), "Metode mana yang paling sulit dideteksi?", HYP[2][1]],
  [B("H4", C.accent1), "Apa yang terjadi kalau video dikompres?", HYP[3][1]],
], 0.6, 2.35, 12.1, [0.9, 5.8, 5.4], { fontSize: 16, rowH: 0.54 });
text(s, "4 metode awal: sequential, bitshuffle, xor, randompos (dijelaskan di slide 6).", 0.6, 5.15, 12.1, 0.35, { fontSize: 14, italic: true, color: C.accent5 });
card(s, 0.6, 5.6, 12.1, 1.15, "pertanyaan-lanjutan");
headBody(s, "Pertanyaan lanjutan, muncul setelah melihat hasil awal", "Bisakah jejak di setiap frame dikurangi tanpa mengorbankan kerahasiaan isi?", 0.9, 5.7, 11.5, 0.95, { headColor: C.accent1, size: 18 });

// === B. Mencari dasar =========================================================
begin("Mencari dasar");
s = slide("Data yang sama, lima jenis uji", "Kami memakai tiga video yang isinya berbeda. Kopdes berisi orang bicara dengan teks, danau tenang dengan banyak air dan langit, dan Shibuya ramai dengan banyak detail. Audio dan kuncinya sama untuk semua metode supaya adil. PSNR dan SSIM menilai kualitas gambar, sedangkan BER dan SHA-256 mengecek apakah audionya kembali utuh. Untuk deteksi kami pakai chi-square dan RS Analysis karena keduanya memang dibuat untuk mencari LSB. H.264 kami pilih karena paling umum di internet. Terakhir, uji kunci salah untuk melihat apakah isinya tetap rahasia.");
card(s, 0.6, 1.5, 5.2, 5.2, "data-uji");
text(s, [{ text: "Data uji", options: { bold: true, fontSize: 20, color: C.text2, breakLine: true } },
  { text: "3 video: Kopdes, danau, Shibuya. Masing-masing 10 detik, 250-251 frame, 230.400 piksel", options: { bullet: true, breakLine: true } },
  { text: "1 rekaman WAV, dipotong 1, 3, 5, dan 10 detik", options: { bullet: true, breakLine: true } },
  { text: "Hasil disimpan sebagai AVI lossless", options: { bullet: true, breakLine: true } },
  { text: "Kunci benar 12345, kunci salah 54321", options: { bullet: true } }], 0.85, 1.75, 4.7, 3.5, { fontSize: 18, paraSpaceAfter: 9 });
[["kopdes", 0.85, 0.61], ["danau", 1.56, 1.93], ["shibuya", 3.59, 1.93]].forEach(([v, x, w]) => s.addImage({ path: path.join(__dirname, `video_${v}.png`), x, y: 5.35, w, h: v === "kopdes" ? w * 16 / 9 : w * 9 / 16, altText: `Cuplikan video ${v}`, objectName: `video-${v}` }));
table(s, ["Uji", "Diukur dengan", "Kenapa dipakai"], [
  [B("S1 Kualitas"), "MSE, RMSE, PSNR, SSIM, R, Q", "Menilai apakah perubahan terlihat mata"],
  [B("S2 Keutuhan"), "BER dan SHA-256", "Audio harus kembali sama persis"],
  [B("S3 Deteksi"), "Chi-square, RS Analysis, histogram selisih piksel", "Dipakai untuk mencari jejak statistik LSB"],
  [B("S4 Kompresi"), "BER setelah H.264, CRF 0, 18, 23, 28", "Format paling umum di internet"],
  [B("S5 Kunci salah"), "BER dengan kunci lain", "Mengukur kerahasiaan isi"],
  [B("Kapasitas"), "Byte maksimum dan bpp", "File WAV besar, jadi harus terbukti muat"],
], 6.1, 1.5, 6.6, [1.5, 2.5, 2.6], { rowH: 0.74, fontSize: 14 });

const info = { sequential: "Tidak diolah", bitshuffle: "Urutan bit di tiap byte diacak", xor: "Dienkripsi dengan deret acak dari kunci", randompos: "Tidak diolah, posisinya diacak di dalam frame" };
const secret = { sequential: bad("0%: terbaca siapa saja"), bitshuffle: bad(`${fmt(D.wrong.bitshuffle)}%: bocor sebagian`), xor: good(`${fmt(D.wrong.xor)}%: acak penuh`), randompos: B(`${fmt(D.wrong.randompos)}%: tidak terbaca`) };
const avg = (a) => a.reduce((p, q) => p + q, 0) / a.length;
s = slide("Kualitas sama, yang berbeda kerahasiaannya", "Kualitas video keempat metode sama, karena jumlah bit yang diganti juga sama. Audionya kembali utuh di semua percobaan. PSNR dan waktu di tabel ini dari video Kopdes, dan PSNR di dua video lain hampir sama. Bedanya ada di kolom terakhir, saat kuncinya salah. BER 50 persen berarti hasilnya sama saja dengan menebak, dan itu yang kami cari. Hanya XOR yang sampai ke sana.");
table(s, ["Metode", "Cara mengolah audio", "PSNR", "Audio utuh", "Waktu sisip", "BER dengan kunci salah"],
  OLD.map(m => [B(m), info[m], `${fmt(avg(D.psnr[m]), 2)} dB`, "12 dari 12", `${fmt(D.time[m][0], 1)} detik`, secret[m]].map(c => m !== "xor" ? c : { text: c.text ?? c, options: { ...(c.options || {}), bold: true, fill: { color: C.background2 } } })),
  0.6, 1.4, 12.1, [1.6, 3.9, 1.3, 1.3, 1.4, 2.6], { fontSize: 16, rowH: 0.68 });
[["≥ 51,3 dB", "PSNR semua metode di tiga video. Di atas 40 dB, beda tidak terlihat mata."], ["48/48", "percobaan di tiga video mengembalikan audio yang sama persis."], ["± 50%", "BER semua metode setelah H.264 CRF 18-28: audio rusak total."]].forEach(([n, t], i) => {
  text(s, n, 0.6 + i * 4.1, 5.15, 3.8, 0.65, { fontSize: 32, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
  text(s, t, 0.6 + i * 4.1, 5.82, 3.7, 0.6, { fontSize: 15 });
});
text(s, "PSNR dan waktu di tabel dari video Kopdes.", 0.6, 6.55, 9, 0.3, { fontSize: 13, italic: true, color: C.accent5 });

s = slide("XOR dipilih, tetapi pesannya masih ketahuan", "Kami memilih XOR karena isinya paling rahasia, sementara kualitas dan waktunya setara dengan yang lain. Masalahnya terlihat di grafik ini, yang menunjukkan frame dengan jejak paling besar di video Kopdes. Video asli paling tinggi sekitar 6 persen, sedangkan keempat metode di atas 80 persen. Angka di danau dan Shibuya lebih kecil, tetapi jaraknya ke video asli tetap jauh. Isinya memang tidak terbaca, tetapi orang bisa tahu ada pesan. Di chi-square, XOR dan randompos ketahuan di ketiga video. Sequential dan bitshuffle lolos di Kopdes dan danau, lalu ketahuan di Shibuya.");
const cats = ["video asli", ...OLD];
s.addChart(pres.charts.BAR, [{ name: "Selisih RS", labels: cats, values: [V[3].rs_gap_max, ...OLD.map(m => D.rs_max10[m])] }], {
  x: 0.6, y: 1.5, w: 7.7, h: 5.2, barDir: "col", ...CHART, chartColors: [T.accent5, T.accent6, T.accent6, T.accent2, T.accent6], showLegend: false, showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0",
  title: "Frame dengan jejak RS tertinggi (video Kopdes, audio 10 detik)", objectName: "grafik-rs-4-metode" });
headBody(s, "Kenapa XOR", "Hanya XOR yang acak penuh dengan kunci salah. Kualitas dan waktunya setara metode lain.", 8.7, 1.6, 4.0, 1.5, { headColor: C.accent3, size: 16 });
headBody(s, "Masalahnya", `RS menemukan keempat metode. Di danau dan Shibuya polanya sama: ${fmt(Math.min(...VID.slice(1).flatMap(v => OLD.map(m => v.max(m)))), 0)}-${fmt(Math.max(...VID.slice(1).flatMap(v => OLD.map(m => v.max(m)))), 0)}%, video asli di bawah 2%.`, 8.7, 3.35, 4.0, 1.6, { headColor: C.accent4, size: 16 });
headBody(s, "Chi-square", "xor dan randompos ketahuan di tiga video. sequential dan bitshuffle hanya di Shibuya.", 8.7, 5.15, 4.0, 1.5, { size: 16 });

// === C. Solusi ================================================================
begin("Solusi");
s = slide("Kenapa FrameSpread dipilih", "Dari grafik tadi, apa pun cara mengolah audionya, jejaknya tetap tinggi karena framenya terisi penuh. Padahal 230 dari 251 frame masih kosong. Kalau yang diubah hanya letak bitnya, enkripsi XOR tetap jalan seperti biasa. Kami juga mempertimbangkan cara lain. Mengacak posisi di dalam frame sudah kami uji dan tidak cukup. Kode koreksi kesalahan tidak mengurangi jejak. DCT belum kami uji dan tekniknya sudah di luar LSB, jadi kami masukkan ke saran.");
[["Frame penuh adalah sumbernya", `Jejak tertinggi tetap ${fmt(Math.min(...OLD.map(m => D.rs_max10[m])), 0)}-${fmt(Math.max(...OLD.map(m => D.rs_max10[m])), 0)}% di Kopdes, apa pun cara mengolah audionya.`],
 [`${251 - D.frames[3]} dari 251 frame kosong`, `Audio 10 detik hanya mengisi ${D.frames[3]} frame pertama.`],
 ["Kelebihan XOR tetap ada", "Hanya letak bit yang berubah. Isi tetap dienkripsi."]].forEach(([h, b], i) => {
  card(s, 0.6 + i * 4.1, 1.5, 3.9, 1.4, `alasan-${i}`);
  headBody(s, h, b, 0.82 + i * 4.1, 1.65, 3.5, 1.1, { headColor: C.accent1 });
});
table(s, ["Pilihan perbaikan", "Mengurangi jejak per frame?", "Keputusan"], [
  ["Acak posisi di dalam frame (randompos)", `Tidak cukup. Frame tetap penuh, RS tertinggi ${fmt(D.rs_max10.randompos)}% (Kopdes)`, "Tidak dipilih"],
  ["Kode koreksi kesalahan", "Tidak, karena fungsinya memperbaiki bit rusak", "Tidak dipilih"],
  ["Pindah ke DCT", "Belum diuji. Tujuannya tahan kompresi, dan bukan LSB lagi", "Saran lanjutan"],
  [hi("Sebar ke semua frame (FrameSpread)"), hi(`Ya. RS tertinggi turun dari ${fmt(D.rs_max10.xor)}% ke ${fmt(D.rs_max10.framespread)}% (Kopdes)`), hi("Dipilih")],
], 0.6, 3.3, 12.1, [4.1, 5.9, 2.1], { fontSize: 16, rowH: 0.62 });

s = slide("Cara kerja: enkripsi dulu, lalu sebar merata", "Audio dienkripsi dulu dengan XOR, lalu bitnya dibagi rata ke 251 frame. Posisi di tiap frame dipilih acak memakai kunci. Baris pertama adalah cara lama: audio 10 detik menumpuk di 21 frame pertama. Baris kedua FrameSpread, semua frame dipakai dan masing-masing terisi sekitar 8 persen. Untuk mengambil audionya, langkahnya dibalik dengan kunci yang sama. Dua belas kotak ini mewakili 251 frame.");
const steps = [["Audio WAV", "file utuh"], ["XOR", "isi jadi acak"], ["Bagi rata", "ke 251 frame"], ["Posisi acak", "dari kunci"], ["Video AVI", "lossless FFV1"]];
steps.forEach(([h, b], i) => {
  const x = 0.6 + i * 2.5, on = i > 0 && i < 4;
  card(s, x, 1.5, 2.1, 1.15, `langkah-${i}`, on ? C.accent1 : C.background2);
  text(s, [{ text: h, options: { bold: true, fontSize: 18, breakLine: true } }, { text: b, options: { fontSize: 14 } }], x, 1.5, 2.1, 1.15, { align: "center", valign: "middle", color: on ? C.background1 : C.text1 });
  if (i < 4) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.17, y: 1.95, w: 0.26, h: 0.25, fill: { color: C.accent5 }, line: { type: "none" }, objectName: `panah-${i}` });
});
text(s, [B("XOR saja  "), { text: `Frame diisi penuh satu per satu: ${D.frames[3]} dari 251 frame` }], 0.6, 3.0, 12.1, 0.35);
strip(s, 0.6, 3.42, 0.85, 1.1, 0.17, "penuh");
text(s, [B("XOR + FrameSpread  "), { text: "Semua frame dipakai, masing-masing terisi sekitar 8%" }], 0.6, 4.8, 12.1, 0.35);
strip(s, 0.6, 5.22, 0.85, 1.1, 0.17, "sebar");
text(s, "Ilustrasi untuk audio 10 detik. 12 kotak mewakili 251 frame.", 0.6, 6.45, 12.1, 0.3, { fontSize: 13, italic: true, color: C.accent5 });

const inti = (t) => t.split("\n").filter(l => l.trim() && !l.trim().startsWith("#")).join("\n"); // tanpa komentar dan baris kosong
function codePair(sl, L, R, rows, h, size = 12) {
  [[0.6, L, C.accent2], [6.75, R, C.accent1]].forEach(([x, k, col], i) => {
    text(sl, [{ text: k.head, options: { bold: true, fontSize: 17, color: col } }, { text: `   ${k.file}`, options: { fontSize: 12, color: C.accent5 } }], x, 1.35, 5.95, 0.35, { valign: "middle" });
    code(sl, k.code, x, 1.75, 5.95, h, size, `kode-${i}`);
  });
  table(sl, ["Bagian", L.head, R.head], rows.map(([k, a, b]) => [B(k), a, b]), 0.6, 1.75 + h + 0.2, 12.1, [2.1, 5.0, 5.0], { rowH: 0.42 });
}
s = slide("Yang berubah di kode hanya cara menempatkan bit", "Kode di kiri mengisi satu frame sampai penuh, baru pindah ke frame berikutnya. Kode di kanan menghitung dulu jatah tiap frame, lalu memilih posisi acak dari kunci. HEADER_BITS adalah 32 tempat pertama yang menyimpan panjang audio, jadi tidak boleh ditimpa. Enkripsinya sama persis. Kodenya kami sederhanakan sedikit supaya muat di slide.");
codePair(s, { head: "XOR saja", file: "src/stego.py · _payload_slots()", code: inti(SN.cmp_xor) }, { head: "XOR + FrameSpread", file: "src/stego.py · _spread_slots()", code: inti(SN.cmp_spread) }, [
  ["Pembagian bit", "Satu frame sampai penuh, lalu lanjut", "Rata ke semua frame, selisih maksimal 1 bit"],
  ["Posisi di frame", "Berurutan dari piksel pertama", "Acak, dibuat dari kunci"],
  ["Enkripsi isi", "XOR dengan deret acak SHA-256", "Sama persis"]], 2.45, 13);

// === D. Bukti =================================================================
begin("Bukti");
s = slide("Demo: audio kembali utuh, kunci salah gagal", "Ini hasil saat programnya dijalankan. Audio disisipkan, lalu diambil lagi, dan hash SHA-256-nya sama persis dengan file asli. Waktu kuncinya kami ganti dengan yang salah, awal file hasilnya bukan lagi penanda WAV, jadi tidak bisa diputar. Program menulis header_corrupt karena panjang audio di header ikut dienkripsi. Di kanan ada frame yang sama dari video asli dan video yang sudah berisi audio 5 detik. Teks terminalnya dipersingkat, versi lengkapnya ada di folder results/demo.");
const line = (src, re) => src.split("\n").find(l => re.test(l));
const sha = SN.term1.match(/SHA-256: (\w{16})/)[1], shaAsli = SN.term1.trim().split("\n").pop().slice(0, 16);
if (sha !== shaAsli) throw new Error("hash demo tidak sama");
code(s, [
  "# 1. Sisipkan audio 5 detik", "$ python -m src.cli embed --method framespread --seed 12345 ...", line(SN.term1, /^Embed selesai/).replace(", codec", ",\n  codec"), "",
  "# 2. Ambil kembali dengan kunci yang benar", "$ python -m src.cli extract --key kunci.json ...", line(SN.term1, /^Extract selesai/).split(":")[0], `SHA-256 hasil : ${sha}...`, `SHA-256 asli  : ${shaAsli}...`, "",
  "# 3. Ambil dengan kunci salah (54321)", "$ python -m src.cli extract --key kunci_salah.json ...", line(SN.term2, /^Extract selesai/).split(":")[0],
  "awal file asli  : b'RIFF....WAVE'", `awal file hasil : ${line(SN.term2, /^b'\\x/)}`].join("\n"), 0.6, 1.5, 7.3, 4.6, 14, "terminal");
text(s, [B("header_corrupt: "), { text: "panjang audio di header juga dienkripsi, jadi kunci salah menghasilkan panjang yang tidak masuk akal. " }, { text: "Teks terminal dipersingkat.", options: { italic: true, color: C.accent5 } }], 0.6, 6.2, 7.3, 0.6, { fontSize: 14 });
[["frame_asli.png", "Video asli", C.text1], ["frame_stego.png", "Berisi audio 5 detik", C.accent1]].forEach(([f, l, col], i) => {
  const x = 8.2 + i * 2.35;
  s.addImage({ path: path.join(__dirname, f), x, y: 1.5, w: 2.15, h: 2.15 * 640 / 360, altText: `Frame 126, ${l}`, objectName: f });
  text(s, l, x, 5.42, 2.15, 0.35, { fontSize: 15, bold: true, color: col, align: "center" });
});
text(s, "Frame ke-126. Bedanya tidak terlihat mata.", 8.2, 5.8, 4.5, 0.35, { fontSize: 14, align: "center" });

s = slide("Jejak per frame turun di ketiga video", "Kalau frame diperiksa satu per satu, jejak tertinggi turun lima sampai tujuh kali. Di Kopdes dari 90 jadi 18 persen, di danau dari 48 jadi 9, dan di Shibuya dari 38 jadi 5. Tetapi rata-rata seluruh video tidak ikut turun. Di Kopdes hampir sama, di Shibuya naik sedikit, dan di danau naik dari 3,9 jadi 7 persen. Selain itu, hampir semua frame sekarang melewati batas video asli, padahal dengan XOR saja hanya 21 frame. Jadi FrameSpread membantu kalau orang memeriksa frame satu per satu, tetapi tidak membantu kalau seluruh video dirata-rata.");
s.addChart(pres.charts.BAR, [["XOR saja", "xor"], ["XOR + FrameSpread", FSP], ["Video asli", "cover"]].map(([name, m]) => ({ name, labels: VID.map(v => v.name), values: VID.map(v => v.max(m)) })), {
  x: 0.6, y: 1.5, w: 7.7, h: 5.2, barDir: "col", barGrouping: "clustered", ...CHART, chartColors: [T.accent2, T.accent1, T.accent5], showLegend: true, legendPos: "b", showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0",
  title: "Frame dengan jejak RS tertinggi (audio 10 detik)", objectName: "grafik-framespread" });
headBody(s, "Per frame: turun 5-7 kali", "Berlaku di ketiga video. Chi-square frame pertama juga turun dari 1,00 ke 0,00 (audio 5 detik).", 8.7, 1.6, 4.0, 1.5, { headColor: C.accent3, size: 16 });
headBody(s, "Seluruh video: tidak turun", VID.map(v => `${v.name}: ${fmt(v.avg("xor"))}% jadi ${fmt(v.avg(FSP))}%`).join("\n"), 8.7, 3.3, 4.0, 1.5, { headColor: C.accent4, size: 16 });
headBody(s, "Masih bisa dideteksi", `${Math.min(...VID.map(v => v.over(FSP)))}-${Math.max(...VID.map(v => v.over(FSP)))} frame melewati batas video asli, dibanding ${VID[0].over("xor")} frame pada XOR saja.`, 8.7, 5.15, 4.0, 1.5, { headColor: C.accent4, size: 16 });

s = slide("Deteksi per frame membaik, waktu memburuk", "FrameSpread kami uji dengan skenario yang sama di tiga video. Kualitas, keutuhan, kompresi, dan kerahasiaannya sama dengan XOR saja. Deteksi per frame membaik. Yang memburuk ada dua: rata-rata jejak seluruh video, terutama di video danau, dan waktu, yang dua sampai tiga kali lebih lama karena semua frame harus dibaca. PSNR di tabel ini dihitung untuk seluruh video. Kalau hanya dihitung di frame yang berisi audio, angka FrameSpread akan terlihat jauh lebih tinggi, dan perbandingannya jadi tidak adil.");
const crf = (m) => `${fmt(D.ber_crf[m][0], 0)}% lalu ± ${fmt(D.ber_crf[m][1], 0)}%`;
table(s, ["Uji", "Ukuran", "XOR saja", "XOR + FrameSpread", "Perubahan"], [
  [B("S1 Kualitas"), "PSNR seluruh video", `${fmt(X[3].psnr_video, 2)} dB`, `${fmt(F[3].psnr_video, 2)} dB`, "Sama"],
  [B("S2 Keutuhan"), "BER dan SHA-256", "0%, sama 12 dari 12", "0%, sama 12 dari 12", "Sama"],
  [B("S3 Deteksi"), "Chi-square frame pertama", fmt(D.chi2.kopdes.xor, 2), fmt(D.chi2.kopdes.framespread, 2), good("Membaik")],
  [B("S3 Deteksi"), "RS frame tertinggi", range(v => v.max("xor")), range(v => v.max(FSP)), good("Membaik")],
  [B("S3 Deteksi"), "RS rata-rata seluruh video", range(v => v.avg("xor")), range(v => v.avg(FSP)), bad("Setara sampai naik")],
  [B("S4 Kompresi"), "BER: CRF 0, lalu CRF 18-28", crf("xor"), crf("framespread"), "Sama-sama rusak"],
  [B("S5 Kunci salah"), "BER", `${fmt(D.wrong.xor)}%`, `${fmt(D.wrong.framespread)}%`, "Sama-sama rahasia"],
  [B("Waktu"), "Sisip / ambil", tX.map(v => fmt(v)).join(" / ") + " detik", tF.map(v => fmt(v)).join(" / ") + " detik", bad("2-3 kali lebih lama")],
], 0.6, 1.5, 12.1, [1.8, 3.1, 2.4, 2.5, 2.3], { fontSize: 15, rowH: 0.49 });
text(s, "PSNR, RS, dan waktu: audio 10 detik. Chi-square, kompresi, dan kunci salah: audio 5 detik. RS dari tiga video; PSNR dan waktu dari Kopdes.", 0.6, 6.25, 12.1, 0.4, { fontSize: 13, italic: true, color: C.accent5 });

// Angka dari HANDOFF_PERBANDINGAN_REPO.md: video kopdes, audio 5 detik, satu kali uji.
s = slide("Dibandingkan dengan program lain di GitHub", "Terakhir, kami bandingkan dengan program sejenis yang kodenya terbuka di GitHub. Uji ini memakai audio 5 detik, jadi angka FrameSpread di sini 11,7 persen, berbeda dari 17,9 persen di slide sebelumnya yang memakai 10 detik. Kode asal kami dari rafaeloliveira00, tetapi versi GitHub-nya error di NumPy versi baru. Angka kode awal di slide cadangan berasal dari salinan milik kelompok. Yang paling mirip dengan kami adalah stevejowett. Program itu sudah punya enkripsi dan posisi acak, tetapi framenya diisi penuh dari awal, jadi jejaknya sampai 90 persen. CryptoFrame membagi pesan ke separuh frame, tetapi video hasilnya terpotong jadi 126 frame. FrameSpread paling kecil di frame tertinggi. Kekurangannya, frame yang melewati batas paling banyak, dan rata-rata seluruh videonya setara stevejowett. Yang kami jalankan hanya fungsi penyisipannya, dengan enkripsi dari skrip kami sendiri.");
table(s, ["Program", "Cara mengisi frame", "Perlindungan isi", "RS frame tertinggi", "RS seluruh video", "Frame di atas batas"], [
  [B("rafaeloliveira00/Steganography (kode asal)"), "Berurutan, sampai penuh", "Urutan bit diacak", { text: "Versi GitHub error di NumPy baru. Angka di slide 20 dari salinan kelompok.", options: { colspan: 3, italic: true, color: C.accent5 } }],
  [B("stevejowett/Steganography"), "Posisi acak, diisi penuh dari awal", "AES-256-GCM", bad("90,1%"), "7,5%", "11 dari 251"],
  [B("x011/CryptoFrame"), "Dibagi ke separuh frame", "Enkripsi", "16,3%", "9,1%", "125 dari 251"],
  [hi("Kami: XOR + FrameSpread"), hi("Posisi acak, dibagi rata ke semua frame"), hi("XOR dengan SHA-256"), hi("11,7%"), hi("7,6%"), hi("234 dari 251")],
], 0.6, 1.45, 12.1, [3.2, 2.9, 1.9, 1.4, 1.3, 1.4], { fontSize: 15, rowH: 0.62 });
card(s, 0.6, 5.0, 5.9, 1.3, "pembeda");
headBody(s, "Yang membedakan", "Bit dibagi rata ke semua frame, jadi tidak ada frame yang jejaknya menonjol.", 0.85, 5.13, 5.4, 1.1, { headColor: C.accent1 });
card(s, 6.8, 5.0, 5.9, 1.3, "yang-sama");
headBody(s, "Yang tidak lebih baik", "Jejak seluruh video setara stevejowett, dan lebih banyak frame melewati batas.", 7.05, 5.13, 5.4, 1.1, { headColor: C.accent4 });
text(s, [B("Audio 5 detik, video Kopdes (slide 12 dan 13 memakai 10 detik). "), { text: "Batas = 5,9% (video asli). CryptoFrame terpotong jadi 126 frame." }], 0.6, 6.45, 12.1, 0.35, { fontSize: 13, italic: true, color: C.accent5 });

// === E. Penutup ===============================================================
begin("Penutup");
s = slide("Batasan yang perlu diketahui", "Pesannya masih bisa dideteksi, terutama kalau seluruh video diperiksa atau audionya panjang. Audio juga rusak kalau videonya dikompres, jadi harus dikirim sebagai file. Prosesnya lebih lama dari XOR saja. Kami sudah menguji tiga video, tetapi rekamannya baru satu dan kuncinya juga satu.");
[["Masih bisa dideteksi", "Jejak rata-rata seluruh video tidak turun, dan di danau naik. Kalau video terisi penuh, keunggulannya hilang."],
 ["Rusak oleh kompresi", "BER sekitar 50% setelah H.264 CRF 18-28. Video harus dikirim sebagai file, bukan diunggah ke media sosial."],
 ["Lebih lambat", `Sisip ${fmt(tX[0])} menjadi ${fmt(tF[0])} detik, ambil ${fmt(tX[1])} menjadi ${fmt(tF[1])} detik. Semua frame harus dibaca.`],
 ["Data uji masih sedikit", "Tiga video, satu rekaman, satu kunci. Besar jejaknya berbeda jauh antar video."]].forEach(([h, b], i) => {
  const x = 0.6 + (i % 2) * 6.2, y = 1.5 + Math.floor(i / 2) * 2.0;
  card(s, x, y, 5.9, 1.7, `batasan-${i}`);
  headBody(s, h, b, x + 0.3, y + 0.2, 5.3, 1.35, { headColor: C.accent4, size: 17 });
});
card(s, 0.6, 5.55, 12.1, 0.95, "pita-batasan", C.text2);
text(s, "Untuk kasus yang berisiko, metode ini belum layak dipakai.", 0.9, 5.55, 11.5, 0.95, { fontSize: 22, bold: true, color: C.background1, valign: "middle" });

s = slide("Kesimpulan", "Cara mengolah audio tidak mengubah kualitas video, tetapi mengubah kerahasiaannya. XOR paling baik di sini, tetapi mudah dideteksi. Setelah ditambah FrameSpread, isinya tetap rahasia dan jejak tertinggi per frame turun lima sampai tujuh kali di ketiga video. Rata-rata seluruh video tidak turun, jadi pesannya masih bisa dideteksi. Dari empat hipotesis, tiga diterima. H3 ditolak karena posisi acak ternyata juga ketahuan, dan dari situ muncul ide menyebar audio ke semua frame. Terima kasih.", "GELAP");
text(s, [{ text: "XOR merahasiakan isi. FrameSpread menyamarkan jejak di setiap frame.", options: { bold: true } }], 0.8, 1.6, 11.7, 0.55, { fontSize: 22, color: C.accent6 });
text(s, bullets(["Kualitas video tidak dipengaruhi cara mengolah audio", "Jejak tertinggi per frame turun 5-7 kali di tiga video", "Jejak rata-rata seluruh video tidak turun, jadi pesan masih bisa dideteksi"]), 0.8, 2.45, 6.2, 2.4, { fontSize: 18, color: C.background1, paraSpaceAfter: 10 });
s.addTable([...HYP.map(([k, h], i) => [B(k, C.background1), { text: h, options: { color: C.background1 } }, B(i === 2 ? "Ditolak" : "Diterima", i === 2 ? C.accent2 : C.accent6)])],
  { x: 7.4, y: 2.45, w: 5.1, colW: [0.6, 3.4, 1.1], fontSize: 14, rowH: 0.52, border: { type: "none" }, valign: "middle", margin: [0.03, 0.05, 0.03, 0.05], objectName: "status-hipotesis" });
text(s, [{ text: "Saran: ", options: { bold: true, color: C.accent6 } }, { text: "uji lebih banyak video dan audio, pakai kunci yang panjang dan acak, dan coba DCT supaya tahan kompresi." }], 0.8, 5.05, 11.7, 0.45, { fontSize: 18, color: C.background1 });
strip(s, 0.8, 5.95, 0.5, 0.85, 0.12, "sebar", true);
text(s, "Terima kasih", 8.6, 5.95, 3.9, 0.85, { fontSize: 30, bold: true, color: C.background1, fontFace: THEME.headFontFace, align: "right", valign: "middle" });

// === Cadangan =================================================================
begin("Cadangan");
s = slide("Hasil deteksi untuk setiap video", "Slide cadangan. Semua angka RS memakai audio 10 detik, chi-square memakai audio 5 detik. Sequential hanya ketahuan chi-square di Shibuya, sedangkan XOR ketahuan di ketiga video dan FrameSpread tidak ketahuan chi-square di ketiganya. Di danau, rata-rata seluruh video dengan FrameSpread hampir dua kali XOR saja.", "CADANGAN");
table(s, ["Ukuran", "Metode", ...VID.map(v => v.name)], [
  ...[["RS frame tertinggi", "max"], ["RS rata-rata seluruh video", "avg"]].flatMap(([l, k]) => [["Video asli", "cover"], ["XOR saja", "xor"], ["XOR + FrameSpread", FSP]].map(([n, m]) => [B(l), n, ...VID.map(v => `${fmt(v[k](m))}%`)])),
  ...[["XOR saja", "xor"], ["XOR + FrameSpread", FSP]].map(([n, m]) => [B("Frame di atas batas"), n, ...VID.map(v => String(v.over(m)))]),
  ...[["sequential", "sequential"], ["XOR saja", "xor"], ["XOR + FrameSpread", FSP]].map(([n, m]) => [B("Chi-square frame pertama"), n, ...VID.map(v => fmt(v.chi(m), 2))]),
], 0.6, 1.4, 12.1, [3.4, 2.9, 1.9, 1.95, 1.95], { rowH: 0.42 });
text(s, "Jumlah frame: Kopdes 251, danau dan Shibuya 250. Batas = jejak tertinggi di video asli masing-masing.", 0.6, 6.55, 12.1, 0.3, { fontSize: 13, italic: true, color: C.accent5 });

s = slide("Rincian kualitas per durasi audio", "Slide cadangan. Tabel atas adalah rata-rata empat metode awal, dihitung hanya di frame yang berisi audio. Tabel bawah dihitung untuk seluruh video, supaya XOR saja dan XOR dengan FrameSpread bisa dibandingkan.", "CADANGAN");
text(s, "Video Kopdes: rata-rata 4 metode awal, di frame yang berisi audio", 0.6, 1.35, 12.1, 0.35, { bold: true });
table(s, ["Durasi", "MSE", "RMSE", "PSNR", "SSIM", "R", "Q", "bpp"], D.extra.dist.map((r, i) => [B(`${D.durations[i]} detik`), fmt(r.mse, 3), fmt(r.rmse, 3), `${fmt(r.psnr, 2)} dB`, fmt(r.ssim, 4), fmt(r.r, 5), fmt(r.q, 5), fmt(r.bpp_used, 2)]), 0.6, 1.75, 12.1, [1.6, 1.4, 1.4, 1.7, 1.5, 1.6, 1.6, 1.3], { rowH: 0.42 });
text(s, "Video Kopdes: seluruh video (251 frame)", 0.6, 4.1, 12.1, 0.35, { bold: true });
table(s, ["Durasi", "PSNR, XOR saja", "PSNR, XOR + FrameSpread", "bpp"], D.durations.map((d, i) => [B(`${d} detik`), `${fmt(X[i].psnr_video, 2)} dB`, `${fmt(F[i].psnr_video, 2)} dB`, fmt(D.extra.dist[i].bpp_video, 3)]), 0.6, 4.5, 12.1, [2.5, 3.6, 3.6, 2.4], { rowH: 0.42 });

s = slide("Makin panjang audionya, makin terlihat jejaknya", "Slide cadangan. Pada XOR saja, frame pertama langsung penuh, jadi jejaknya tinggi sejak audio satu detik. Pada FrameSpread, jejaknya naik pelan mengikuti panjang audio. Video ini muat sekitar 123 detik audio dan itu sudah diuji, tetapi saat penuh jejaknya mudah dideteksi.", "CADANGAN");
const dl = D.durations.map(d => `${d} detik`);
s.addChart(pres.charts.LINE, [{ name: "XOR saja", labels: dl, values: X.map(r => r.rs_gap_max) }, { name: "XOR + FrameSpread", labels: dl, values: F.map(r => r.rs_gap_max) }, { name: "Batas video asli", labels: dl, values: V.map(r => r.rs_gap_max) }], {
  x: 0.6, y: 1.5, w: 7.7, h: 5.2, ...CHART, chartColors: [T.accent2, T.accent1, T.accent5], lineSize: 2.5, lineDataSymbolSize: 8, showLegend: true, legendPos: "b", title: "Frame dengan jejak RS tertinggi (video Kopdes)", objectName: "grafik-durasi" });
headBody(s, "XOR + FrameSpread", `${F.map((r, i) => `${D.durations[i]} detik: ${fmt(r.rs_gap_max)}%, ${r.frames_over_limit} frame di atas batas`).join("\n")}`, 8.7, 1.6, 4.0, 1.9, { headColor: C.accent1, size: 16 });
card(s, 8.6, 3.85, 4.1, 2.8, "kapasitas-maks");
text(s, `${Math.floor(capF.audio_seconds + 0.5)} detik`, 8.85, 4.0, 3.6, 0.75, { fontSize: 36, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
text(s, `audio muat di video 10 detik (${fmt(capF.capacity_bytes / 2 ** 20)} MB, 3 bpp). Audio kembali utuh, dan kelebihan 1 byte ditolak. Pada kondisi penuh, RS rata-rata ${fmt(capF.rs_gap_mean)}%: mudah dideteksi.`, 8.85, 4.8, 3.6, 1.75, { fontSize: 15 });

const o = D.old.find(r => r.program === "lama" && r.method === "basic"), n = D.old.find(r => r.program === "baru" && r.method === "sequential");
s = slide("Dibanding kode awal: lebih cepat, file lebih kecil", "Slide cadangan. Kode awal menyembunyikan satu byte ke tiga piksel dengan perulangan Python. Kode kami memakai NumPy dan menulis satu frame sekaligus. Yang dibandingkan adalah metode yang setara, yaitu basic dan sequential, jadi FrameSpread tidak termasuk. Hasilnya sekitar tiga kali lebih cepat, sebagian karena FFV1 menghasilkan file yang lebih kecil. Kode awal yang diuji adalah salinan milik kelompok.", "CADANGAN");
codePair(s, { head: "Kode awal", file: "image_module/bytes_manipulation.py · hide_byte()", code: SN.cmp_lama }, { head: "Kode sekarang", file: "src/stego.py · embed()", code: SN.cmp_baru }, [
  ["Waktu sisip / ambil", `${fmt(o.embed_time_s)} / ${fmt(o.extract_time_s)} detik (basic)`, `${fmt(n.embed_time_s)} / ${fmt(n.extract_time_s)} detik (sequential)`],
  ["Ukuran video stego", `${Math.round(o.stego_size_mb)} MB (tanpa kompresi)`, `${fmt(n.stego_size_mb)} MB (FFV1)`],
  ["PSNR seluruh video", `${fmt(o.psnr_all_frames, 2)} dB`, `${fmt(n.psnr_all_frames, 2)} dB`]], 2.95);

s = slide("Istilah penting", "Slide cadangan, dibuka kalau ada istilah yang ditanyakan.", "CADANGAN");
const terms = [["Cover / stego", "Video asli / video yang sudah berisi audio"], ["Payload", "Data yang disembunyikan, yaitu file audio"], ["LSB", "Bit paling akhir dari angka warna"], ["Seed (kunci)", "Angka rahasia untuk membuat urutan acak"], ["XOR", "Membalik bit audio memakai bit kunci"], ["Lossless", "Disimpan tanpa kehilangan data"], ["CRF", "Tingkat kompresi H.264; 0 = tanpa kehilangan"],
  ["PSNR", "Kemiripan gambar dalam dB; makin tinggi makin mirip"], ["SSIM, R, Q", "Kemiripan gambar; 1 = sama persis"], ["BER", "Persen bit salah; 0% utuh, 50% seperti menebak"], ["SHA-256", "Sidik digital untuk mengecek file sama persis"], ["Chi-square", "Uji deteksi LSB; mendekati 1 = ketahuan"], ["RS Analysis", "Uji deteksi LSB; makin besar makin jelas"], ["bpp", "Bit pesan per piksel; maksimal 3"]];
[terms.slice(0, 7), terms.slice(7)].forEach((g, i) => table(s, ["Istilah", "Artinya"], g.map(([k, v]) => [B(k), v]), 0.6 + i * 6.2, 1.5, 5.9, [1.5, 4.4], { fontSize: 15, rowH: 0.58 }));

s = slide("Cheat sheet", "Pegangan saat tanya jawab, tidak perlu dipresentasikan.", "CADANGAN");
table(s, ["Angka penting", "Nilai"], [
  [B("PSNR 4 metode"), "51,3-55,7 dB (di atas 40 dB tak terlihat)"], [B("Audio utuh"), "60 dari 60 percobaan (3 video)"], [B("RS frame tertinggi"), "turun 5-7 kali; Kopdes 90,0% jadi 17,9%"],
  [B("RS seluruh video"), "tidak turun; danau 3,9% jadi 7,0%"], [B("Chi-square"), "xor 1,00; FrameSpread 0,00"], [B("Histogram selisih"), `berubah ${fmt(Math.min(...Object.values(D.extra.pdh)), 0)}-${fmt(Math.max(...Object.values(D.extra.pdh)), 0)}% (Kopdes, 5 detik)`], [B("H.264"), "CRF 0 utuh; CRF 18-28 rusak"], [B("Kunci salah"), "XOR dan FrameSpread 50%"], [B("Kapasitas"), `${fmt(capF.capacity_bytes / 2 ** 20)} MB atau 123 detik`],
], 0.6, 1.45, 5.7, [2.0, 3.7], { rowH: 0.5 });
text(s, [
  ["Apa yang baru?", "Pembagian bit merata ke semua frame, belum tentu yang pertama. Enkripsi dan posisi acak sudah ada sebelumnya."],
  ["Kenapa XOR, bukan AES?", "XOR yang diuji sejak awal sebagai pra-pemrosesan. Deret kuncinya dari SHA-256."],
  ["Apakah tidak bisa dideteksi?", "Masih bisa, tetapi jejak per framenya jauh lebih kecil."],
  ["Kenapa PSNR tidak naik?", "Di seluruh video, jumlah bit yang diganti sama."],
  ["Kenapa cuma 10 detik?", "Bukan batas program. Audio 122-123 detik terbukti muat."],
  ["Kenapa rusak saat dikompres?", "H.264 membuang detail kecil, termasuk LSB."],
].flatMap(([q, a], i, all) => [{ text: q, options: { bold: true, color: C.accent1, breakLine: true } }, { text: a, options: { breakLine: i < all.length - 1, paraSpaceAfter: 8 } }]), 6.7, 1.45, 6.0, 5.2, { fontSize: 15 });

(async () => {
  const out = path.resolve(__dirname, "..", "framespread_v5.pptx");
  await pres.writeFile({ fileName: out });
  await require(process.argv[2]).applyTheme(out, THEME);
  console.log(out);
})();
