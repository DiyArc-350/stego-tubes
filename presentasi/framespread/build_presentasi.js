// Presentasi FrameSpread v2-AES (metode utama). Angka AES dari aes_data.json (export_aes.py), pembanding dari v6_data.json, metode awal dari ../build/data.json.
//   node build_presentasi.js <path apply_theme.js>
const pptxgen = require("pptxgenjs");
const path = require("path");
const fs = require("fs");
const D = require("../build/data.json");
const E = require("./v6_data.json");
const A = require("./aes_data.json");

const THEME = {
  name: "Frame Plum", headFontFace: "Century Schoolbook", bodyFontFace: "Calibri",
  colors: {
    dk1: "231C29", lt1: "FFFFFF", dk2: "35184A", lt2: "F3EEF7", accent1: "7A3BA8", accent2: "D9742B",
    accent3: "2F7D5B", accent4: "B83246", accent5: "766D80", accent6: "CDB8DD", hlink: "7A3BA8", folHlink: "35184A",
  },
};
const T = THEME.colors, GRID = "DDD5E3";
const fmt = (n, d = 1) => n.toFixed(d).replace(".", ",");

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.title = "Steganografi Audio pada Video AVI dengan Enkripsi AES-256-GCM, Penyebaran Bit Antar-Frame, dan LSB Matching (FrameSpread v2-AES)";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// Nomor halaman otomatis: teks "Halaman" di layout, angkanya field PowerPoint.
const num = (color) => ({ x: 12.2, y: 6.92, w: 0.5, h: 0.36, fontSize: 14, bold: true, color, align: "right", valign: "middle", margin: 0 });
const page = (color) => ({ text: { text: "Halaman", options: { x: 11.0, y: 6.92, w: 1.3, h: 0.36, fontSize: 14, color, align: "right", valign: "middle", margin: 0 } } });
const TITLE = { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.45, w: 12.1, h: 0.8, fontSize: 30, bold: true, color: C.text2, align: "left", valign: "top", margin: 0 }, text: "" } };
// Penanda bagian di atas judul, diisi dari nama section.
const TAG = (x, y, color) => ({ placeholder: { options: { name: "bagian", type: "body", x, y, w: 11.6, h: 0.28, fontSize: 14, bold: true, color, align: "left", valign: "top", margin: 0 }, text: "" } });
const foot = (t) => ({ text: { text: t, options: { x: 0.6, y: 6.98, w: 9, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } });
pres.defineSlideMaster({ title: "UTAMA", background: { color: C.background1 }, objects: [TITLE, TAG(0.6, 0.2, C.accent1), page(C.accent5), foot("FrameSpread v2-AES  ·  Keamanan Informasi")], slideNumber: num(C.accent1) });
pres.defineSlideMaster({ title: "CADANGAN", background: { color: C.background1 }, objects: [TITLE, TAG(0.6, 0.2, C.accent1), page(C.accent5), foot("Cadangan untuk tanya jawab")], slideNumber: num(C.accent1) });
pres.defineSlideMaster({
  title: "GELAP", background: { color: C.text2 }, objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 0.6, w: 11.7, h: 0.8, fontSize: 32, bold: true, color: C.background1, align: "left", valign: "top", margin: 0 }, text: "" } }, TAG(0.8, 0.3, C.accent6), page(C.accent6)], slideNumber: num(C.background1),
});
pres.defineSlideMaster({
  title: "SAMPUL", background: { color: C.text2 }, objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 0.9, w: 11.9, h: 2.3, fontSize: 31, bold: true, color: C.background1, align: "left", valign: "top", margin: 0 }, text: "" } },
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
// --- data v2 ----------------------------------------------------------------
const KEYS = ["kopdes", "danau", "shibuya"], NAMES = ["Kopdes", "Danau", "Shibuya"];
const max = (v, m) => Math.max(...E.rs[v][m]), mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
const exp = (v) => A.exp[v];
const three = (f, d = 1) => KEYS.map(v => fmt(f(v), d)).join(" / ");
const repo = (m) => (v) => E.repo.find(r => r.method === m && r.video === v);
const sisip = mean(A.waktu.map(r => r.sisip));
KEYS.forEach(v => { E.rs[v].aes = A.rs[v]; if (Math.abs(max(v, "aes") - exp(v).rs_max) > 0.01) throw new Error(`RS ${v} tidak cocok`); });
const img = (s, f, x, y, w, h, alt) => s.addImage({ path: path.join(__dirname, "v6", f), x, y, w, h, altText: alt, objectName: f });
const big = (s, t, x, y, w, color, size = 44, h = 0.85) => text(s, t, x, y, w, h, { fontSize: size, bold: true, color, fontFace: THEME.headFontFace, valign: "middle" });
const note = (s, t, y = 6.5) => text(s, t, 0.6, y, 12.1, 0.3, { fontSize: 13, italic: true, color: C.accent5 });
const arrow = (s, x, y, color = C.accent5) => s.addShape(pres.shapes.RIGHT_ARROW, { x, y, w: 0.28, h: 0.26, fill: { color }, line: { type: "none" }, objectName: "panah" });

// === Pembuka ==================================================================
begin("Pembuka");
let s = pres.addSlide({ masterName: "SAMPUL", sectionTitle: section });
s.addText("Steganografi Audio pada Video AVI dengan Enkripsi AES-256-GCM, Penyebaran Bit Antar-Frame, dan LSB Matching (FrameSpread v2-AES)", { placeholder: "title" });
s.addText("Mata kuliah Keamanan Informasi", { placeholder: "body" });
s.addText("Rajwaa Reindra Daulay · 201012610004     Dhiya Isnavisa · 201012610030", { placeholder: "anggota" });
img(s, "sampul.png", 0, 5.0, 13.333, 13.333 * 270 / 1920, "Empat cuplikan video Shibuya dan danau");
text(s, "Dikembangkan dari rafaeloliveira00/Steganography (GitHub)", 0.8, 4.3, 11.6, 0.35, { fontSize: 14, color: C.accent6 });
s.addNotes("Perkenalkan diri. Lalu: kami menyembunyikan file audio di dalam video dan mengambilnya kembali sama persis. Metode kami bernama FrameSpread v2-AES, dan seluruh presentasi ini membahas metode itu.");

