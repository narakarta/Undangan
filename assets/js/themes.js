/* ============================================================
   TEMA UNDANGAN — 16 tema dalam 4 kategori
   Setiap tema: palet warna, pasangan font, gaya cover, ornamen.
   ============================================================ */
(function () {
  const FONT_STACK = {
    'Cormorant Garamond': "'Cormorant Garamond', 'Times New Roman', Georgia, serif",
    'Playfair Display': "'Playfair Display', 'Times New Roman', Georgia, serif",
    'Marcellus': "'Marcellus', 'Times New Roman', Georgia, serif",
    'DM Serif Display': "'DM Serif Display', 'Times New Roman', Georgia, serif",
    'Italiana': "'Italiana', 'Times New Roman', Georgia, serif",
    'Cinzel': "'Cinzel', 'Times New Roman', Georgia, serif",
    'Fraunces': "'Fraunces', 'Times New Roman', Georgia, serif",
    'Bebas Neue': "'Bebas Neue', 'Arial Narrow', Impact, sans-serif",
    'Space Grotesk': "'Space Grotesk', 'Segoe UI', Arial, sans-serif",
    'Great Vibes': "'Great Vibes', 'Brush Script MT', cursive",
    'Parisienne': "'Parisienne', 'Brush Script MT', cursive",
    'Caveat': "'Caveat', 'Segoe Script', cursive",
    'Jost': "'Jost', 'Segoe UI', Arial, sans-serif",
    'Poppins': "'Poppins', 'Segoe UI', Arial, sans-serif",
    'Plus Jakarta Sans': "'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif"
  };

  const KATEGORI = ['Floral & Ilustrasi', '3D & Interaktif', 'Konsep Unik', 'Klasik & Adat'];

  const THEMES = [
    {
      id: 'taman-nila', nama: 'Taman Nila', kategori: 'Floral & Ilustrasi', harga: 125000,
      desc: 'Nuansa taman sage yang tenang dengan lengkung klasik dan dedaunan hijau.',
      cover: 'arch', orn: 'daun', font: ['Cormorant Garamond', 'Great Vibes', 'Jost'],
      pal: { bg: '#f3f6ef', bg2: '#e6eee0', ink: '#233329', muted: '#5f7466', accent: '#3f7d5a', accent2: '#c19a4f', card: '#fcfdf9', line: 'rgba(35,51,41,.16)' }
    },
    {
      id: 'puri-mawar', nama: 'Puri Mawar', kategori: 'Floral & Ilustrasi', harga: 135000,
      desc: 'Merah muda blush dengan sulur mawar romantis bernuansa istana.',
      cover: 'arch', orn: 'bunga', font: ['Playfair Display', 'Parisienne', 'Poppins'],
      pal: { bg: '#fbf4f1', bg2: '#f6e6e0', ink: '#4a2a30', muted: '#8a6468', accent: '#b4536a', accent2: '#c9a24d', card: '#fffaf8', line: 'rgba(74,42,48,.16)' }
    },
    {
      id: 'sakura', nama: 'Sakura', kategori: 'Floral & Ilustrasi', harga: 125000,
      desc: 'Kelopak sakura berguguran di atas kanvas merah muda yang lembut.',
      cover: 'sakura', orn: 'sakura', font: ['Marcellus', 'Great Vibes', 'Jost'],
      pal: { bg: '#fdf3f5', bg2: '#fae3e9', ink: '#4b2b3a', muted: '#8d6676', accent: '#d76a8c', accent2: '#b98aa8', card: '#fffafb', line: 'rgba(75,43,58,.15)' }
    },
    {
      id: 'laguna-tropis', nama: 'Laguna Tropis', kategori: 'Floral & Ilustrasi', harga: 125000,
      desc: 'Hijau toska laguna dengan daun tropis yang segar di setiap sudut.',
      cover: 'tropis', orn: 'tropis', font: ['DM Serif Display', 'Parisienne', 'Jost'],
      pal: { bg: '#eef7f4', bg2: '#d8ede7', ink: '#153a3a', muted: '#4c7472', accent: '#0f7d74', accent2: '#e2a23c', card: '#f9fdfc', line: 'rgba(21,58,58,.16)' }
    },
    {
      id: 'amalfi', nama: 'Amalfi', kategori: 'Floral & Ilustrasi', harga: 135000,
      desc: 'Pesisir Amalfi: kuning lemon, biru laut, dan dedaunan zaitun.',
      cover: 'tropis', orn: 'lemon', font: ['Italiana', 'Great Vibes', 'Jost'],
      pal: { bg: '#fdf8e7', bg2: '#f8ecc4', ink: '#2c3a52', muted: '#6c7690', accent: '#2f6fae', accent2: '#e0a91c', card: '#fffdf4', line: 'rgba(44,58,82,.16)' }
    },
    {
      id: 'tirai-tulip', nama: 'Tirai Tulip', kategori: '3D & Interaktif', harga: 149000,
      desc: 'Tirai beludru terbuka perlahan saat undangan dibuka, dihiasi tulip.',
      cover: 'tirai', orn: 'bunga', font: ['Playfair Display', 'Parisienne', 'Poppins'],
      pal: { bg: '#fbf5ec', bg2: '#f5e7d4', ink: '#3d2a1d', muted: '#836a57', accent: '#d9693a', accent2: '#e8b04b', card: '#fffaf3', line: 'rgba(61,42,29,.16)' }
    },
    {
      id: 'gerbang-terakota', nama: 'Gerbang Terakota', kategori: '3D & Interaktif', harga: 149000,
      desc: 'Gerbang candi bentar terakota dengan aksen emas yang megah.',
      cover: 'gerbang', orn: 'adat', font: ['Cinzel', 'Great Vibes', 'Jost'],
      pal: { bg: '#fbf1e8', bg2: '#f3dcc9', ink: '#4a2a1c', muted: '#8a6653', accent: '#b9542f', accent2: '#d9a441', card: '#fff8f1', line: 'rgba(74,42,28,.17)' }
    },
    {
      id: 'kaca-patri', nama: 'Kaca Patri', kategori: '3D & Interaktif', harga: 149000,
      desc: 'Cahaya warna kaca patri berkilau di atas biru malam dan emas.',
      cover: 'kaca', orn: 'bunga', font: ['Cormorant Garamond', 'Great Vibes', 'Jost'],
      pal: { bg: '#0f1b33', bg2: '#16264a', ink: '#f2ead8', muted: '#a9b6d4', accent: '#e7bf6a', accent2: '#e0604f', card: '#152648', line: 'rgba(242,234,216,.18)' }
    },
    {
      id: 'relief-mutiara', nama: 'Relief Mutiara', kategori: '3D & Interaktif', harga: 149000,
      desc: 'Ukiran relief berbingkai untaian mutiara dengan warna champagne.',
      cover: 'relief', orn: 'mutiara', font: ['Marcellus', 'Parisienne', 'Jost'],
      pal: { bg: '#f8f5ef', bg2: '#efe8db', ink: '#3a342b', muted: '#7d7464', accent: '#a58a5b', accent2: '#c9b28a', card: '#fffdf9', line: 'rgba(58,52,43,.16)' }
    },
    {
      id: 'lentera-malam', nama: 'Lentera Malam', kategori: 'Konsep Unik', harga: 139000,
      desc: 'Suasana malam bernuansa biru tua dengan lentera kuning hangat.',
      cover: 'lentera', orn: 'daun', font: ['Cormorant Garamond', 'Parisienne', 'Jost'],
      pal: { bg: '#0d1626', bg2: '#132238', ink: '#f3ecdf', muted: '#9aa7bd', accent: '#f0b45a', accent2: '#e58c4e', card: '#14243c', line: 'rgba(243,236,223,.16)' }
    },
    {
      id: 'album-polaroid', nama: 'Album Polaroid', kategori: 'Konsep Unik', harga: 139000,
      desc: 'Kenangan dalam bingkai polaroid dengan pita washi dan tulisan tangan.',
      cover: 'kartu', flavor: 'polaroid', orn: 'none', font: ['DM Serif Display', 'Caveat', 'Jost'],
      pal: { bg: '#f6f1e7', bg2: '#ece4d4', ink: '#26221d', muted: '#6f675c', accent: '#d9584a', accent2: '#3b7d8c', card: '#fffdf8', line: 'rgba(38,34,29,.16)' }
    },
    {
      id: 'poster-film', nama: 'Poster Film', kategori: 'Konsep Unik', harga: 139000,
      desc: 'Gaya poster layar lebar: gelap, dramatis, dengan judul besar.',
      cover: 'kartu', flavor: 'film', orn: 'none', font: ['Bebas Neue', 'Caveat', 'Space Grotesk'],
      pal: { bg: '#121114', bg2: '#1b191e', ink: '#f4efe6', muted: '#a39c92', accent: '#d8452f', accent2: '#e6b455', card: '#1c1a20', line: 'rgba(244,239,230,.16)' }
    },
    {
      id: 'boarding-pass', nama: 'Boarding Pass', kategori: 'Konsep Unik', harga: 139000,
      desc: 'Tiket pesawat menuju hari bahagia, lengkap dengan sobekan barcode.',
      cover: 'kartu', flavor: 'ticket', orn: 'none', font: ['Space Grotesk', 'Caveat', 'Space Grotesk'],
      pal: { bg: '#f1f6fb', bg2: '#e0ecf7', ink: '#16294a', muted: '#59708f', accent: '#1c64c4', accent2: '#f08a2c', card: '#ffffff', line: 'rgba(22,41,74,.16)' }
    },
    {
      id: 'pemutar-musik', nama: 'Pemutar Musik', kategori: 'Konsep Unik', harga: 139000,
      desc: 'Piringan hitam berputar dengan lagu favorit kalian sebagai tema.',
      cover: 'kartu', flavor: 'vinyl', orn: 'none', font: ['Space Grotesk', 'Great Vibes', 'Space Grotesk'],
      pal: { bg: '#15111c', bg2: '#1f1729', ink: '#f1ebf8', muted: '#a99bbd', accent: '#b388ff', accent2: '#d7f26a', card: '#211a2c', line: 'rgba(241,235,248,.16)' }
    },
    {
      id: 'adat-jawa', nama: 'Adat Jawa', kategori: 'Klasik & Adat', harga: 149000,
      desc: 'Warna sogan dan ukiran emas khas keraton Jawa yang anggun.',
      cover: 'gerbang', orn: 'adat', font: ['Cinzel', 'Great Vibes', 'Jost'],
      pal: { bg: '#f7efe0', bg2: '#ecd9b9', ink: '#3b2a17', muted: '#7f6a4e', accent: '#8a5a24', accent2: '#c6952f', card: '#fcf6ea', line: 'rgba(59,42,23,.18)' }
    },
    {
      id: 'bali-ukir', nama: 'Bali Ukir', kategori: 'Klasik & Adat', harga: 149000,
      desc: 'Ukiran kayu Bali dengan aksen kuningan dan warna pasir pantai.',
      cover: 'gerbang', orn: 'adat', font: ['Fraunces', 'Parisienne', 'Jost'],
      pal: { bg: '#f6efe3', bg2: '#e8d5b8', ink: '#31231a', muted: '#7a6651', accent: '#7a3b24', accent2: '#c8973b', card: '#fdf8ef', line: 'rgba(49,35,26,.17)' }
    },
    {
      id: 'kirana-ungu', nama: 'Kirana Ungu', kategori: 'Klasik & Adat', harga: 125000,
      desc: 'Ungu royal dengan lengkung klasik dan sentuhan emas yang mewah.',
      cover: 'arch', orn: 'bunga', font: ['Italiana', 'Parisienne', 'Jost'],
      pal: { bg: '#f6f2fb', bg2: '#e9dff6', ink: '#2f2350', muted: '#6d6290', accent: '#6a3fb5', accent2: '#c9a24d', card: '#fdfbff', line: 'rgba(47,35,80,.16)' }
    },
    {
      id: 'klasik-onyx', nama: 'Klasik Onyx', kategori: 'Klasik & Adat', harga: 125000,
      desc: 'Hitam putih abadi dengan bingkai relief dan aksen emas tipis.',
      cover: 'relief', orn: 'mutiara', font: ['Playfair Display', 'Great Vibes', 'Jost'],
      pal: { bg: '#f7f6f3', bg2: '#e9e7e2', ink: '#1c1b19', muted: '#6a675f', accent: '#1c1b19', accent2: '#b3924f', card: '#ffffff', line: 'rgba(28,27,25,.16)' }
    }
  ];

  /* ---------- Jenis acara ---------- */
  const JENIS = {
    nikah: {
      label: 'Pernikahan', eyebrow: 'The Wedding Of', jumlahMempelai: 2,
      mempelaiLabels: ['Mempelai Pria', 'Mempelai Wanita'], ortuLabel: 'Putra dari',
      acaraDefault: ['Akad Nikah', 'Resepsi'],
      quote: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu mendapat ketenangan dan ketentraman bersamanya, dan dijadikan-Nya di antara kamu rasa kasih dan sayang.',
      quoteSumber: 'QS. Ar-Rum: 21'
    },
    aqiqah: {
      label: 'Aqiqah', eyebrow: 'Tasyakuran Aqiqah', jumlahMempelai: 1,
      mempelaiLabels: ['Nama Anak'], ortuLabel: 'Putra/Putri dari',
      acaraDefault: ['Tasyakuran Aqiqah'],
      quote: 'Dan kami telah menganugerahkan kepada manusia berbakti kepada kedua orang tuanya. Semoga anak ini menjadi anak yang saleh, berbakti, dan membawa keberkahan bagi keluarga.',
      quoteSumber: 'QS. Al-Ahqaf: 15'
    },
    khitanan: {
      label: 'Khitanan', eyebrow: 'Tasyakuran Khitanan', jumlahMempelai: 1,
      mempelaiLabels: ['Nama Anak'], ortuLabel: 'Putra dari',
      acaraDefault: ['Tasyakuran Khitanan'],
      quote: 'Bersyukur atas nikmat dan karunia Allah SWT, semoga ananda tumbuh menjadi anak yang sehat, saleh, dan berbakti kepada orang tua.',
      quoteSumber: 'Doa Keluarga'
    },
    ulangtahun: {
      label: 'Ulang Tahun', eyebrow: 'Happy Birthday', jumlahMempelai: 1,
      mempelaiLabels: ['Nama Yang Berulang Tahun'], ortuLabel: 'Putra/Putri dari',
      acaraDefault: ['Syukuran Ulang Tahun'],
      quote: 'Barakallahu fii umrik. Semoga Allah memberkahi usiamu dengan kesehatan, keberkahan, dan kebahagiaan di setiap langkah.',
      quoteSumber: 'Doa Keluarga'
    },
    tahlilan: {
      label: 'Tahlilan', eyebrow: 'Tahlilan & Doa Bersama', jumlahMempelai: 1,
      mempelaiLabels: ['Keluarga Yang Mengundang'], ortuLabel: 'Keluarga dari',
      acaraDefault: ['Tahlilan & Doa Bersama'],
      quote: 'Ya Allah, ampunilah dia, rahmatilah dia, selamatkanlah dia, dan maafkanlah dia. Semoga amal ibadahnya diterima dan ditempatkan di tempat terbaik di sisi-Mu.',
      quoteSumber: 'HR. Muslim'
    }
  };

  /* ---------- Helper tanggal (format Indonesia) ---------- */
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  function parseISO(iso) {
    if (!iso) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
    if (!m) { const d = new Date(iso); return isNaN(d) ? null : d; }
    return new Date(+m[1], +m[2] - 1, +m[3]);
  }
  function tanggalPanjang(iso) {
    const d = parseISO(iso);
    if (!d) return '';
    return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  }
  function tanggalPendek(iso) {
    const d = parseISO(iso);
    if (!d) return '';
    return d.getDate() + ' ' + BULAN_PENDEK[d.getMonth()] + ' ' + d.getFullYear();
  }
  function tanggalNumerik(iso) {
    const d = parseISO(iso);
    if (!d) return '';
    return d.getDate() + ' . ' + String(d.getMonth() + 1).padStart(2, '0') + ' . ' + d.getFullYear();
  }
  function isoPlus(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function namaPendek(nama) {
    const n = String(nama || '').replace(/,.*$/, '').trim();
    if (!n) return '';
    return n.split(/\s+/)[0];
  }

  /* ---------- Ornamen sudut (SVG, memakai currentColor) ---------- */
  function ornSVG(kind) {
    const a = 'fill="currentColor" fill-opacity=".22"';
    switch (kind) {
      case 'daun':
        return '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M6 114C34 96 66 64 106 12"/>' +
          '<path d="M30 96c-2-18 4-30 20-34-2 16-8 28-20 34Z" ' + a + '/>' +
          '<path d="M46 80c8-16 24-22 42-20-10 14-24 22-42 20Z" ' + a + '/>' +
          '<path d="M64 60c0-14 8-24 22-28-1 14-8 24-22 28Z" ' + a + '/>' +
          '<path d="M84 38c6-10 16-14 28-12-6 10-16 14-28 12Z" ' + a + '/>' +
          '<path d="M22 104c-10-4-16-12-16-24 12 4 18 12 16 24Z" ' + a + '/></svg>';
      case 'bunga':
        return '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M8 112C34 92 52 70 68 44"/>' +
          '<circle cx="80" cy="30" r="19" ' + a + '/>' +
          '<path d="M80 11c9 5 13 14 9 23-5 9-16 11-24 5-8-6-8-17-1-23 6-6 16-6 22 0"/>' +
          '<path d="M72 27c3-5 9-7 14-3 4 4 4 10-1 13-5 3-11 1-13-4"/>' +
          '<path d="M42 82c-12 0-20-6-24-18 12 0 20 6 24 18Z" ' + a + '/>' +
          '<path d="M56 62c10-6 22-5 32 3-11 6-23 5-32-3Z" ' + a + '/></svg>';
      case 'sakura':
        return '<svg viewBox="0 0 120 120" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">' +
          '<path d="M10 112C32 94 46 76 54 58" fill="none" stroke-linecap="round"/>' +
          '<g transform="translate(82 34)"><g fill-opacity=".26"><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z"/><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z" transform="rotate(72)"/><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z" transform="rotate(144)"/><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z" transform="rotate(216)"/><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z" transform="rotate(288)"/></g><circle r="4" fill="none"/></g>' +
          '<g transform="translate(46 78) scale(.55)"><g fill-opacity=".26"><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z"/><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z" transform="rotate(72)"/><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z" transform="rotate(144)"/><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z" transform="rotate(216)"/><path d="M0-4C-8-16-6-27 0-32 6-27 8-16 0-4Z" transform="rotate(288)"/></g></g>' +
          '<circle cx="22" cy="58" r="4" fill-opacity=".35"/></svg>';
      case 'tropis':
        return '<svg viewBox="0 0 120 120" ' + a + ' stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">' +
          '<path d="M16 110C20 72 42 34 88 14c16 26 14 62-8 80-18 15-46 20-64 16Z"/>' +
          '<path d="M22 108C42 84 58 58 84 28" fill="none"/>' +
          '<path d="M46 84l-22 0M58 66l-22-2M70 48l-18-4M58 70l12 12M72 52l14 8" fill="none"/></svg>';
      case 'lemon':
        return '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M8 112C34 92 52 72 62 52"/>' +
          '<ellipse cx="82" cy="36" rx="25" ry="16" transform="rotate(-26 82 36)" ' + a + '/>' +
          '<path d="M64 46c6-6 14-10 24-12" stroke-width="1.1"/>' +
          '<path d="M38 84c-14-2-22-10-24-24 14 2 22 10 24 24Z" ' + a + '/>' +
          '<path d="M62 60c8-12 20-16 34-14-8 12-20 16-34 14Z" ' + a + '/></svg>';
      case 'adat':
        return '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M8 112c2-30 12-52 34-66 14-9 30-10 42-2"/>' +
          '<path d="M42 46c-6-12-2-24 10-30 4 12 2 24-10 30Z" ' + a + '/>' +
          '<path d="M62 34c8-8 18-8 26 0-8 8-18 8-26 0Z" ' + a + '/>' +
          '<path d="M18 108c8-22 24-40 46-52" stroke-width="1.3"/>' +
          '<circle cx="86" cy="34" r="4" fill="currentColor"/>' +
          '<path d="M30 100c0-14 6-24 18-30" stroke-width="1.3"/></svg>';
      default:
        return '';
    }
  }

  function themeVars(theme) {
    const p = theme.pal || {};
    return '--bg:' + p.bg + ';--bg2:' + p.bg2 + ';--ink:' + p.ink + ';--muted:' + p.muted +
      ';--accent:' + p.accent + ';--accent2:' + p.accent2 + ';--card:' + p.card + ';--line:' + (p.line || 'rgba(0,0,0,.14)') +
      ';--f-display:' + (FONT_STACK[theme.font[0]] || 'serif') +
      ';--f-script:' + (FONT_STACK[theme.font[1]] || 'cursive') +
      ';--f-body:' + (FONT_STACK[theme.font[2]] || 'sans-serif');
  }

  /* Elemen dekoratif khusus per gaya cover */
  function decoHTML(theme) {
    const fl = theme.flavor;
    let h = '';
    if (theme.cover === 'tirai') {
      h += '<div class="tc-tirai tc-tirai--l"></div><div class="tc-tirai tc-tirai--r"></div>' +
        '<div class="tc-tie tc-tie--l"></div><div class="tc-tie tc-tie--r"></div>';
    }
    if (theme.cover === 'gerbang') {
      h += '<div class="tc-gate tc-gate--l"></div><div class="tc-gate tc-gate--r"></div><div class="tc-gate-top"></div>';
    }
    if (theme.cover === 'kaca') {
      h += '<div class="tc-rays"></div><div class="tc-glass"></div>';
    }
    if (theme.cover === 'lentera') {
      h += '<div class="tc-stars"></div>' +
        '<span class="tc-lantern" style="--x:14%;--y:10%;--s:1;--d:0s"></span>' +
        '<span class="tc-lantern" style="--x:84%;--y:6%;--s:.8;--d:-1.2s"></span>' +
        '<span class="tc-lantern" style="--x:74%;--y:26%;--s:.55;--d:-2.1s"></span>' +
        '<span class="tc-lantern" style="--x:24%;--y:30%;--s:.5;--d:-.6s"></span>';
    }
    if (theme.cover === 'sakura') {
      for (let i = 0; i < 12; i++) {
        const x = (i * 8.3 + 4) % 100;
        const dur = 6 + (i % 5) * 1.6;
        const delay = -((i * 1.7) % 8);
        const s = 0.55 + ((i * 7) % 5) / 8;
        h += '<span class="tc-petal" style="--x:' + x.toFixed(1) + '%;--dur:' + dur + 's;--delay:' + delay.toFixed(1) + 's;--s:' + s.toFixed(2) + '"></span>';
      }
    }
    if (theme.cover === 'kartu') {
      if (fl === 'polaroid') h += '<div class="tc-tape"></div><div class="tc-pin"></div>';
      if (fl === 'ticket') h += '<div class="tc-ticket-cut"></div>';
      if (fl === 'vinyl') h += '<div class="tc-vinyl"></div>';
      if (fl === 'film') h += '<div class="tc-film-strip"></div>';
    }
    return h;
  }

  /* Cover undangan — dipakai di viewer penuh, thumbnail tema, dan pratinjau */
  function coverHTML(theme, data, opts) {
    opts = opts || {};
    const jenis = JENIS[data.jenis] || JENIS.nikah;
    const mempelai = (data.mempelai || []).filter(function (m) { return m && (m.nama || m.lengkap); });
    let namesHTML, namaUntukThumb;
    if (mempelai.length >= 2) {
      const a = namaPendek(mempelai[0].nama || mempelai[0].lengkap);
      const b = namaPendek(mempelai[1].nama || mempelai[1].lengkap);
      namesHTML = '<span>' + esc(a) + '</span><em>&amp;</em><span>' + esc(b) + '</span>';
      namaUntukThumb = a + ' & ' + b;
    } else {
      const a = (mempelai[0] && (mempelai[0].nama || mempelai[0].lengkap)) || data.judul || '';
      namesHTML = '<span>' + esc(a) + '</span>';
      namaUntukThumb = a;
    }
    const acara = (data.acara || [])[0] || {};
    const tglPanjang = tanggalPanjang(acara.tanggal);
    const tglNum = tanggalNumerik(acara.tanggal);
    const orn = theme.orn && theme.orn !== 'none' && theme.orn !== 'mutiara'
      ? '<span class="tc-orn tc-orn--tl">' + ornSVG(theme.orn) + '</span>' +
        '<span class="tc-orn tc-orn--tr">' + ornSVG(theme.orn) + '</span>' +
        '<span class="tc-orn tc-orn--bl">' + ornSVG(theme.orn) + '</span>' +
        '<span class="tc-orn tc-orn--br">' + ornSVG(theme.orn) + '</span>'
      : '';
    const kepada = opts.kepada || '';
    const isMini = !!opts.mini;
    const guest = isMini
      ? '<div class="tc-guest"><p class="tc-guest-lbl">Kepada Yth.</p><p class="tc-guest-name">Bapak/Ibu/Saudara/i</p></div>'
      : '<div class="tc-guest"><p class="tc-guest-lbl">Kepada Yth. Bapak/Ibu/Saudara/i</p><p class="tc-guest-name">' +
        esc(kepada || 'Tamu Undangan') + '</p></div>';
    return '<div class="tcover tc--' + theme.cover + (theme.flavor ? ' tc-fl--' + theme.flavor : '') +
      ' tc-orn--' + (theme.orn || 'none') + '" style="' + themeVars(theme) + '">' +
      '<div class="tc-bg"></div>' + decoHTML(theme) + orn +
      '<div class="tc-frame">' +
      '<p class="tc-eyebrow">' + esc(jenis.eyebrow) + '</p>' +
      '<h2 class="tc-names">' + namesHTML + '</h2>' +
      '<p class="tc-date tc-date--long">' + esc(tglPanjang || 'Tanggal acara') + '</p>' +
      '<p class="tc-date tc-date--num">' + esc(tglNum || '') + '</p>' +
      '</div>' + guest +
      '</div>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Data contoh ---------- */
  function sampleData(jenisKey, themeId) {
    const jenis = JENIS[jenisKey] ? jenisKey : 'nikah';
    const tgl = isoPlus(34);
    if (jenis === 'nikah') {
      return {
        jenis: 'nikah', tema: themeId || 'taman-nila', judul: 'The Wedding of Rina & Dimas',
        mempelai: [
          { nama: 'Rina Kartika', lengkap: 'Rina Kartika, S.Pd.', ortu: 'Bapak H. Ahmad Suryana & Ibu Hj. Siti Aminah', ig: '@rinakartika', foto: '' },
          { nama: 'Dimas Pratama', lengkap: 'Dimas Pratama, S.T.', ortu: 'Bapak Bambang Pratama & Ibu Sri Wahyuni', ig: '@dimaspratama', foto: '' }
        ],
        acara: [
          { judul: 'Akad Nikah', tanggal: tgl, jam: '09:00', selesai: '11:00', tempat: 'Masjid Agung Al-Falah', alamat: 'Jl. Merdeka No. 12, Yogyakarta', maps: '' },
          { judul: 'Resepsi', tanggal: tgl, jam: '11:00', selesai: '14:00', tempat: 'Gedung Serbaguna Graha Asri', alamat: 'Jl. Kaliurang Km. 7, Sleman, Yogyakarta', maps: '' }
        ],
        quote: JENIS.nikah.quote, quoteSumber: JENIS.nikah.quoteSumber,
        kisah: [
          { tanggal: '2019-08-12', judul: 'Pertama Bertemu', cerita: 'Dipertemukan di sebuah acara kampus. Obrolan singkat tentang kopi ternyata berlanjut jadi cerita panjang.' },
          { tanggal: '2022-02-14', judul: 'Mulai Menjalin', cerita: 'Dengan keberanian yang dikumpulkan berbulan-bulan, akhirnya mengucapkan niat untuk berjalan bersama.' },
          { tanggal: '2026-06-20', judul: 'Lamaran', cerita: 'Keluarga besar berkumpul, doa dipanjatkan, dan jawaban "iya" akhirnya terucap dengan bahagia.' }
        ],
        galeri: [], hadiah: { bank: 'BCA', norek: '1234567890', atasNama: 'Rina Kartika' }, musik: ''
      };
    }
    const samples = {
      aqiqah: {
        judul: 'Tasyakuran Aqiqah Arsyad', nama: 'Muhammad Arsyad Alfarizi', ortu: 'Bapak Fajar Alfarizi & Ibu Nadia Rahma', tempat: 'Kediaman Keluarga Alfarizi', alamat: 'Jl. Kenanga No. 8, Depok, Sleman', jam: '08:00', selesai: '11:00'
      },
      khitanan: {
        judul: 'Tasyakuran Khitanan Raka', nama: 'Raka Adhitama', ortu: 'Bapak Hendra Adhitama & Ibu Lestari Wulandari', tempat: 'Kediaman Keluarga Adhitama', alamat: 'Jl. Melati No. 21, Bantul, Yogyakarta', jam: '09:00', selesai: '12:00'
      },
      ulangtahun: {
        judul: 'Syukuran Ulang Tahun Alya', nama: 'Alya Kusuma', ortu: 'Bapak Andi Kusuma & Ibu Ratna Sari', tempat: 'Rumah Keluarga Kusuma', alamat: 'Jl. Anggrek No. 5, Yogyakarta', jam: '15:00', selesai: '18:00'
      },
      tahlilan: {
        judul: 'Tahlilan & Doa Bersama Keluarga', nama: 'Keluarga Besar Bapak Sutarno', ortu: 'Keluarga Besar Bapak Sutarno', tempat: 'Kediaman Keluarga Sutarno', alamat: 'Jl. Mawar No. 3, Sleman, Yogyakarta', jam: '19:00', selesai: '21:00'
      }
    };
    const s = samples[jenis];
    const jd = JENIS[jenis];
    return {
      jenis: jenis, tema: themeId || 'taman-nila', judul: s.judul,
      mempelai: [{ nama: s.nama, lengkap: s.nama, ortu: s.ortu, ig: '', foto: '' }],
      acara: [{ judul: jd.acaraDefault[0], tanggal: tgl, jam: s.jam, selesai: s.selesai, tempat: s.tempat, alamat: s.alamat, maps: '' }],
      quote: jd.quote, quoteSumber: jd.quoteSumber,
      kisah: [], galeri: [], hadiah: { bank: '', norek: '', atasNama: '' }, musik: ''
    };
  }

  window.Themes = {
    FONT_STACK: FONT_STACK,
    KATEGORI: KATEGORI,
    list: THEMES,
    JENIS: JENIS,
    byId: function (id) { return THEMES.find(function (t) { return t.id === id; }) || THEMES[0]; },
    themeVars: themeVars,
    coverHTML: coverHTML,
    sampleData: sampleData,
    tanggalPanjang: tanggalPanjang,
    tanggalPendek: tanggalPendek,
    tanggalNumerik: tanggalNumerik,
    parseISO: parseISO,
    namaPendek: namaPendek,
    esc: esc
  };
})();
