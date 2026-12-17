# Cuanin — Aplikasi Usaha Undangan Digital

Website statis (tanpa build) untuk usaha jualan undangan digital: **landing
page penjualan paket**, **aplikasi pengelola undangan** (editor + pratinjau
langsung, tamu & RSVP, pesanan, pengaturan), **toko katalog online**, dan
**halaman undangan publik** untuk tamu. Database memakai **Google Sheets**
lewat Google Apps Script, dan situs di-hosting gratis di **GitHub Pages**.

Tidak ada framework, tidak ada `npm install`, tidak ada proses build — cukup
HTML, CSS, dan JavaScript biasa.

## Fitur

- **Landing page** (`index.html`) — penjelasan paket, contoh tema, formulir
  pendaftaran (tersimpan ke sheet `Pesanan`), tombol tanya admin via WhatsApp.
- **Toko katalog** (`toko.html`) — 18 tema undangan dengan filter kategori dan
  harga, tombol pesan langsung ke WhatsApp toko; klik pesan tercatat di
  statistik & daftar pesanan.
- **Aplikasi penjual** (`app.html`) —
  - **Dasbor**: ringkasan undangan, tamu, kehadiran, kunjungan toko.
  - **Undangan**: daftar undangan, editor 5 langkah (jenis acara, tema,
    mempelai, acara, kisah, galeri, hadiah, musik, slug), pratinjau langsung
    di ponsel mini, simpan draft / terbitkan, salin link, hapus.
  - **Tamu & RSVP**: tambah tamu dengan validasi, link personal
    `?kepada=Nama`, tombol WhatsApp, salin link, filter/pencarian, rekap
    kehadiran dan ucapan.
  - **Pesanan**: pendaftaran paket dari landing page + pesanan dari toko.
  - **Pengaturan**: profil toko (nama, tagline, WhatsApp, kota, rekening) dan
    harga per tema.
- **Halaman undangan publik** (`undangan.html`) — 18 tema responsif, cover
  dengan nama tamu, hitung mundur, acara + peta + simpan kalender, kisah,
  galeri, rekening, form RSVP & ucapan, musik latar. Buka lewat
  `undangan.html?u=slug` (atau `undangan.html?demo=sakura&jenis=nikah` untuk
  contoh tema).
- **Jenis acara**: Pernikahan, Aqiqah, Khitanan, Ulang Tahun, Tahlilan —
  tiap jenis punya label, susunan acara, dan data contoh sendiri.
- **Mode Demo** (bawaan) — semua data tersimpan di `localStorage` browser,
  langsung bisa dicoba tanpa konfigurasi. Reset lewat tombol di
  **Pengaturan → Reset Data Demo**.
- **Mode Live** — isi `API_URL` di `assets/js/config.js` untuk memakai Google
  Sheets sebagai database sungguhan (lihat [`apps-script/PANDUAN.md`](apps-script/PANDUAN.md)).

## Menjalankan di Komputer

Karena aplikasi memakai `fetch`/iframe ke halaman lain, jalankan lewat server
lokal sederhana (bukan klik dua kali `index.html`):

```bash
# pilih salah satu
npx serve .
python -m http.server 8000
```

Lalu buka `http://localhost:8000/`. Tanpa konfigurasi apa pun aplikasi
berjalan dalam **Mode Demo** dengan data contoh (2 undangan, 4 tamu, 3 RSVP,
2 pesanan, profil toko "Dewi Invitation").

## Struktur Folder

```
.
├── index.html              Landing page penjualan
├── toko.html               Katalog tema + tombol pesan WhatsApp
├── app.html                Aplikasi penjual (dasbor, editor, tamu, pesanan, pengaturan)
├── undangan.html           Halaman undangan publik (viewer tema + RSVP)
├── .nojekyll               Agar GitHub Pages tidak memproses file dengan Jekyll
├── assets/
│   ├── css/                base, landing, toko, app, themes (18 tema), undangan
│   └── js/
│       ├── config.js       Semua konfigurasi (API_URL, API_KEY, paket, toko default)
│       ├── api.js          Lapisan data: Mode Demo (localStorage) atau Apps Script
│       ├── themes.js       Definisi 18 tema, 5 jenis acara, data contoh, helper
│       ├── thumbs.js       Kartu/thumbnail tema untuk katalog & editor
│       ├── ui.js           Helper UI bersama (toast, ikon, format rupiah/tanggal, WhatsApp)
│       ├── landing.js      Interaksi landing page
│       ├── toko.js         Interaksi toko katalog
│       ├── app.js          Seluruh logika aplikasi penjual
│       └── undangan.js     Render undangan publik + RSVP
└── apps-script/
    ├── Code.gs             Backend Apps Script (REST-like API di atas Google Sheets)
    └── PANDUAN.md          Panduan deploy backend langkah demi langkah
```

## Konfigurasi (`assets/js/config.js`)

| Kunci | Keterangan |
|-------|------------|
| `API_URL` | URL Web App Apps Script (berakhiran `/exec`). Kosongkan untuk Mode Demo. |
| `API_KEY` | Opsional, samakan dengan Script Property `API_KEY` di Apps Script. |
| `PAKET` | Nama, harga normal/promo, kuota undangan, biaya kuota tambahan. |
| `TOKO_DEFAULT` | Profil toko awal sebelum diubah di menu Pengaturan. |
| `WA_ADMIN` | Nomor WhatsApp tombol "Tanya Admin" di landing page. |

## Menghubungkan Google Sheets (Mode Live)

Ringkasnya: buat Spreadsheet → tempel `apps-script/Code.gs` di Extensions →
Apps Script → jalankan `setup()` → Deploy sebagai Web app (`Execute as: Me`,
`Who has access: Anyone`) → salin URL `/exec` ke `API_URL`. Panduan lengkap
beserta daftar aksi API, struktur sheet, dan pemecahan masalah ada di
**[apps-script/PANDUAN.md](apps-script/PANDUAN.md)**.

## Deploy ke GitHub Pages

1. Buat repository baru di GitHub (misalnya `cuanin`), lalu unggah semua file
   di folder ini ke branch `main` (tanpa folder `apps-script` pun tidak masalah,
   tetapi menyertakannya membantu dokumentasi).
2. Di repo: **Settings → Pages → Build and deployment**
   - Source: `Deploy from a branch`
   - Branch: `main`, folder `/ (root)` → **Save**.
3. Tunggu 1–2 menit; situs tersedia di
   `https://<username>.github.io/<nama-repo>/`.
4. Semua tautan antarhalaman memakai path relatif sehingga tetap bekerja di
   subfolder `<nama-repo>/`. Jika nanti memakai domain sendiri, cukup tambahkan
   custom domain di Settings → Pages.

## Catatan Keamanan

- Ini aplikasi statis; `API_KEY` (jika dipakai) terlihat di kode sumber publik
  dan hanya berfungsi sebagai penghalang sederhana untuk aksi tulis.
- Aksi baca Google Sheets (daftar undangan, ucapan, toko) dapat diakses siapa
  pun yang mengetahui URL `/exec` — jangan menyimpan data sensitif.
- Nama tamu, ucapan, dan pesan dari formulir publik disimpan apa adanya
  sebagai teks dan di-escape saat ditampilkan (`UI.esc`).