s = slide("Video ini menyimpan musik 10 detik", "Tanyakan dulu ke audiens: ada yang aneh dengan gambar ini? Frame ini diambil dari video yang sudah berisi musik 10 detik. Ada dua hal yang kami jaga. Steganografi membuat orang tidak tahu ada pesan. Enkripsi membuat isinya tidak langsung terbaca kalau pesannya ditemukan. Contoh pemakaiannya: narasumber mengirim rekaman ke jurnalis tanpa menarik perhatian. Ini contoh saja, bukan sistem siap pakai.");
img(s, "demo_aes.png", 0.6, 1.45, 2.8, 2.8 * 16 / 9, "Frame video Kopdes yang sudah berisi audio");
[["Steganografi", "Menyembunyikan bahwa ada pesan", "Orang hanya melihat video biasa.", C.accent1], ["Enkripsi", "Mengacak isi pesan", "Kalau pesannya ditemukan, isinya tidak langsung terbaca.", C.accent2]].forEach(([h, a, b, col], i) => {
  const y = 1.45 + i * 1.85;
  card(s, 3.9, y, 8.8, 1.65, `konsep-${i}`);
  text(s, h, 4.2, y, 2.7, 1.65, { fontSize: 26, bold: true, color: col, valign: "middle" });
  text(s, [{ text: a, options: { bold: true, fontSize: 20, breakLine: true } }, { text: b, options: { fontSize: 18 } }], 7.0, y, 5.5, 1.65, { valign: "middle", paraSpaceAfter: 4 });
});
card(s, 3.9, 5.15, 8.8, 1.28, "contoh", C.accent1);
text(s, [{ text: "Contoh pemakaian: ", options: { bold: true } }, { text: "narasumber mengirim rekaman ke jurnalis tanpa menarik perhatian." }], 4.2, 5.15, 8.2, 1.28, { fontSize: 20, color: C.background1, valign: "middle" });

// === Masalah ==================================================================
begin("Masalah");
s = slide("Audio disimpan di bit terakhir warna", "Setiap warna di video adalah angka 0 sampai 255. Audio disimpan di bit terakhir angka itu. Teknik ini bernama LSB. Di contoh ini 154 menjadi 155. Bedanya hanya satu, jadi mata hampir tidak bisa melihatnya. Satu frame 360 kali 640 dengan tiga warna punya 691.200 bit, sekitar 84 KiB.");
[["Warna asli", "154", "10011010", 0.6, C.accent5], ["Berisi 1 bit audio", "155", "10011011", 7.0, C.accent1]].forEach(([l, v, bits, x, col], i) => {
  card(s, x, 1.45, 5.7, 3.5, `warna-${i}`);
  text(s, l, x, 1.65, 5.7, 0.4, { fontSize: 20, bold: true, align: "center" });
  text(s, v, x, 2.1, 5.7, 1.5, { fontSize: 80, bold: true, color: col, fontFace: THEME.headFontFace, align: "center", valign: "middle" });
  [...bits].forEach((b, k) => {
    const last = k === 7, bx = x + 0.4 + k * 0.62;
    s.addShape(pres.shapes.RECTANGLE, { x: bx, y: 3.95, w: 0.54, h: 0.6, fill: { color: last ? C.accent1 : C.background1 }, line: { type: "none" }, objectName: `bit-${i}-${k}` });
    text(s, b, bx, 3.95, 0.54, 0.6, { fontSize: 20, bold: true, align: "center", valign: "middle", color: last ? C.background1 : C.text1 });
  });
});
s.addShape(pres.shapes.RIGHT_ARROW, { x: 6.4, y: 2.95, w: 0.5, h: 0.42, fill: { color: C.accent5 }, line: { type: "none" }, objectName: "panah" });
card(s, 0.6, 5.25, 12.1, 1.15, "inti", C.accent1);
text(s, [{ text: "Beda 1 dari 255. ", options: { bold: true } }, { text: "Mata hampir tidak bisa melihatnya. Teknik ini bernama LSB." }], 0.95, 5.25, 11.4, 1.15, { fontSize: 24, color: C.background1, valign: "middle" });

