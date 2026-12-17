/* ============================================================
   API — jembatan data ke Google Sheets (Apps Script) atau
   MODE DEMO (localStorage) bila CONFIG.API_URL masih kosong.
   ============================================================ */
(function () {
  const CFG = window.CUANIN_CONFIG;
  const LIVE = !!(CFG.API_URL && /^https?:\/\//.test(CFG.API_URL));
  const DEMO_KEY = 'cuanin_demo_v1';
  const DEMO = LIVE ? null : (window.CUANIN_DEMO = {});

  /* ================= MODE DEMO (localStorage) ================= */
  function nowISO() { return new Date().toISOString(); }

  function seed() {
    const T = window.Themes;
    const d1 = T.sampleData('nikah', 'sakura');
    const d2 = T.sampleData('aqiqah', 'gerbang-terakota');
    const tgl = d1.acara[0].tanggal;
    const d = {
      store: Object.assign({}, CFG.TOKO_DEFAULT, {
        harga_tema: { 'tirai-tulip': 149000, 'kaca-patri': 159000, 'sakura': 130000 }
      }),
      undangan: [
        {
          id: 'u_rina', slug: 'rina-dimas', jenis: 'nikah', tema: 'sakura',
          judul: 'The Wedding of Rina & Dimas', status: 'terbit', data: d1,
          dibuat: nowISO(), diubah: nowISO()
        },
        {
          id: 'u_arsyad', slug: 'aqiqah-arsyad', jenis: 'aqiqah', tema: 'gerbang-terakota',
          judul: 'Tasyakuran Aqiqah Arsyad', status: 'draft', data: d2,
          dibuat: nowISO(), diubah: nowISO()
        }
      ],
      tamu: [
        { id: 't1', undangan_id: 'u_rina', nama: 'Budi Santoso', wa: '6281200000001', kategori: 'Keluarga', status: 'terkirim', dibuat: nowISO() },
        { id: 't2', undangan_id: 'u_rina', nama: 'Sinta Dewi', wa: '6281200000002', kategori: 'Teman', status: 'terkirim', dibuat: nowISO() },
        { id: 't3', undangan_id: 'u_rina', nama: 'Andi Wijaya', wa: '6281200000003', kategori: 'Kantor', status: 'belum', dibuat: nowISO() },
        { id: 't4', undangan_id: 'u_rina', nama: 'Keluarga Hartono', wa: '6281200000004', kategori: 'Keluarga', status: 'belum', dibuat: nowISO() }
      ],
      rsvp: [
        { id: 'r1', undangan_id: 'u_rina', nama: 'Budi Santoso', kehadiran: 'hadir', jumlah: 2, ucapan: 'Barakallahu lakuma wa jama\'a bainakuma fii khair. Selamat menempuh hidup baru, Rina & Dimas!', waktu: new Date(Date.now() - 86400000 * 2).toISOString(), tamu_id: 't1' },
        { id: 'r2', undangan_id: 'u_rina', nama: 'Sinta Dewi', kehadiran: 'hadir', jumlah: 1, ucapan: 'Selamat ya! Semoga menjadi keluarga yang sakinah, mawaddah, warahmah. InsyaAllah hadir.', waktu: new Date(Date.now() - 86400000).toISOString(), tamu_id: 't2' },
        { id: 'r3', undangan_id: 'u_rina', nama: 'Pak RW', kehadiran: 'ragu', jumlah: 2, ucapan: 'Selamat, semoga lancar acaranya. Maaf kalau berhalangan.', waktu: new Date(Date.now() - 3600000 * 5).toISOString(), tamu_id: '' }
      ],
      pesanan: [
        { id: 'p1', jenis: 'pesanan', nama: 'Fitri Handayani', wa: '6281300000001', email: '', toko: 'Fitri Invite', paket: 'Aplikasi Usaha Undangan Digital', tema: 'puri-mawar', harga: 135000, pesan: 'Mau pesan tema Puri Mawar untuk pernikahan bulan depan.', status: 'baru', waktu: new Date(Date.now() - 3600000 * 3).toISOString() },
        { id: 'p2', jenis: 'pendaftaran', nama: 'Nur Aini', wa: '6281300000002', email: 'nuraini@contoh.com', toko: 'Aini Digital', paket: 'Aplikasi Usaha Undangan Digital', tema: '', harga: 197000, pesan: 'Kode promo: -', status: 'baru', waktu: new Date(Date.now() - 3600000 * 26).toISOString() }
      ],
      statistik: { kunjungan: 128, lihat_tema: 46, klik_pesan: 9 }
    };
    d.undangan[0].data.acara[0].tanggal = tgl;
    return d;
  }

  function load() {
    try {
      const raw = localStorage.getItem(DEMO_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.undangan) return d;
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
    const q = new URLSearchParams(Object.assign({ action: action }, params || {}));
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
    const body = Object.assign({ action: action, kunci: CFG.API_KEY || '' }, payload || {});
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

    getStore: function () {
      if (!LIVE) return wait(Object.assign({}, load().store));
      return apiGet('store').then(function (r) { return r.store || {}; });
    },

    saveStore: function (store) {
      if (!LIVE) { const db = load(); db.store = Object.assign({}, db.store, store); save(db); return wait({ ok: true, store: db.store }); }
      return apiPost('saveStore', { store: store });
    },

    listUndangan: function () {
      if (!LIVE) {
        const db = load();
        return wait(db.undangan.slice().sort(function (a, b) { return String(b.diubah).localeCompare(String(a.diubah)); }));
      }
      return apiGet('listUndangan').then(function (r) { return r.items || []; });
    },

    getUndangan: function (slug) {
      if (!LIVE) {
        const db = load();
        const u = db.undangan.find(function (x) { return x.slug === slug || x.id === slug; });
        if (!u) return wait(null);
        const ucapan = db.rsvp.filter(function (r) { return r.undangan_id === u.id && r.ucapan; })
          .sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
        return wait({ undangan: u, ucapan: ucapan });
      }
      return apiGet('getUndangan', { slug: slug }).then(function (r) {
        if (!r.undangan) return null;
        return { undangan: r.undangan, ucapan: r.ucapan || [] };
      });
    },

    saveUndangan: function (u) {
      if (!LIVE) {
        const db = load();
        const now = nowISO();
        let saved;
        const baseSlug = window.UI.slugify(u.slug || u.judul || 'undangan');
        const taken = function (slug, id) { return db.undangan.some(function (x) { return x.slug === slug && x.id !== id; }); };
        let slug = baseSlug;
        for (let n = 2; taken(slug, u.id); n++) slug = baseSlug + '-' + n;
        const idx = db.undangan.findIndex(function (x) { return x.id === u.id; });
        if (idx >= 0) {
          saved = Object.assign({}, db.undangan[idx], u, { slug: slug, diubah: now });
          db.undangan[idx] = saved;
        } else {
          saved = Object.assign({}, u, { id: u.id || window.UI.uid('u'), slug: slug, dibuat: now, diubah: now });
          db.undangan.push(saved);
        }
        save(db);
        return wait({ ok: true, undangan: saved });
      }
      return apiPost('saveUndangan', { undangan: u }).then(function (r) { return r.undangan; });
    },

    deleteUndangan: function (id) {
      if (!LIVE) {
        const db = load();
        db.undangan = db.undangan.filter(function (x) { return x.id !== id; });
        db.tamu = db.tamu.filter(function (x) { return x.undangan_id !== id; });
        db.rsvp = db.rsvp.filter(function (x) { return x.undangan_id !== id; });
        save(db);
        return wait({ ok: true });
      }
      return apiPost('deleteUndangan', { id: id });
    },

    listTamu: function (undanganId) {
      if (!LIVE) {
        const db = load();
        return wait(db.tamu.filter(function (t) { return t.undangan_id === undanganId; }));
      }
      return apiGet('listTamu', { undangan: undanganId }).then(function (r) { return r.items || []; });
    },

    addTamu: function (tamu) {
      if (!LIVE) {
        const db = load();
        const saved = Object.assign({ id: window.UI.uid('t'), status: 'belum', dibuat: nowISO() }, tamu);
        db.tamu.push(saved);
        save(db);
        return wait({ ok: true, tamu: saved });
      }
      return apiPost('addTamu', { tamu: tamu }).then(function (r) { return r.tamu; });
    },

    updateTamu: function (tamu) {
      if (!LIVE) {
        const db = load();
        const i = db.tamu.findIndex(function (t) { return t.id === tamu.id; });
        if (i >= 0) db.tamu[i] = Object.assign({}, db.tamu[i], tamu);
        save(db);
        return wait({ ok: true, tamu: i >= 0 ? db.tamu[i] : tamu });
      }
      return apiPost('updateTamu', { tamu: tamu });
    },

    deleteTamu: function (id) {
      if (!LIVE) {
        const db = load();
        db.tamu = db.tamu.filter(function (t) { return t.id !== id; });
        save(db);
        return wait({ ok: true });
      }
      return apiPost('deleteTamu', { id: id });
    },

    listRsvp: function (undanganId) {
      if (!LIVE) {
        const db = load();
        return wait(db.rsvp.filter(function (r) { return r.undangan_id === undanganId; })
          .sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); }));
      }
      return apiGet('listRsvp', { undangan: undanganId }).then(function (r) { return r.items || []; });
    },

    kirimRsvp: function (rsvp) {
      if (!LIVE) {
        const db = load();
        const saved = Object.assign({ id: window.UI.uid('r'), waktu: nowISO() }, rsvp);
        const i = db.rsvp.findIndex(function (r) { return r.undangan_id === saved.undangan_id && saved.tamu_id && r.tamu_id === saved.tamu_id; });
        if (i >= 0) db.rsvp[i] = Object.assign({}, db.rsvp[i], saved, { id: db.rsvp[i].id });
        else db.rsvp.push(saved);
        save(db);
        const ucapan = db.rsvp.filter(function (r) { return r.undangan_id === saved.undangan_id && r.ucapan; })
          .sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); });
        return wait({ ok: true, rsvp: saved, ucapan: ucapan });
      }
      return apiPost('kirimRsvp', { rsvp: rsvp });
    },

    listPesanan: function () {
      if (!LIVE) {
        const db = load();
        return wait(db.pesanan.slice().sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); }));
      }
      return apiGet('listPesanan').then(function (r) { return r.items || []; });
    },

    daftar: function (lead) {
      if (!LIVE) {
        const db = load();
        const saved = Object.assign({ id: window.UI.uid('p'), jenis: 'pendaftaran', status: 'baru', waktu: nowISO() }, lead);
        db.pesanan.push(saved);
        save(db);
        return wait({ ok: true, pesanan: saved });
      }
      return apiPost('daftar', { lead: lead });
    },

    pesan: function (order) {
      if (!LIVE) {
        const db = load();
        const saved = Object.assign({ id: window.UI.uid('p'), jenis: 'pesanan', status: 'baru', waktu: nowISO() }, order);
        db.pesanan.push(saved);
        db.statistik.klik_pesan = (db.statistik.klik_pesan || 0) + 1;
        save(db);
        return wait({ ok: true, pesanan: saved });
      }
      return apiPost('pesan', { order: order });
    },

    catatKunjungan: function (key) {
      if (!LIVE) {
        const db = load();
        db.statistik[key] = (db.statistik[key] || 0) + 1;
        save(db);
        return wait({ ok: true });
      }
      return apiPost('catatKunjungan', { key: key });
    },

    getStatistik: function () {
      if (!LIVE) return wait(Object.assign({}, load().statistik));
      return apiGet('statistik').then(function (r) { return r.statistik || {}; });
    },

    resetDemo: function () {
      if (LIVE) return;
      localStorage.removeItem(DEMO_KEY);
      load();
    }
  };

  window.Api = Api;
})();
