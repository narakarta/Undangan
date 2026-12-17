/* ============================================================
   KONFIGURASI APLIKASI — Cuanin
   Ubah nilai di bawah ini sesuai kebutuhanmu.
   ============================================================ */
window.CUANIN_CONFIG = {
  BRAND: 'Cuanin',
  TAGLINE: 'Aplikasi Usaha Undangan Digital',

  /* URL Web App Google Apps Script (diakhiri /exec).
     Kosongkan ('') untuk menjalankan aplikasi dalam MODE DEMO
     (data tersimpan di browser / localStorage). */
  API_URL: 'https://script.google.com/macros/s/AKfycbwprOeT6RnKb8arj5b-UtyOkjDHogVuwh3HWHvK47pqn5088BVQwPyvgPPRcdnYb4m3dw/exec',

  /* Opsional: samakan dengan Script Property "API_KEY" di Apps Script.
     Kosongkan jika tidak memakai kunci. */
  API_KEY: '',

  /* Paket usaha di landing page */
  PAKET: {
    nama: 'Aplikasi Usaha Undangan Digital',
    hargaNormal: 697000,
    hargaPromo: 197000,
    kuota: 30,
    biayaKuota: 15000
  },

  /* Pengaturan awal toko (dipakai saat mode demo / sebelum diubah di Pengaturan) */
  TOKO_DEFAULT: {
    nama_toko: 'Dewi Invitation',
    tagline: 'Undangan digital elegan, jadi dalam sehari.',
    wa: '6281234567890',
    kota: 'Yogyakarta',
    rekening: 'BCA 1234567890 a.n. Dewi Lestari',
    harga_default: 125000
  },

  /* Contoh nomor admin untuk tombol "Tanya Admin via WhatsApp" di landing page */
  WA_ADMIN: '6281234567890'
};