s = slide("Mata tidak melihat, tetapi komputer bisa", "Ini masalah yang ingin kami selesaikan. LSB biasa selalu menukar angka dengan pasangan yang sama, misalnya 154 dengan 155, tidak pernah ke 153. Kebiasaan ini meninggalkan pola. RS Analysis, dari Fridrich dan rekan tahun 2001, mencari pola itu dan memberi nilai dalam persen. Video asli juga punya nilai kecil karena gambar alami tidak pernah benar-benar rapi. Jadi patokannya video asli, bukan nol. LSB biasa di sini adalah metode xor kami: audio dienkripsi, lalu mengisi frame dari depan sampai penuh.");
text(s, [B("LSB biasa "), { text: "selalu menukar angka dengan pasangan yang sama:" }], 0.6, 1.45, 12.1, 0.4, { fontSize: 20 });
[["152", "153"], ["154", "155"], ["156", "157"]].forEach((p, i) => {
  const x = 0.6 + i * 4.1;
  card(s, x, 2.0, 3.9, 1.2, `pasangan-${i}`);
  p.forEach((v, k) => {
    s.addShape(pres.shapes.RECTANGLE, { x: x + 0.3 + k * 2.1, y: 2.27, w: 1.2, h: 0.66, fill: { color: C.accent2 }, line: { type: "none" }, objectName: `nilai-${v}` });
    text(s, v, x + 0.3 + k * 2.1, 2.27, 1.2, 0.66, { fontSize: 22, bold: true, align: "center", valign: "middle", color: C.background1 });
  });
  s.addShape(pres.shapes.LEFT_RIGHT_ARROW, { x: x + 1.65, y: 2.45, w: 0.6, h: 0.3, fill: { color: C.accent5 }, line: { type: "none" }, objectName: "tukar" });
});
text(s, [B("RS Analysis "), { text: "mencari pola itu. Makin tinggi nilainya, makin mudah pesan ketahuan:" }], 0.6, 3.5, 12.1, 0.4, { fontSize: 20 });
[["Video asli", max("kopdes", "asli"), "patokan", C.accent3], ["LSB biasa", max("kopdes", "xor"), "sangat mencolok", C.accent4]].forEach(([h, n, b, col], i) => {
  const x = 0.6 + i * 6.15;
  card(s, x, 4.1, 5.95, 2.2, `rs-${i}`, col);
  text(s, [{ text: h, options: { bold: true, fontSize: 24, breakLine: true } }, { text: b, options: { fontSize: 18 } }], x + 0.35, 4.1, 2.5, 2.2, { color: C.background1, valign: "middle" });
  big(s, `${fmt(n)}%`, x + 2.85, 4.1, 2.95, C.background1, 50, 2.2);
});
note(s, "Nilai RS di frame terburuk, video Kopdes, audio 10 detik.");

// === Metode ===================================================================
begin("Metode");
s = slide("v2-AES bekerja dalam empat langkah", "Ini metode kami. Pertama, audio dikompres dengan zlib. Audio uji mengecil 28 persen tanpa kehilangan data, jadi piksel yang berubah lebih sedikit. Kedua, isinya dienkripsi dengan AES-256-GCM. Password dan salt acak diubah menjadi kunci oleh scrypt, jadi kuncinya baru untuk setiap pesan. GCM juga menolak data yang diubah. Ketiga, bitnya dibagi rata ke semua frame, di posisi acak, sehingga tidak menumpuk di satu tempat. Keempat, LSB matching: angka warna naik atau turun satu secara acak, tidak selalu ke pasangannya. Langkah keempat inilah yang menghilangkan pola yang dicari RS. Tiap teknik sudah dikenal; yang kami uji adalah gabungannya.", "GELAP");
const pz = E.payload[1] / E.payload[0];
[["Kompres", "zlib", `Audio uji ${fmt(100 - pz * 100, 0)}% lebih kecil, jadi lebih sedikit piksel berubah.`], ["Enkripsi", "AES-256-GCM", "Isi tidak terbaca tanpa password. Data yang diubah ditolak."], ["Sebar rata", "ke semua frame", "Tidak ada frame yang penuh dan mencolok."], ["LSB matching", "naik atau turun 1, acak", "Pola pasangan yang dicari RS hilang."]].forEach(([h, sub, b], i) => {
  const x = 0.8 + i * 2.98, w = 2.78;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.6, w, h: 4.8, rectRadius: 0.1, fill: { color: C.background1, transparency: 92 }, line: { type: "none" }, objectName: `langkah-${i + 1}` });
  s.addShape(pres.shapes.OVAL, { x: x + 0.22, y: 1.82, w: 0.62, h: 0.62, fill: { color: C.accent2 }, line: { type: "none" }, objectName: `nomor-${i + 1}` });
  text(s, String(i + 1), x + 0.22, 1.82, 0.62, 0.62, { fontSize: 20, bold: true, color: C.background1, align: "center", valign: "middle" });
  text(s, [{ text: h, options: { bold: true, fontSize: 21, breakLine: true } }, { text: sub, options: { fontSize: 15, color: C.accent6 } }], x + 0.22, 2.6, w - 0.4, 0.8, { color: C.background1 });
  text(s, b, x + 0.22, 5.0, w - 0.4, 1.25, { fontSize: 17, color: C.background1 });
});
const box = (x, y, w, h, color, name) => s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color }, line: { type: "none" }, objectName: name });
box(1.02, 3.75, 2.34, 0.34, C.accent6, "ukuran-asli"); box(1.02, 4.25, 2.34 * pz, 0.34, C.accent2, "ukuran-zlib");
[["password + salt", 3.6, C.accent6, C.text2], ["kunci AES 256-bit", 4.4, C.accent2, C.background1]].forEach(([l, y, col, tc], k) => { box(4.0, y, 2.34, 0.44, col, `kunci-${k}`); text(s, l, 4.0, y, 2.34, 0.44, { fontSize: 15, bold: true, align: "center", valign: "middle", color: tc }); });
s.addShape(pres.shapes.DOWN_ARROW, { x: 5.05, y: 4.1, w: 0.24, h: 0.24, fill: { color: C.background1 }, line: { type: "none" }, objectName: "scrypt" });
for (let f = 0; f < 8; f++) { const x = 6.98 + (f % 4) * 0.6, y = 3.65 + Math.floor(f / 4) * 0.6; box(x, y, 0.5, 0.48, C.accent6, `frame-${f}`); [[0.08 + (f % 3) * 0.1, 0.07], [0.3 - (f % 2) * 0.12, 0.28]].forEach(([dx, dy], k) => box(x + dx, y + dy, 0.11, 0.11, C.accent1, `titik-${f}-${k}`)); }
["153", "154", "155"].forEach((v, k) => { const x = 9.93 + k * 0.86; box(x, 3.9, 0.62, 0.5, k === 1 ? C.accent6 : C.accent2, `match-${v}`); text(s, v, x, 3.9, 0.62, 0.5, { fontSize: 15, bold: true, align: "center", valign: "middle", color: k === 1 ? C.text2 : C.background1 }); });
[[10.57, pres.shapes.LEFT_ARROW], [11.43, pres.shapes.RIGHT_ARROW]].forEach(([x, sh], k) => s.addShape(sh, { x, y: 4.05, w: 0.2, h: 0.2, fill: { color: C.background1 }, line: { type: "none" }, objectName: `arah-${k}` }));

