/* ============================================================
   API — jembatan data ke Google Sheets (Apps Script) atau
   MODE DEMO (localStorage) bila CONFIG.API_URL masih kosong.
   Mendukung multi-toko + peran: superadmin, admin, pelanggan.
   ============================================================ */
(function () {
  const CFG = window.CUANIN_CONFIG;
  const LIVE = !!(CFG.API_URL && /^https?:\/\//.test(CFG.API_URL));
  const DEMO_KEY = 'cuanin_db_v2';
  const SESI_KEY = 'cuanin_sesi_v2';
  const HARI_SESI = 7;
  const DEMO = LIVE ? null : (window.CUANIN_DEMO = {});

  const STATUS_PESANAN = ['baru', 'diproses', 'selesai', 'batal'];
  const PERAN = ['superadmin', 'admin', 'pelanggan'];

  function nowISO() { return new Date().toISOString(); }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function err(msg) { const e = new Error(msg); e.app = true; return e; }
  function sanitize(u) {
    if (!u) return null;
    const c = Object.assign({}, u);
    delete c.pass; delete c.pass_hash; delete c.salt;
    return c;
  }
  function normEmail(v) { return String(v || '').trim().toLowerCase(); }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function normWa(v) { return String(v || '').replace(/[\s\-().]/g, ''); }
  function validWa(v) { return /^(08|628|8)\d{7,13}$/.test(v); }

  /* ================= MODE DEMO — SEED ================= */
  function seed() {
    const T = window.Themes;
    const d1 = T.sampleData('nikah', 'sakura');
    const d2 = T.sampleData('aqiqah', 'gerbang-terakota');
    const d3 = T.sampleData('nikah', 'puri-mawar');
    const iso = nowISO();
    const ago = function (ms) { return new Date(Date.now() - ms).toISOString(); };
    const d = {
      toko: [
        {
          id: 's_dewi', slug: 'dewi-invitation', nama_toko: 'Dewi Invitation',
          tagline: 'Undangan digital elegan, jadi dalam sehari.',
          wa: '6281234567890', kota: 'Yogyakarta',
          rekening: 'BCA 1234567890 a.n. Dewi Lestari',
          harga_default: 125000,
          harga_tema: { 'tirai-tulip': 149000, 'kaca-patri': 159000, 'sakura': 130000 },
          status: 'aktif', dibuat: ago(86400000 * 120)
        },
        {
          id: 's_siti', slug: 'siti-invite', nama_toko: 'Siti Invite',
          tagline: 'Undangan cantik, harga bersahabat, proses cepat.',
          wa: '6281298765432', kota: 'Bandung',
          rekening: 'BRI 0987654321 a.n. Siti Rahma',
          harga_default: 110000,
          harga_tema: { 'puri-mawar': 145000, 'sakura': 120000 },
          status: 'aktif', dibuat: ago(86400000 * 60)
        }
      ],
      pengguna: [
        { id: 'us_owner', nama: 'Pemilik Cuanin', email: 'owner@cuanin.id', wa: '', peran: 'superadmin', toko_id: '', pass: 'owner123', status: 'aktif', dibuat: ago(86400000 * 200) },
        { id: 'us_dewi', nama: 'Dewi Lestari', email: 'dewi@cuanin.id', wa: '6281234567890', peran: 'admin', toko_id: 's_dewi', pass: 'dewi123', status: 'aktif', dibuat: ago(86400000 * 120) },
        { id: 'us_siti', nama: 'Siti Rahma', email: 'siti@cuanin.id', wa: '6281298765432', peran: 'admin', toko_id: 's_siti', pass: 'siti123', status: 'aktif', dibuat: ago(86400000 * 60) },
        { id: 'us_pel', nama: 'Fitri Handayani', email: 'fitri@email.com', wa: '6281300000001', peran: 'pelanggan', toko_id: '', pass: 'fitri123', status: 'aktif', dibuat: ago(86400000 * 10) }
      ],
      sesi: [],
      undangan: [
        {
          id: 'u_rina', toko_id: 's_dewi', slug: 'rina-dimas', jenis: 'nikah', tema: 'sakura',
          judul: 'The Wedding of Rina & Dimas', status: 'terbit', data: d1,
          dibuat: ago(86400000 * 14), diubah: ago(86400000 * 2)
        },
        {
          id: 'u_arsyad', toko_id: 's_dewi', slug: 'aqiqah-arsyad', jenis: 'aqiqah', tema: 'gerbang-terakota',
          judul: 'Tasyakuran Aqiqah Arsyad', status: 'draft', data: d2,
          dibuat: ago(86400000 * 5), diubah: ago(86400000 * 1)
        },
        {
          id: 'u_nadia', toko_id: 's_siti', slug: 'nadia-fajar', jenis: 'nikah', tema: 'puri-mawar',
          judul: 'The Wedding of Nadia & Fajar', status: 'terbit', data: d3,
          dibuat: ago(86400000 * 20), diubah: ago(86400000 * 3)
        }
      ],
      tamu: [
        { id: 't1', toko_id: 's_dewi', undangan_id: 'u_rina', nama: 'Budi Santoso', wa: '6281200000001', kategori: 'Keluarga', status: 'terkirim', dibuat: iso },
        { id: 't2', toko_id: 's_dewi', undangan_id: 'u_rina', nama: 'Sinta Dewi', wa: '6281200000002', kategori: 'Teman', status: 'terkirim', dibuat: iso },
        { id: 't3', toko_id: 's_dewi', undangan_id: 'u_rina', nama: 'Andi Wijaya', wa: '6281200000003', kategori: 'Kantor', status: 'belum', dibuat: iso },
        { id: 't4', toko_id: 's_dewi', undangan_id: 'u_rina', nama: 'Keluarga Hartono', wa: '6281200000004', kategori: 'Keluarga', status: 'belum', dibuat: iso },
        { id: 't5', toko_id: 's_siti', undangan_id: 'u_nadia', nama: 'Rizky Pratama', wa: '6281200000005', kategori: 'Teman', status: 'terkirim', dibuat: iso },
        { id: 't6', toko_id: 's_siti', undangan_id: 'u_nadia', nama: 'Maya Anggraini', wa: '6281200000006', kategori: 'Keluarga', status: 'belum', dibuat: iso }
      ],
      rsvp: [
        { id: 'r1', toko_id: 's_dewi', undangan_id: 'u_rina', nama: 'Budi Santoso', kehadiran: 'hadir', jumlah: 2, ucapan: 'Barakallahu lakuma wa jama\'a bainakuma fii khair. Selamat menempuh hidup baru, Rina & Dimas!', waktu: ago(86400000 * 2), tamu_id: 't1' },
        { id: 'r2', toko_id: 's_dewi', undangan_id: 'u_rina', nama: 'Sinta Dewi', kehadiran: 'hadir', jumlah: 1, ucapan: 'Selamat ya! Semoga menjadi keluarga yang sakinah, mawaddah, warahmah. InsyaAllah hadir.', waktu: ago(86400000), tamu_id: 't2' },
        { id: 'r3', toko_id: 's_dewi', undangan_id: 'u_rina', nama: 'Pak RW', kehadiran: 'ragu', jumlah: 2, ucapan: 'Selamat, semoga lancar acaranya. Maaf kalau berhalangan.', waktu: ago(3600000 * 5), tamu_id: '' },
        { id: 'r4', toko_id: 's_siti', undangan_id: 'u_nadia', nama: 'Rizky Pratama', kehadiran: 'hadir', jumlah: 2, ucapan: 'Selamat menempuh hidup baru, Nadia & Fajar!', waktu: ago(86400000 * 2), tamu_id: 't5' }
      ],
      pesanan: [
        { id: 'p1', jenis: 'pesanan', toko_id: 's_dewi', toko: 'Dewi Invitation', toko_wa: '6281234567890', pelanggan_id: 'us_pel', nama: 'Fitri Handayani', wa: '6281300000001', email: 'fitri@email.com', paket: 'Undangan digital', tema: 'puri-mawar', harga: 135000, pesan: 'Mau pesan tema Puri Mawar untuk pernikahan bulan depan.', status: 'baru', waktu: ago(3600000 * 3) },
        { id: 'p2', jenis: 'pendaftaran', toko_id: '', toko: '', toko_wa: '', pelanggan_id: '', nama: 'Nur Aini', wa: '6281300000002', email: 'nuraini@contoh.com', paket: 'Aplikasi Usaha Undangan Digital', tema: '', harga: 197000, pesan: 'Kode promo: -', status: 'baru', waktu: ago(3600000 * 26) },
        { id: 'p3', jenis: 'pesanan', toko_id: 's_siti', toko: 'Siti Invite', toko_wa: '6281298765432', pelanggan_id: '', nama: 'Rizky Pratama', wa: '6281300000003', email: '', paket: 'Undangan digital', tema: 'puri-mawar', harga: 145000, pesan: 'Untuk akad bulan depan, mohon info pengerjaan.', status: 'baru', waktu: ago(3600000 * 9) },
        { id: 'p4', jenis: 'pesanan', toko_id: 's_dewi', toko: 'Dewi Invitation', toko_wa: '6281234567890', pelanggan_id: 'us_pel', nama: 'Fitri Handayani', wa: '6281300000001', email: 'fitri@email.com', paket: 'Undangan digital', tema: 'sakura', harga: 130000, pesan: 'Pesanan sebelumnya untuk acara lamaran.', status: 'selesai', waktu: ago(86400000 * 20) }
      ],
      statistik: {
        s_dewi: { kunjungan: 128, lihat_tema: 46, klik_pesan: 9 },
        s_siti: { kunjungan: 54, lihat_tema: 18, klik_pesan: 4 },
        global: { kunjungan: 210, lihat_tema: 65, klik_pesan: 12 }
      }
    };
    return d;
  }

  function load() {
    try {
      const raw = localStorage.getItem(DEMO_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && Array.isArray(d.toko) && Array.isArray(d.pengguna) && Array.isArray(d.undangan)) return d;
      }
    } catch (e) { /* rusak → seed ulang */ }
    const fresh = seed();
    save(fresh);
    return fresh;
  }
  function save(db) {
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); } catch (e) { console.warn('Gagal menyimpan mode demo', e); }
  }
  function wait(v) { return new Promise(function (r) { setTimeout(function () { r(v); }, 40); }); }
  function run(fn) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        try { resolve(fn()); } catch (e) { reject(e); }
      }, 40);
    });
  }

  function getToken() { try { return localStorage.getItem(SESI_KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(SESI_KEY, t); else localStorage.removeItem(SESI_KEY); } catch (e) { /* diblokir */ } }

  function userFromDb(db) {
    const token = getToken();
    if (!token) return null;
    const s = (db.sesi || []).find(function (x) { return x.token === token; });
    if (!s) return null;
    if (new Date(s.kedaluwarsa).getTime() < Date.now()) return null;
    const u = (db.pengguna || []).find(function (x) { return x.id === s.pengguna_id; });
    if (!u || u.status !== 'aktif') return null;
    return u;
  }
  function currentUserDemo() { try { return userFromDb(load()); } catch (e) { return null; } }
  function authDemo(roles) {
    const db = load();
    const token = getToken();
    if (!token) throw err('Silakan masuk terlebih dahulu.');
    const s = (db.sesi || []).find(function (x) { return x.token === token; });
    if (!s || new Date(s.kedaluwarsa).getTime() < Date.now()) {
      db.sesi = (db.sesi || []).filter(function (x) { return x !== s; });
      save(db);
      setToken('');
      throw err('Sesi berakhir. Silakan masuk kembali.');
    }
    const u = (db.pengguna || []).find(function (x) { return x.id === s.pengguna_id; });
    if (!u) throw err('Akun tidak ditemukan.');
    if (u.status !== 'aktif') throw err('Akun dinonaktifkan. Hubungi pemilik website.');
    if (roles && roles.indexOf(u.peran) < 0) throw err('Akun ini tidak punya akses untuk aksi tersebut.');
    return { db: db, user: u };
  }
  function findUndanganOwned(db, user, id) {
    const u = db.undangan.find(function (x) { return x.id === id; });
    if (!u) throw err('Undangan tidak ditemukan.');
    if (user.peran !== 'superadmin' && u.toko_id !== user.toko_id) throw err('Undangan ini milik toko lain.');
    return u;
  }
  function tokoById(db, id) { return db.toko.find(function (t) { return t.id === id; }) || null; }
  function tokoCounts(db, id) {
    return {
      undangan_terbit: db.undangan.filter(function (u) { return u.toko_id === id && u.status === 'terbit'; }).length,
      pengguna: db.pengguna.filter(function (p) { return p.toko_id === id && p.peran === 'admin'; }).length,
      pesanan_baru: db.pesanan.filter(function (p) { return p.toko_id === id && p.status === 'baru'; }).length
    };
  }
  function bucketStats(db, id) {
    return Object.assign({ kunjungan: 0, lihat_tema: 0, klik_pesan: 0 }, (db.statistik || {})[id] || {});
  }

  /* ================= MODE DEMO — AUTH ================= */
  function loginDemo(email, pass) {
    const db = load();
    const em = normEmail(email);
    const u = db.pengguna.find(function (x) { return normEmail(x.email) === em; });
    if (!u || !pass || String(u.pass || '') !== String(pass)) throw err('Email atau password salah.');
    if (u.status !== 'aktif') throw err('Akun dinonaktifkan. Hubungi pemilik website.');
    const token = 'ses_' + window.UI.uid('x');
    db.sesi = (db.sesi || []).filter(function (s) { return new Date(s.kedaluwarsa).getTime() > Date.now(); });
    db.sesi.push({ token: token, pengguna_id: u.id, dibuat: nowISO(), kedaluwarsa: new Date(Date.now() + HARI_SESI * 86400000).toISOString() });
    save(db);
    setToken(token);
    return { ok: true, token: token, pengguna: sanitize(u) };
  }
  function registerDemo(p) {
    p = p || {};
    const db = load();
    const nama = String(p.nama || '').trim();
    const email = normEmail(p.email);
    const wa = normWa(p.wa);
    if (nama.length < 2) throw err('Nama wajib diisi, minimal 2 huruf.');
    if (!validEmail(email)) throw err('Alamat email tidak valid.');
    if (wa && !validWa(wa)) throw err('Nomor WhatsApp tidak valid. Contoh: 081234567890.');
    if (String(p.password || '').length < 6) throw err('Password minimal 6 karakter.');
    if (db.pengguna.some(function (x) { return normEmail(x.email) === email; })) throw err('Email sudah terdaftar. Silakan masuk.');
    const u = {
      id: window.UI.uid('us'), nama: nama, email: email, wa: wa ? window.UI.normalizePhone(wa) : '',
      peran: 'pelanggan', toko_id: '', pass: String(p.password), status: 'aktif', dibuat: nowISO()
    };
    db.pengguna.push(u);
    save(db);
    return loginDemo(email, p.password);
  }
  function changePassDemo(lama, baru) {
    const a = authDemo();
    const { db, user } = a;
    if (String(user.pass || '') !== String(lama || '')) throw err('Password lama tidak cocok.');
    if (String(baru || '').length < 6) throw err('Password baru minimal 6 karakter.');
    user.pass = String(baru);
    save(db);
    return { ok: true };
  }

  /* ================= MODE DEMO — TOKO & PENGGUNA ================= */
  function getStoreDemo(slug) {
    const db = load();
    const u = userFromDb(db);
    let s;
    if (slug) s = db.toko.find(function (t) { return t.slug === slug || t.id === slug; });
    else if (u && u.peran === 'admin') s = tokoById(db, u.toko_id);
    else s = db.toko.filter(function (t) { return t.status === 'aktif'; })[0];
    if (!s) return null;
    const canSee = s.status === 'aktif' || (u && (u.peran === 'superadmin' || u.toko_id === s.id));
    return canSee ? clone(s) : null;
  }
  function saveStoreDemo(payload) {
    const a = authDemo(['admin', 'superadmin']);
    const db = a.db, user = a.user;
    const id = user.peran === 'admin' ? user.toko_id : (payload.toko_id || (db.toko[0] || {}).id);
    const i = db.toko.findIndex(function (t) { return t.id === id; });
    if (i < 0) throw err('Toko tidak ditemukan.');
    const merged = Object.assign({}, db.toko[i], payload);
    delete merged.toko_id;
    merged.id = db.toko[i].id;
    db.toko[i] = merged;
    save(db);
    return { ok: true, store: clone(merged) };
  }
  function saveTokoDemo(p) {
    const a = authDemo(['superadmin']);
    const db = a.db;
    const src = p || {};
    const nama = String(src.nama_toko || '').trim();
    const wa = normWa(src.wa);
    if (nama.length < 2) throw err('Nama toko wajib diisi, minimal 2 huruf.');
    if (!wa || !validWa(wa)) throw err('Nomor WhatsApp toko wajib diisi dengan benar. Contoh: 081234567890.');
    const slug = window.UI.slugify(src.slug || nama) || ('toko-' + Date.now());
    if (db.toko.some(function (t) { return t.slug === slug && t.id !== src.id; })) throw err('Slug toko sudah dipakai. Pilih alamat lain.');
    let t;
    if (src.id) {
      const i = db.toko.findIndex(function (x) { return x.id === src.id; });
      if (i < 0) throw err('Toko tidak ditemukan.');
      t = Object.assign({}, db.toko[i], src, {
        id: db.toko[i].id, slug: slug, nama_toko: nama, wa: window.UI.normalizePhone(wa),
        status: src.status === 'nonaktif' ? 'nonaktif' : 'aktif',
        harga_default: parseInt(src.harga_default, 10) || db.toko[i].harga_default || 0
      });
      db.toko[i] = t;
    } else {
      t = {
        id: window.UI.uid('s'), slug: slug, nama_toko: nama, tagline: String(src.tagline || '').trim(),
        wa: window.UI.normalizePhone(wa), kota: String(src.kota || '').trim(), rekening: String(src.rekening || '').trim(),
        harga_default: parseInt(src.harga_default, 10) || 0, harga_tema: {},
        status: src.status === 'nonaktif' ? 'nonaktif' : 'aktif', dibuat: nowISO()
      };
      db.toko.push(t);
    }
    delete t.toko_id;
    save(db);
    return { ok: true, toko: clone(t) };
  }
  function listTokoDemo() {
    const a = authDemo(['superadmin']);
    const db = a.db;
    return db.toko.slice().sort(function (x, y) { return String(x.nama_toko).localeCompare(String(y.nama_toko)); })
      .map(function (t) {
        const c = tokoCounts(db, t.id);
        return Object.assign(clone(t), c);
      });
  }
  function listTokoPublikDemo() {
    const db = load();
    return db.toko.filter(function (t) { return t.status === 'aktif'; }).map(function (t) {
      const c = tokoCounts(db, t.id);
      const latest = db.undangan.filter(function (u) { return u.toko_id === t.id && u.status === 'terbit'; })
        .sort(function (x, y) { return String(y.diubah).localeCompare(String(x.diubah)); })[0];
      return {
        id: t.id, slug: t.slug, nama_toko: t.nama_toko, tagline: t.tagline, kota: t.kota,
        wa: t.wa, harga_default: t.harga_default, undangan_terbit: c.undangan_terbit,
        tema: latest ? latest.tema : '', jenis: latest ? latest.jenis : ''
      };
    });
  }
  function listPenggunaDemo() {
    const a = authDemo(['superadmin']);
    const db = a.db;
    return db.pengguna.slice().sort(function (x, y) {
      const rank = { superadmin: 0, admin: 1, pelanggan: 2 };
      return (rank[x.peran] - rank[y.peran]) || String(x.nama).localeCompare(String(y.nama));
    }).map(function (u) {
      const c = sanitize(u);
      const t = u.toko_id ? tokoById(db, u.toko_id) : null;
      c.toko_nama = t ? t.nama_toko : '';
      return c;
    });
  }
  function savePenggunaDemo(p) {
    const a = authDemo(['superadmin']);
    const db = a.db, me = a.user;
    const src = p || {};
    const nama = String(src.nama || '').trim();
    const email = normEmail(src.email);
    const peran = PERAN.indexOf(src.peran) >= 0 ? src.peran : 'pelanggan';
    if (nama.length < 2) throw err('Nama wajib diisi, minimal 2 huruf.');
    if (!validEmail(email)) throw err('Alamat email tidak valid.');
    if (db.pengguna.some(function (x) { return normEmail(x.email) === email && x.id !== src.id; })) throw err('Email sudah dipakai pengguna lain.');
    let toko_id = '';
    if (peran === 'admin') {
      toko_id = src.toko_id || '';
      if (!tokoById(db, toko_id)) throw err('Pilih toko untuk admin ini.');
    }
    const wa = normWa(src.wa);
    if (wa && !validWa(wa)) throw err('Nomor WhatsApp tidak valid. Contoh: 081234567890.');
    let u;
    if (src.id) {
      const i = db.pengguna.findIndex(function (x) { return x.id === src.id; });
      if (i < 0) throw err('Pengguna tidak ditemukan.');
      if (src.id === me.id && (peran !== 'superadmin' || src.status === 'nonaktif')) throw err('Tidak bisa menurunkan atau menonaktifkan akun sendiri.');
      u = Object.assign({}, db.pengguna[i], {
        nama: nama, email: email, wa: wa ? window.UI.normalizePhone(wa) : '',
        peran: peran, toko_id: toko_id,
        status: src.status === 'nonaktif' ? 'nonaktif' : 'aktif'
      });
      if (src.password) {
        if (String(src.password).length < 6) throw err('Password minimal 6 karakter.');
        u.pass = String(src.password);
      }
      db.pengguna[i] = u;
    } else {
      if (String(src.password || '').length < 6) throw err('Password awal minimal 6 karakter.');
      u = {
        id: window.UI.uid('us'), nama: nama, email: email, wa: wa ? window.UI.normalizePhone(wa) : '',
        peran: peran, toko_id: toko_id, pass: String(src.password),
        status: src.status === 'nonaktif' ? 'nonaktif' : 'aktif', dibuat: nowISO()
      };
      db.pengguna.push(u);
    }
    if (u.status !== 'aktif') db.sesi = (db.sesi || []).filter(function (s) { return s.pengguna_id !== u.id; });
    save(db);
    const out = sanitize(u);
    const t = u.toko_id ? tokoById(db, u.toko_id) : null;
    out.toko_nama = t ? t.nama_toko : '';
    return { ok: true, pengguna: out };
  }
  function deletePenggunaDemo(id) {
    const a = authDemo(['superadmin']);
    const db = a.db, me = a.user;
    if (id === me.id) throw err('Tidak bisa menghapus akun sendiri.');
    const u = db.pengguna.find(function (x) { return x.id === id; });
    if (!u) throw err('Pengguna tidak ditemukan.');
    if (u.peran === 'superadmin' && db.pengguna.filter(function (x) { return x.peran === 'superadmin'; }).length <= 1) {
      throw err('Minimal harus ada satu superadmin.');
    }
    db.pengguna = db.pengguna.filter(function (x) { return x.id !== id; });
    db.sesi = (db.sesi || []).filter(function (s) { return s.pengguna_id !== id; });
    save(db);
    return { ok: true };
  }

  /* ================= MODE DEMO — UNDANGAN & TAMU ================= */
  function listUndanganDemo() {
    const a = authDemo(['admin', 'superadmin']);
    const db = a.db, user = a.user;
    const list = user.peran === 'superadmin' ? db.undangan : db.undangan.filter(function (u) { return u.toko_id === user.toko_id; });
    return clone(list).sort(function (x, y) { return String(y.diubah).localeCompare(String(x.diubah)); });
  }
  function getUndanganDemo(slug) {
    const db = load();
    const u = db.undangan.find(function (x) { return x.slug === slug || x.id === slug; });
    if (!u || u.status !== 'terbit') return null;
    const t = tokoById(db, u.toko_id);
    if (!t || t.status !== 'aktif') return null;
    const ucapan = db.rsvp.filter(function (r) { return r.undangan_id === u.id && r.ucapan; })
      .sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
    return { undangan: clone(u), ucapan: clone(ucapan), toko: { nama_toko: t.nama_toko, wa: t.wa, slug: t.slug } };
  }
  function saveUndanganDemo(u) {
    const a = authDemo(['admin', 'superadmin']);
    const db = a.db, user = a.user;
    const now = nowISO();
    const baseSlug = window.UI.slugify(u.slug || u.judul || 'undangan');
    const taken = function (slug, id) { return db.undangan.some(function (x) { return x.slug === slug && x.id !== id; }); };
    let slug = baseSlug;
    for (let n = 2; taken(slug, u.id); n++) slug = baseSlug + '-' + n;
    let saved;
    const idx = db.undangan.findIndex(function (x) { return x.id === u.id; });
    if (idx >= 0) {
      const own = findUndanganOwned(db, user, u.id);
      saved = Object.assign({}, own, u, { slug: slug, diubah: now });
      db.undangan[idx] = saved;
    } else {
      const toko_id = user.peran === 'admin' ? user.toko_id : (u.toko_id || (db.toko[0] || {}).id);
      if (!tokoById(db, toko_id)) throw err('Toko pemilik undangan tidak ditemukan.');
      saved = Object.assign({}, u, { id: u.id || window.UI.uid('u'), toko_id: toko_id, slug: slug, dibuat: now, diubah: now });
      db.undangan.push(saved);
    }
    save(db);
    return { ok: true, undangan: clone(saved) };
  }
  function deleteUndanganDemo(id) {
    const a = authDemo(['admin', 'superadmin']);
    const db = a.db;
    findUndanganOwned(db, a.user, id);
    db.undangan = db.undangan.filter(function (x) { return x.id !== id; });
    db.tamu = db.tamu.filter(function (x) { return x.undangan_id !== id; });
    db.rsvp = db.rsvp.filter(function (x) { return x.undangan_id !== id; });
    save(db);
    return { ok: true };
  }
  function listTamuDemo(undanganId) {
    const a = authDemo(['admin', 'superadmin']);
    findUndanganOwned(a.db, a.user, undanganId);
    return clone(a.db.tamu.filter(function (t) { return t.undangan_id === undanganId; }));
  }
  function addTamuDemo(tamu) {
    const a = authDemo(['admin', 'superadmin']);
    const db = a.db;
    const u = findUndanganOwned(db, a.user, tamu.undangan_id);
    const saved = Object.assign({ id: window.UI.uid('t'), status: 'belum', dibuat: nowISO() }, tamu, { toko_id: u.toko_id });
    db.tamu.push(saved);
    save(db);
    return { ok: true, tamu: clone(saved) };
  }
  function updateTamuDemo(tamu) {
    const a = authDemo(['admin', 'superadmin']);
    const db = a.db;
    const i = db.tamu.findIndex(function (t) { return t.id === tamu.id; });
    if (i < 0) throw err('Tamu tidak ditemukan.');
    const u = findUndanganOwned(db, a.user, db.tamu[i].undangan_id);
    const merged = Object.assign({}, db.tamu[i], tamu, { toko_id: u.toko_id });
    db.tamu[i] = merged;
    save(db);
    return { ok: true, tamu: clone(merged) };
  }
  function deleteTamuDemo(id) {
    const a = authDemo(['admin', 'superadmin']);
    const db = a.db;
    const t = db.tamu.find(function (x) { return x.id === id; });
    if (!t) return { ok: true };
    findUndanganOwned(db, a.user, t.undangan_id);
    db.tamu = db.tamu.filter(function (x) { return x.id !== id; });
    save(db);
    return { ok: true };
  }
  function listRsvpDemo(undanganId) {
    const a = authDemo(['admin', 'superadmin']);
    findUndanganOwned(a.db, a.user, undanganId);
    return clone(a.db.rsvp.filter(function (r) { return r.undangan_id === undanganId; })
      .sort(function (x, y) { return String(y.waktu).localeCompare(String(x.waktu)); }));
  }
  function kirimRsvpDemo(rsvp) {
    const db = load();
    const u = db.undangan.find(function (x) { return x.id === rsvp.undangan_id; });
    if (!u || u.status !== 'terbit') throw err('Undangan belum aktif.');
    const t = tokoById(db, u.toko_id);
    if (!t || t.status !== 'aktif') throw err('Toko undangan sedang tidak aktif.');
    const saved = Object.assign({ id: window.UI.uid('r'), waktu: nowISO() }, rsvp, { toko_id: u.toko_id });
    const i = db.rsvp.findIndex(function (r) { return r.undangan_id === saved.undangan_id && saved.tamu_id && r.tamu_id === saved.tamu_id; });
    if (i >= 0) db.rsvp[i] = Object.assign({}, db.rsvp[i], saved, { id: db.rsvp[i].id });
    else db.rsvp.push(saved);
    save(db);
    const ucapan = db.rsvp.filter(function (r) { return r.undangan_id === saved.undangan_id && r.ucapan; })
      .sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
    return { ok: true, rsvp: saved, ucapan: clone(ucapan) };
  }

  /* ================= MODE DEMO — PESANAN & STATISTIK ================= */
  function ownOrder(p, u) {
    if (!u || u.peran !== 'pelanggan') return false;
    if (p.pelanggan_id && p.pelanggan_id === u.id) return true;
    return normEmail(p.email) && normEmail(p.email) === normEmail(u.email);
  }
  function listPesananDemo() {
    const a = authDemo();
    const db = a.db, user = a.user;
    let list;
    if (user.peran === 'superadmin') list = db.pesanan.slice();
    else if (user.peran === 'admin') list = db.pesanan.filter(function (p) { return p.toko_id === user.toko_id; });
    else list = db.pesanan.filter(function (p) { return ownOrder(p, user); });
    return clone(list).sort(function (x, y) { return String(y.waktu).localeCompare(String(x.waktu)); });
  }
  function pesanDemo(order) {
    const db = load();
    const o = Object.assign({}, order || {});
    let t = null;
    if (o.toko_slug) t = db.toko.find(function (x) { return x.slug === o.toko_slug; });
    if (!t && o.toko) t = db.toko.find(function (x) { return x.nama_toko === o.toko; });
    if (!t) t = db.toko.filter(function (x) { return x.status === 'aktif'; })[0];
    if (!t || t.status !== 'aktif') throw err('Toko tidak ditemukan atau sedang nonaktif.');
    const user = userFromDb(db);
    const saved = Object.assign({}, o, {
      id: window.UI.uid('p'), jenis: 'pesanan', status: 'baru', waktu: nowISO(),
      toko_id: t.id, toko: t.nama_toko, toko_wa: t.wa, pelanggan_id: (user && user.peran === 'pelanggan') ? user.id : ''
    });
    delete saved.toko_slug;
    if (user && user.peran === 'pelanggan') {
      if (!saved.nama) saved.nama = user.nama;
      if (!saved.wa) saved.wa = user.wa;
      if (!saved.email) saved.email = user.email;
    }
    db.pesanan.push(saved);
    const st = db.statistik[t.id] || (db.statistik[t.id] = { kunjungan: 0, lihat_tema: 0, klik_pesan: 0 });
    st.klik_pesan = (st.klik_pesan || 0) + 1;
    save(db);
    return { ok: true, pesanan: clone(saved) };
  }
  function daftarDemo(lead) {
    const db = load();
    const user = userFromDb(db);
    const saved = Object.assign({ id: window.UI.uid('p'), jenis: 'pendaftaran', status: 'baru', waktu: nowISO() }, lead, {
      toko_id: '', toko: '', toko_wa: '',
      pelanggan_id: (user && user.peran === 'pelanggan') ? user.id : ''
    });
    db.pesanan.push(saved);
    save(db);
    return { ok: true, pesanan: clone(saved) };
  }
  function setPesananStatusDemo(id, status) {
    const a = authDemo();
    const db = a.db, user = a.user;
    if (STATUS_PESANAN.indexOf(status) < 0) throw err('Status pesanan tidak dikenal.');
    const p = db.pesanan.find(function (x) { return x.id === id; });
    if (!p) throw err('Pesanan tidak ditemukan.');
    if (user.peran === 'superadmin') { /* bebas */ }
    else if (user.peran === 'admin') {
      if (p.toko_id !== user.toko_id) throw err('Pesanan ini milik toko lain.');
    } else {
      if (!ownOrder(p, user)) throw err('Pesanan ini bukan milik akunmu.');
      if (status !== 'batal' || p.status !== 'baru') throw err('Pelanggan hanya bisa membatalkan pesanan yang masih baru.');
    }
    p.status = status;
    save(db);
    return { ok: true, pesanan: clone(p) };
  }
  function catatKunjunganDemo(key, slug) {
    const db = load();
    let bucket = 'global';
    if (slug) {
      const t = db.toko.find(function (x) { return x.slug === slug; });
      if (t) bucket = t.id;
    }
    const st = db.statistik[bucket] || (db.statistik[bucket] = { kunjungan: 0, lihat_tema: 0, klik_pesan: 0 });
    st[key] = (st[key] || 0) + 1;
    save(db);
    return { ok: true };
  }
  function getStatistikDemo() {
    const a = authDemo(['admin', 'superadmin']);
    const db = a.db, user = a.user;
    if (user.peran === 'admin') return bucketStats(db, user.toko_id);
    const total = { kunjungan: 0, lihat_tema: 0, klik_pesan: 0, per_toko: {} };
    Object.keys(db.statistik || {}).forEach(function (k) {
      const s = bucketStats(db, k);
      total.kunjungan += s.kunjungan || 0;
      total.lihat_tema += s.lihat_tema || 0;
      total.klik_pesan += s.klik_pesan || 0;
      if (k !== 'global') total.per_toko[k] = s;
    });
    return total;
  }

  /* ================= MODE LIVE (Apps Script) ================= */
  function jsonp(url) {
    return new Promise(function (resolve, reject) {
      const cb = 'cuanin_cb_' + Math.random().toString(36).slice(2);
      const s = document.createElement('script');
      const t = setTimeout(function () { cleanup(); reject(new Error('Koneksi ke Google Sheets terlalu lama.')); }, 15000);
      window[cb] = function (data) { cleanup(); resolve(data); };
      function cleanup() { clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } if (s.parentNode) s.parentNode.removeChild(s); }
      s.onerror = function () { cleanup(); reject(new Error('Gagal menghubungi Google Sheets.')); };
      s.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + cb;
      document.head.appendChild(s);
    });
  }

  function apiGet(action, params) {
    const q = new URLSearchParams(Object.assign({ action: action, token: getToken() }, params || {}));
    const url = CFG.API_URL + '?' + q.toString();
    return fetch(url, { method: 'GET', redirect: 'follow' }).then(function (res) {
      if (!res.ok) throw new Error('http');
      return res.json();
    }).then(function (data) {
      if (data && data.ok === false) { const e = new Error(data.error || 'Permintaan gagal'); e.app = true; throw e; }
      return data;
    }).catch(function (e) {
      if (e && e.app) throw e;
      return jsonp(url).then(function (data) {
        if (data && data.ok === false) throw new Error(data.error || 'Permintaan gagal');
        return data;
      });
    });
  }

  function apiPost(action, payload) {
    const body = Object.assign({ action: action, token: getToken(), kunci: CFG.API_KEY || '' }, payload || {});
    return fetch(CFG.API_URL, {
      method: 'POST', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (data) {
      if (data && data.ok === false) throw new Error(data.error || 'Gagal menyimpan data');
      return data;
    }).catch(function (e) {
      throw new Error(e.message === 'Failed to fetch' ? 'Tidak dapat terhubung ke Google Sheets. Periksa koneksi & URL Web App.' : e.message);
    });
  }

  /* ================= API PUBLIK ================= */
  const Api = {
    isDemo: function () { return !LIVE; },
    token: getToken,

    /* ---- akun & sesi ---- */
    login: function (email, password) {
      if (!LIVE) return run(function () { return loginDemo(email, password); });
      return apiPost('login', { email: email, password: password }).then(function (r) {
        setToken(r.token);
        return { ok: true, token: r.token, pengguna: r.pengguna };
      });
    },

    registerPelanggan: function (data) {
      if (!LIVE) return run(function () { return registerDemo(data); });
      return apiPost('registerPelanggan', data || {}).then(function (r) {
        setToken(r.token);
        return { ok: true, token: r.token, pengguna: r.pengguna };
      });
    },

    logout: function () {
      const done = function () { setToken(''); return { ok: true }; };
      if (!LIVE) return run(function () { const db = load(); db.sesi = (db.sesi || []).filter(function (s) { return s.token !== getToken(); }); save(db); return done(); });
      return apiPost('logout', {}).catch(function () { }).then(done);
    },

    me: function () {
      if (!LIVE) return run(function () { return sanitize(userFromDb(load())); });
      if (!getToken()) return Promise.resolve(null);
      return apiGet('me').then(function (r) { return r.pengguna ? sanitize(r.pengguna) : null; }).catch(function () { return null; });
    },

    ubahPassword: function (lama, baru) {
      if (!LIVE) return run(function () { return changePassDemo(lama, baru); });
      return apiPost('ubahPassword', { lama: lama, baru: baru });
    },

    /* ---- toko ---- */
    getStore: function (slug) {
      if (!LIVE) return run(function () { return getStoreDemo(slug); });
      return apiGet('store', slug ? { slug: slug } : {}).then(function (r) { return r.store || null; });
    },

    saveStore: function (store) {
      if (!LIVE) return run(function () { return saveStoreDemo(store); });
      return apiPost('saveStore', { store: store });
    },

    listToko: function () {
      if (!LIVE) return run(listTokoDemo);
      return apiGet('listToko').then(function (r) { return r.items || []; });
    },

    saveToko: function (toko) {
      if (!LIVE) return run(function () { return saveTokoDemo(toko); });
      return apiPost('saveToko', { toko: toko });
    },

    listTokoPublik: function () {
      if (!LIVE) return run(listTokoPublikDemo);
      return apiGet('listTokoPublik').then(function (r) { return r.items || []; });
    },

    /* ---- pengguna ---- */
    listPengguna: function () {
      if (!LIVE) return run(listPenggunaDemo);
      return apiGet('listPengguna').then(function (r) { return r.items || []; });
    },

    savePengguna: function (p) {
      if (!LIVE) return run(function () { return savePenggunaDemo(p); });
      return apiPost('savePengguna', { pengguna: p });
    },

    deletePengguna: function (id) {
      if (!LIVE) return run(function () { return deletePenggunaDemo(id); });
      return apiPost('deletePengguna', { id: id });
    },

    /* ---- undangan ---- */
    listUndangan: function () {
      if (!LIVE) return run(listUndanganDemo);
      return apiGet('listUndangan').then(function (r) { return r.items || []; });
    },

    getUndangan: function (slug) {
      if (!LIVE) return run(function () { return getUndanganDemo(slug); });
      return apiGet('getUndangan', { slug: slug }).then(function (r) {
        if (!r.undangan) return null;
        return { undangan: r.undangan, ucapan: r.ucapan || [], toko: r.toko || null };
      });
    },

    saveUndangan: function (u) {
      if (!LIVE) return run(function () { return saveUndanganDemo(u); });
      return apiPost('saveUndangan', { undangan: u });
    },

    deleteUndangan: function (id) {
      if (!LIVE) return run(function () { return deleteUndanganDemo(id); });
      return apiPost('deleteUndangan', { id: id });
    },

    /* ---- tamu & rsvp ---- */
    listTamu: function (undanganId) {
      if (!LIVE) return run(function () { return listTamuDemo(undanganId); });
      return apiGet('listTamu', { undangan: undanganId }).then(function (r) { return r.items || []; });
    },

    addTamu: function (tamu) {
      if (!LIVE) return run(function () { return addTamuDemo(tamu); });
      return apiPost('addTamu', { tamu: tamu }).then(function (r) { return r.tamu; });
    },

    updateTamu: function (tamu) {
      if (!LIVE) return run(function () { return updateTamuDemo(tamu); });
      return apiPost('updateTamu', { tamu: tamu });
    },

    deleteTamu: function (id) {
      if (!LIVE) return run(function () { return deleteTamuDemo(id); });
      return apiPost('deleteTamu', { id: id });
    },

    listRsvp: function (undanganId) {
      if (!LIVE) return run(function () { return listRsvpDemo(undanganId); });
      return apiGet('listRsvp', { undangan: undanganId }).then(function (r) { return r.items || []; });
    },

    kirimRsvp: function (rsvp) {
      if (!LIVE) return run(function () { return kirimRsvpDemo(rsvp); });
      return apiPost('kirimRsvp', { rsvp: rsvp });
    },

    /* ---- pesanan ---- */
    listPesanan: function () {
      if (!LIVE) return run(listPesananDemo);
      return apiGet('listPesanan').then(function (r) { return r.items || []; });
    },

    daftar: function (lead) {
      if (!LIVE) return run(function () { return daftarDemo(lead); });
      return apiPost('daftar', { lead: lead });
    },

    pesan: function (order) {
      if (!LIVE) return run(function () { return pesanDemo(order); });
      return apiPost('pesan', { order: order });
    },

    setPesananStatus: function (id, status) {
      if (!LIVE) return run(function () { return setPesananStatusDemo(id, status); });
      return apiPost('setPesananStatus', { id: id, status: status });
    },

    /* ---- statistik ---- */
    catatKunjungan: function (key, slug) {
      if (!LIVE) return run(function () { return catatKunjunganDemo(key, slug); });
      return apiPost('catatKunjungan', { key: key, toko: slug || '' });
    },

    getStatistik: function () {
      if (!LIVE) return run(getStatistikDemo);
      return apiGet('statistik').then(function (r) { return r.statistik || {}; });
    },

    resetDemo: function () {
      if (LIVE) return;
      try {
        localStorage.removeItem(DEMO_KEY);
        localStorage.removeItem(SESI_KEY);
      } catch (e) { /* diblokir */ }
      load();
    }
  };

  window.Api = Api;
  window.CUANIN_STATUS_PESANAN = STATUS_PESANAN;
})();