s = slide("Alur lengkap: sisipkan, lalu ambil kembali", "Baris atas untuk menyisipkan, baris bawah untuk mengambil. Yang berwarna oranye adalah bagian yang baru dibanding FrameSpread versi 1. Saat mengambil, langkahnya dibalik dengan password dan file kunci yang sama. Kalau passwordnya salah atau datanya berubah, pemeriksaan AES-GCM gagal, jadi program berhenti dan tidak menulis file. Hasilnya disimpan sebagai AVI dengan kompresi tanpa kehilangan data, supaya bit terakhir tidak rusak.");
[["Menyisipkan", 1.5, [["Audio WAV", "file utuh", 0], ["zlib", "lebih kecil", 2], ["AES-256-GCM", "isi terkunci", 2], ["Sebar rata", "semua frame", 1], ["LSB matching", "naik/turun 1", 2], ["Video AVI", "berisi audio", 0]]],
 ["Mengambil kembali", 4.1, [["Video AVI", "berisi audio", 0], ["Posisi bit", "dari password", 1], ["Bit terakhir", "dibaca", 1], ["AES-256-GCM", "dicek, dibuka", 2], ["Buka zlib", "ukuran semula", 2], ["Audio WAV", "sama persis", 0]]]].forEach(([l, y, st]) => {
  text(s, l, 0.6, y, 6, 0.4, { fontSize: 20, bold: true, color: C.text2 });
  st.forEach(([h, b, k], i) => {
    const x = 0.6 + i * 2.06, col = [C.background2, C.accent1, C.accent2][k];
    card(s, x, y + 0.5, 1.7, 1.45, `${l}-${i}`, col);
    text(s, [{ text: h, options: { bold: true, fontSize: 17, breakLine: true } }, { text: b, options: { fontSize: 14 } }], x + 0.05, y + 0.5, 1.6, 1.45, { align: "center", valign: "middle", color: k ? C.background1 : C.text1 });
    if (i < 5) arrow(s, x + 1.74, y + 1.1);
  });
});
text(s, [B("Oranye", C.accent2), { text: " = baru dibanding versi 1.   " }, B("Password salah", C.accent4), { text: " = program berhenti, tidak ada file yang ditulis." }], 0.6, 6.4, 12.1, 0.4, { fontSize: 16 });

s = slide("Satu frame memuat 0,49 detik audio", "Kapasitas dihitung per frame. Satu frame berisi 640 kali 360 piksel, tiap piksel punya tiga warna, dan tiap warna menyimpan satu bit. Totalnya 691.200 bit. Program menyisihkan 32 bit per frame untuk header, jadi sisanya 86.396 byte, setara 0,49 detik audio WAV. Video uji 10 detik punya 250 sampai 251 frame, jadi muat sekitar 122 detik audio. Ini angka aman untuk audio apa pun yang tidak bisa dikecilkan. Kalau audionya mudah dikompres zlib, muatnya lebih banyak: musik uji kami sampai 209 detik. Semuanya kami uji sampai penuh di tiga video: data kembali sama persis, dan data yang melebihi batas ditolak. Audio 10 detik di uji kami hanya memakai sekitar 6 persen dari tiap frame.");
const cap = (isi) => A.kapasitas.filter(r => r.isi === isi), F = cap("acak")[0].byte_per_frame, WAV = 176400; // byte per detik
const id = (n) => n.toString().replace(/\B(?=(\d{3})+$)/g, "."), pakai = 100 * A.exp.kopdes.payload / A.kapasitas.find(r => r.video === "kopdes").kapasitas_byte;
const lo = (isi) => Math.floor(Math.min(...cap(isi).map(r => r.detik)));
if (fmt(F / WAV, 2) !== "0,49" || F !== 86396) throw new Error("kapasitas per frame berubah");
[["640 × 360", "piksel"], ["3", "warna (R, G, B)"], ["1 bit", "per warna"], [id(640 * 360 * 3), "bit per frame"]].forEach(([n, l], i) => {
  const x = 0.6 + i * 3.1, last = i === 3;
  card(s, x, 1.45, 2.8, 1.3, `hitung-${i}`, last ? C.accent1 : C.background2);
  text(s, [{ text: n, options: { bold: true, fontSize: 26, breakLine: true } }, { text: l, options: { fontSize: 16 } }], x, 1.45, 2.8, 1.3, { align: "center", valign: "middle", color: last ? C.background1 : C.text2 });
  if (i < 3) text(s, i === 2 ? "=" : "×", x + 2.8, 1.45, 0.3, 1.3, { fontSize: 24, bold: true, align: "center", valign: "middle", color: C.accent5 });
});
[["Tiap frame", `${id(F)} byte`, `sekitar ${fmt(F / WAV, 2)} detik audio`, C.accent2], ["Seluruh video (250-251 frame)", `${fmt(Math.min(...cap("acak").map(r => r.kapasitas_byte)) / 1e6)} MB`, `sekitar ${lo("acak")} detik audio`, C.accent3]].forEach(([h, n, b, col], i) => {
  const x = 0.6 + i * 6.2;
  card(s, x, 3.0, 5.9, 2.0, `kapasitas-${i}`, col);
  text(s, h, x + 0.3, 3.12, 5.3, 0.4, { fontSize: 18, bold: true, color: C.background1 });
  big(s, n, x + 0.3, 3.5, 5.3, C.background1, 38, 0.8);
  text(s, b, x + 0.3, 4.35, 5.3, 0.45, { fontSize: 20, color: C.background1 });
});
text(s, [B("Audio uji 10 detik "), { text: `memakai sekitar ${fmt(pakai, 0)}% dari tiap frame:` }], 0.6, 5.25, 12.1, 0.38, { fontSize: 18 });
s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: 5.72, w: 12.1, h: 0.42, fill: { color: C.accent6 }, line: { type: "none" }, objectName: "frame-penuh" });
s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: 5.72, w: 12.1 * pakai / 100, h: 0.42, fill: { color: C.accent1 }, line: { type: "none" }, objectName: "frame-terpakai" });
note(s, `Video 360p, WAV stereo 44,1 kHz 16-bit, sudah dikurangi header 32 bit per frame. Dengan zlib bisa lebih: musik uji muat ${lo("musik")} detik.`, 6.4);

// === Hasil ====================================================================
begin("Hasil");
s = slide("Tiga pertanyaan diuji di tiga video", "Kami menguji FrameSpread v2-AES dengan tiga pertanyaan, masing-masing dengan satu alat ukur. Videonya sengaja berbeda: Kopdes punya teks, danau tenang, Shibuya ramai. Tiap klip 10 detik. Audionya satu rekaman musik dan dua rekaman suara. Pembandingnya LSB biasa dan video asli.");
[["Apakah gambarnya tetap mirip?", "PSNR", "makin tinggi, makin mirip", C.accent2], ["Apakah audionya kembali utuh?", "SHA-256", "harus sama persis", C.accent3], ["Apakah jejaknya sulit dideteksi?", "RS Analysis", "makin dekat ke video asli, makin baik", C.accent1]].forEach(([q, a, b, col], i) => {
  const x = 0.6 + i * 4.1;
  card(s, x, 1.45, 3.9, 2.1, `pertanyaan-${i + 1}`, col);
  text(s, `${i + 1}. ${q}`, x + 0.25, 1.55, 3.4, 0.95, { fontSize: 20, bold: true, color: C.background1, valign: "middle" });
  text(s, [{ text: `Diukur dengan ${a}`, options: { bold: true, breakLine: true } }, { text: b }], x + 0.25, 2.6, 3.4, 0.8, { fontSize: 16, color: C.background1 });
});
KEYS.forEach((v, i) => {
  const x = 0.6 + i * 4.1;
  img(s, `${v}.png`, x, 3.85, 3.9, 3.9 * 9 / 16, `Cuplikan video ${NAMES[i]}`);
  text(s, `Video ${NAMES[i]}`, x, 6.1, 3.9, 0.32, { fontSize: 16, bold: true, color: C.text2 });
});
note(s, "Tiap klip 10 detik, 360p. Audio: 1 rekaman musik dan 2 rekaman suara.", 6.5);

const psnr = mean(KEYS.map(v => exp(v).psnr));
s = slide("Gambar tampak sama, audio kembali utuh", "Ini menjawab pertanyaan pertama dan kedua. Kiri video asli, tengah video yang sudah berisi musik 10 detik. Gambar ketiga menunjukkan letak piksel yang berubah: 8,5 persen di frame ini, tersebar acak. PSNR rata-rata tiga video 63,5 desibel; di atas 40 biasanya beda sudah tidak terlihat. Tiga rekaman audio disisipkan ke tiga video, dan semuanya kembali sama persis.");
[["demo_asli.png", "Video asli"], ["demo_aes.png", "Berisi musik"], ["peta_aes.png", `${fmt(A.changed)}% piksel berubah`]].forEach(([f, l], i) => {
  const x = 0.6 + i * 2.65;
  img(s, f, x, 1.45, 2.5, 2.5 * 16 / 9, l);
  text(s, l, x, 5.98, 2.5, 0.35, { fontSize: 16, bold: true, align: "center", color: C.text2 });
});
[[`${fmt(psnr)} dB`, "Gambar sangat mirip", "PSNR rata-rata tiga video. Di atas 40 dB, beda umumnya tidak terlihat.", C.accent2], ["100%", "Audio sama persis", "SHA-256 cocok untuk 3 audio di 3 video.", C.accent3]].forEach(([n, h, b, col], i) => {
  const y = 1.45 + i * 2.32;
  card(s, 8.7, y, 4.0, 2.12, `hasil-${i}`, col);
  big(s, n, 8.95, y + 0.12, 3.5, C.background1, 38, 0.75);
  text(s, [{ text: h, options: { bold: true, fontSize: 18, breakLine: true } }, { text: b, options: { fontSize: 15 } }], 8.95, y + 0.9, 3.5, 1.15, { color: C.background1 });
});
note(s, "Frame ke-6 video Kopdes. Titik terang di gambar ketiga = piksel yang berubah, paling besar 1 dari 255.");

s = slide("Jejak v2-AES hampir sama dengan video asli", "Ini menjawab pertanyaan ketiga. Garis oranye adalah LSB biasa: 21 frame pertama melonjak sampai 90 persen karena audionya menumpuk di sana. Garis hijau adalah FrameSpread v2-AES. Garis video asli hampir tidak kelihatan karena tertutup garis hijau, dan memang itu yang kami inginkan. Tabel di kanan menunjukkan pola yang sama di ketiga video. Di Shibuya masih ada 4 dari 250 frame yang sedikit di atas batas video asli.");
const labels = E.rs.kopdes.asli.map((_, i) => (i % 50 ? "" : String(i + 1))); // kosong: sebagian aplikasi mengabaikan jarak label
s.addChart(pres.charts.LINE, [["LSB biasa", "xor"], ["Video asli", "asli"], ["FrameSpread v2-AES", "aes"]].map(([name, m]) => ({ name, labels, values: E.rs.kopdes[m] })), {
  x: 0.6, y: 1.45, w: 7.4, h: 4.95, ...CHART, chartColors: [T.accent2, T.accent5, T.accent3], lineSize: 2.5, lineDataSymbol: "none", showLegend: true, legendPos: "b", catAxisLabelFrequency: 50, catAxisTickMarkSkip: 50,
  showCatAxisTitle: true, catAxisTitle: "Frame ke-", catAxisTitleFontFace: "+mn-lt", catAxisTitleFontSize: 12, catAxisTitleColor: T.dk1, title: "Nilai RS setiap frame, video Kopdes", objectName: "grafik-per-frame" });
text(s, "RS di frame terburuk", 8.3, 1.45, 4.4, 0.35, { bold: true, fontSize: 18, color: C.text2 });
const row3 = (l, m, wrap = (t) => t) => [B(l), ...KEYS.map(v => wrap(`${fmt(max(v, m))}%`))];
table(s, ["", ...NAMES], [row3("LSB biasa", "xor", bad), row3("v2-AES", "aes", good), row3("Video asli", "asli")], 8.3, 1.9, 4.4, [1.4, 1.0, 1.0, 1.0], { rowH: 0.56, fontSize: 16 });
card(s, 8.3, 4.5, 4.4, 1.9, "inti", C.accent3);
text(s, [{ text: `${fmt(max("kopdes", "xor"))}% menjadi ${fmt(max("kopdes", "aes"))}%`, options: { bold: true, fontSize: 25, breakLine: true } }, { text: `di Kopdes. Video aslinya ${fmt(max("kopdes", "asli"))}%.`, options: { fontSize: 18 } }], 8.55, 4.5, 3.95, 1.9, { color: C.background1, valign: "middle", paraSpaceAfter: 4 });
note(s, `Audio 10 detik. Garis video asli tertutup garis v2-AES. Frame v2-AES di atas batas video asli: ${KEYS.map((v, i) => `${NAMES[i]} ${exp(v).over}`).join(", ")}.`, 6.5);

// === Penutup ==================================================================
begin("Penutup");
const auc = (k) => mean(KEYS.map(v => exp(v)[`auc_${k}`]));
s = slide("Sulit dideteksi, tetapi bukan mustahil", "RS memang mencari pola yang sudah kami hilangkan, jadi kami uji juga tiga detektor lain. Angka 0,5 artinya detektor hanya menebak, dan 1 artinya selalu benar. Detektor area polos masih mencapai 0,73, jadi pesan masih mungkin ketahuan. Detektor machine learning belum kami uji. Tiga batasan lain ada di kanan. AES melindungi isi pesan, bukan jejaknya, dan kekuatannya bergantung pada password: scrypt hanya memperlambat tebakan. Password yang hilang tidak bisa dipulihkan. Audio juga tidak bisa diambil kalau video dikompres ulang dengan H.264; sudah kami uji di ketiga video. Ini terjadi misalnya saat diunggah ke media sosial. Dan ujinya baru di tiga video.");
const DET = [["RS", "rs"], ["HCF", "hcf"], ["Antar frame", "temporal"], ["Area polos", "flat"]];
s.addChart(pres.charts.BAR, [{ name: "FrameSpread v2-AES", labels: DET.map(d => d[0]), values: DET.map(d => Number(auc(d[1]).toFixed(3))) }], {
  x: 0.6, y: 1.45, w: 6.6, h: 4.95, barDir: "col", ...CHART, title: "Kemampuan detektor (0,5 = menebak, 1 = selalu benar)", valAxisMinVal: 0.5, valAxisMaxVal: 1, valAxisMajorUnit: 0.1, valAxisLabelFormatCode: "0.0", valAxisTitle: "AUC", chartColors: [T.accent1], showLegend: false, showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.00", objectName: "grafik-detektor" });
[["Masih bisa ketahuan", `Detektor area polos mencapai ${fmt(auc("flat"), 2)}. Machine learning belum diuji.`], ["Bergantung pada password", "Password lemah bisa ditebak. Kalau hilang, audio tidak bisa dibuka."], ["Rusak kalau dikompres ulang", "Setelah H.264, audio tidak bisa diambil lagi."], ["Datanya masih sedikit", "Baru tiga video dan tiga rekaman audio."]].forEach(([h, b], i) => {
  const y = 1.45 + i * 1.26;
  card(s, 7.6, y, 5.1, 1.14, `batasan-${i + 1}`);
  headBody(s, h, b, 7.85, y + 0.1, 4.65, 0.98, { headColor: C.accent4, size: 15 });
});
note(s, "FrameSpread v2-AES, audio 10 detik, rata-rata tiga video. HCF: Ker, 2005. Area polos dan antar frame: ukuran buatan kami.");

s = slide("Kesimpulan", "Jawab tiga pertanyaan tadi satu per satu. Gambarnya tetap mirip. Audionya kembali sama persis. Jejaknya jauh berkurang dan mendekati video asli menurut RS, tetapi detektor lain masih menangkap sebagian. Langkah berikutnya: lebih banyak video, detektor machine learning, dan tahan kompresi ulang. Lalu buka tanya jawab. Slide setelah ini adalah cadangan.", "GELAP");
[["Gambarnya tetap mirip?", "Ya", `PSNR ${fmt(psnr)} dB, rata-rata tiga video.`, C.accent3], ["Audionya kembali utuh?", "Ya", "SHA-256 sama persis di semua uji.", C.accent3], ["Jejaknya sulit dideteksi?", "Sebagian", `RS ${fmt(max("kopdes", "aes"))}% di Kopdes, setara video asli. Detektor lain masih menangkap sebagian.`, C.accent2]].forEach(([q, a, b, col], i) => {
  const y = 1.6 + i * 1.45;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.8, y, w: 11.7, h: 1.25, rectRadius: 0.1, fill: { color: C.background1, transparency: 92 }, line: { type: "none" }, objectName: `jawaban-${i + 1}` });
  card(s, 1.05, y + 0.25, 1.85, 0.75, `label-${i + 1}`, col);
  text(s, a, 1.05, y + 0.25, 1.85, 0.75, { fontSize: 20, bold: true, color: C.background1, align: "center", valign: "middle" });
  text(s, [{ text: q, options: { bold: true, fontSize: 21, breakLine: true } }, { text: b, options: { fontSize: 17, color: C.accent6 } }], 3.2, y, 9.1, 1.25, { color: C.background1, valign: "middle", paraSpaceAfter: 2 });
});
text(s, [{ text: "Selanjutnya: ", options: { bold: true, color: C.accent2 } }, { text: "lebih banyak video, detektor machine learning, dan tahan kompresi ulang." }], 0.8, 6.1, 11.7, 0.45, { fontSize: 18, color: C.background1 });

// === Cadangan =================================================================
begin("Cadangan");
s = slide("Dari metode awal sampai v2-AES", "Slide cadangan, dibuka kalau ditanya metode sebelumnya atau hipotesis awal. Hipotesis ini ditulis sebelum eksperimen dan hanya tentang empat metode awal, bukan v2. H3 menduga randompos paling sulit dideteksi. Ternyata RS-nya 88,1 persen, lebih tinggi daripada sequential yang tidak diacak, dan polanya sama di ketiga video. Penyebabnya, audio tetap memenuhi 21 frame pertama, jadi mengacak posisi tidak mengurangi piksel yang berubah. FrameSpread versi 1 menyebarkan bit ke semua frame, tetapi rata-rata jejak seluruh video belum turun: 10,7 menjadi 10,9 persen. Versi 2 menurunkannya ke 4,0 persen. Versi 2 awalnya memakai XOR. Di v2-AES, XOR diganti AES-256-GCM, dan jejaknya hampir sama karena cara menyisipkannya tidak berubah.", "CADANGAN");
const old = (m) => `${fmt(D.rs_max10[m])}%`;
table(s, ["Metode", "Yang dilakukan", "RS frame terburuk"], [
  [B("sequential"), "Bit audio ditulis berurutan", old("sequential")], [B("bitshuffle"), "Urutan bit di tiap byte diacak", old("bitshuffle")], [B("randompos"), "Posisi bit diacak di dalam frame", old("randompos")], [B("xor (LSB biasa)"), "Isi dienkripsi, frame diisi sampai penuh", old("xor")],
  [B("FrameSpread versi 1"), "xor, lalu disebar ke semua frame", `${fmt(max("kopdes", "framespread"))}%`], [B("FrameSpread v2"), "ditambah zlib dan LSB matching", `${fmt(max("kopdes", "v2"))}%`], [hi("FrameSpread v2-AES"), hi("XOR diganti AES-256-GCM"), hi(`${fmt(max("kopdes", "aes"))}%`)], [B("Video asli", C.accent5), "-", `${fmt(max("kopdes", "asli"))}%`],
], 0.6, 1.4, 12.1, [3.2, 6.2, 2.7], { fontSize: 15, rowH: 0.4 });
[["H1 diterima", "Kualitas video keempat metode awal sama", C.accent3], ["H2 diterima", "Audio kembali utuh dari video AVI", C.accent3], ["H3 ditolak", `randompos bukan yang paling sulit dideteksi`, C.accent4]].forEach(([h, b, col], i) => {
  const x = 0.6 + i * 4.1;
  card(s, x, 5.25, 3.9, 1.1, `hipotesis-${i + 1}`, col);
  text(s, [{ text: h, options: { bold: true, fontSize: 18, breakLine: true } }, { text: b, options: { fontSize: 15 } }], x + 0.25, 5.25, 3.45, 1.1, { color: C.background1, valign: "middle", paraSpaceAfter: 2 });
});
note(s, "Video Kopdes, audio 10 detik. H1-H3 ditulis sebelum eksperimen, hanya untuk empat metode awal.");

const st = repo("steve_rgb"), cf = repo("cryptoframe"), VO = (f) => three(f) + "%";
s = slide("Dibanding program lain di GitHub", "Ini perbandingan dengan program sejenis, semuanya di tiga video yang sama dengan audio 10 detik. Kode asal kami, rafaeloliveira00, tidak diukur karena versi GitHub-nya error di NumPy versi baru. Stevejowett sudah punya AES, zlib, dan posisi acak, tetapi framenya diisi sampai penuh, jadi 15 framenya sangat mencolok. CryptoFrame menyebar ke separuh frame, dan video hasilnya terpotong. Enkripsinya setara, sama-sama AES-256-GCM, jadi AES bukan pembeda kami. Pembedanya penyebaran rata dan LSB matching: v2-AES paling rendah di frame terburuk dan rata-rata. Di sisi lain, stevejowett lebih cepat, dan 235 framenya tidak disentuh sama sekali. Yang kami uji adalah fungsi penyisipan mereka di frame RGB, supaya ukurannya setara.", "CADANGAN");
table(s, ["Program", "Cara mengisi frame", "RS frame terburuk", "RS seluruh video", "Frame berisi pesan"], [
  [B("rafaeloliveira00 (kode asal)"), "Berurutan sampai penuh", { text: "Tidak diukur: versi GitHub error di NumPy baru", options: { colspan: 3, italic: true, color: C.accent5 } }],
  [B("stevejowett"), "Posisi acak, diisi sampai penuh", bad(VO(v => st(v).rs_max)), VO(v => st(v).rs_video), `${st("kopdes").data_frames} dari 251`],
  [B("CryptoFrame"), "Dibagi ke separuh frame", VO(v => cf(v).rs_max), VO(v => cf(v).rs_video), "126, video terpotong"],
  [hi("FrameSpread v2-AES"), hi("Acak, rata ke semua frame"), hi(VO(v => max(v, "aes"))), hi(VO(v => mean(E.rs[v].aes))), hi("Semua")],
  [B("Video asli (patokan)", C.accent5), "-", VO(v => max(v, "asli")), VO(v => mean(E.rs[v].asli)), "-"],
], 0.6, 1.5, 12.1, [2.9, 3.0, 2.4, 2.0, 1.8], { fontSize: 15, rowH: 0.54 });
[["Kelebihan v2-AES", "Paling rendah di frame terburuk dan di rata-rata seluruh video.", C.accent3], ["Kelebihan stevejowett", `Lebih cepat: sisip ${fmt(mean(KEYS.map(v => st(v).embed_s)))} detik (v2-AES ${fmt(sisip)} detik), dan 235 frame tidak disentuh.`, C.accent2]].forEach(([h, b, col], i) => {
  card(s, 0.6 + i * 6.2, 5.0, 5.9, 1.35, `banding-${i}`);
  headBody(s, h, b, 0.85 + i * 6.2, 5.13, 5.4, 1.15, { headColor: col, size: 16 });
});
note(s, "Kopdes / danau / Shibuya, audio 10 detik. Yang diuji adalah fungsi penyisipannya di frame RGB, bukan program lengkapnya.");


s = slide("Kode inti FrameSpread v2-AES", "Slide cadangan, dibuka kalau dosen menanyakan kodenya. Kodenya dipersingkat supaya terbaca. Pertama, zlib mengecilkan audio. Kedua, scrypt mengubah password menjadi kunci, lalu AES-GCM mengenkripsi dan memberi tag pemeriksa. Ketiga, divmod menghitung jatah bit tiap frame, jadi selisih antar frame paling banyak satu bit. Keempat, step berisi plus satu atau minus satu secara acak, dan nilai piksel ditambah dengan itu. Nilai 0 selalu naik dan 255 selalu turun supaya tidak keluar batas. Sumbernya di berkas secure.py, stego.py, dan v2.py.", "CADANGAN");
[["1", "Kompres", "data = zlib.compress(payload, 9)", "Audio lebih kecil, tanpa kehilangan data.", C.accent2],
 ["2", "Enkripsi", "raw = Scrypt(salt, 64, 2**17, 8, 1).derive(password)\ndata = AESGCM(raw[:32]).encrypt(nonce, data, aad)", "Kunci dari password; data yang diubah ditolak.", C.accent2],
 ["3", "Sebar rata", "size, extra = divmod(n_bits, n_frames)", "Jumlah bit tiap frame hampir sama.", C.accent1],
 ["4", "LSB matching", "step = rng.integers(0, 2, n) * 2 - 1   # -1 atau +1\nout[changed] = old + step", "Piksel naik atau turun 1 secara acak.", C.accent2]].forEach(([n, h, c, b, col], i) => {
  const y = 1.4 + i * 1.27;
  s.addShape(pres.shapes.OVAL, { x: 0.6, y: y + 0.21, w: 0.7, h: 0.7, fill: { color: col }, line: { type: "none" }, objectName: `nomor-${n}` });
  text(s, n, 0.6, y + 0.21, 0.7, 0.7, { fontSize: 22, bold: true, color: C.background1, align: "center", valign: "middle" });
  text(s, [{ text: h, options: { bold: true, fontSize: 20, color: C.text2, breakLine: true } }, { text: b, options: { fontSize: 15 } }], 1.55, y, 3.9, 1.12, { valign: "middle", paraSpaceAfter: 3 });
  card(s, 5.7, y, 7.0, 1.12, `kode-${n}`, C.text2);
  text(s, c, 5.95, y, 6.6, 1.12, { fontFace: "Consolas", fontSize: 16, color: C.background1, valign: "middle", objectName: `kode-${n}-teks` });
});
note(s, "Nomor mengikuti slide 5. Kode dipersingkat dari secure.py, stego.py, dan v2.py.", 6.55);

s = slide("Istilah penting", "Slide cadangan, dibuka kalau ada istilah yang ditanyakan.", "CADANGAN");
const terms = [["Video asli (cover)", "Video sebelum disisipi audio"], ["Video stego", "Video yang sudah berisi audio"], ["LSB", "Bit paling akhir dari angka warna"], ["LSB matching", "Nilai piksel naik atau turun 1 secara acak"], ["zlib", "Kompresi tanpa kehilangan data"], ["AES-256-GCM", "Enkripsi yang juga menolak data yang diubah"], ["scrypt", "Pembuat kunci dari password, sengaja lambat"],
  ["RS Analysis", "Uji pola khas LSB; dibandingkan dengan video asli"], ["Chi-square", "Uji pola LSB; mendekati 1 = ketahuan"], ["AUC", "0,5 = menebak; 1 = selalu bisa membedakan"], ["PSNR", "Kemiripan gambar dalam dB; makin tinggi makin mirip"], ["BER", "Persen bit salah; 0% utuh, 50% seperti menebak"], ["SHA-256", "Sidik digital untuk mengecek file sama persis"], ["Frame", "Satu gambar dalam video; klip uji 250-251 frame"]];
[terms.slice(0, 7), terms.slice(7)].forEach((g, i) => table(s, ["Istilah", "Artinya"], g.map(([k, v]) => [B(k), v]), 0.6 + i * 6.2, 1.5, 5.9, [1.8, 4.1], { fontSize: 15, rowH: 0.58 }));

(async () => {
  const out = path.resolve(__dirname, "..", "presentasi_framespread_v2.pptx");
  await pres.writeFile({ fileName: out });
  await require(process.argv[2]).applyTheme(out, THEME);
  console.log(out);
})();
