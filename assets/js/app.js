/* ============================================================
   APP — Panel penjual: dasbor, daftar undangan, editor 5 langkah
   dengan pratinjau langsung, tamu & RSVP, pesanan, pengaturan.
   ============================================================ */
(function () {
  const CFG = window.CUANIN_CONFIG;
  const T = window.Themes;
  const U = window.UI;
  const Api = window.Api;
  const esc = U.esc;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  const KATEGORI_TAMU = ['Keluarga', 'Teman', 'Kantor', 'Tetangga', 'Lainnya'];
  const TABS_BY_ROLE = {
    superadmin: ['dasbor', 'toko', 'pengguna', 'pesanan', 'pengaturan'],
    admin: ['dasbor', 'undangan', 'tamu', 'pesanan', 'pengaturan'],
    pelanggan: ['pesanan', 'akun']
  };
  const TAB_META = {
    dasbor: ['home', 'Dasbor'],
    toko: ['store', 'Toko'],
    pengguna: ['users', 'Pengguna'],
    undangan: ['mail', 'Undangan'],
    tamu: ['users', 'Tamu & RSVP'],
    pesanan: ['clipboard', 'Pesanan'],
    pengaturan: ['gear', 'Pengaturan'],
    akun: ['user', 'Akun']
  };
  const ROLE_LABEL = { superadmin: 'Pemilik Website', admin: 'Admin Toko', pelanggan: 'Pelanggan' };
  const STATUS_LABEL = { baru: 'Baru', diproses: 'Diproses', selesai: 'Selesai', batal: 'Dibatalkan' };
  const STEPS = [
    { n: 1, label: 'Tema & Jenis' },
    { n: 2, label: 'Data Utama' },
    { n: 3, label: 'Acara' },
    { n: 4, label: 'Pelengkap' },
    { n: 5, label: 'Terbitkan' }
  ];

  const state = {
    tab: 'dasbor',
    user: null,
    store: Object.assign({}, CFG.TOKO_DEFAULT),
    toko: [],
    pengguna: [],
    tokoEdit: null,
    penggunaEdit: null,
    undangan: [],
    tamu: [],
    rsvp: [],
    pesanan: [],
    stat: {},
    tamuUndanganId: '',
    tamuSearch: '',
    orderFilter: 'semua',
    orderToko: '',
    loading: true,
    editor: null,
    done: null,
    authMode: 'login'
  };

  let view = null;

  /* ================= UTILITAS ================= */
  function isoPlus(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function parseData(u) {
    let d = u && u.data;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = null; } }
    return d || {};
  }
  function normalizeUndangan(u) {
    const d = parseData(u);
    u.data = d;
    u.jenis = T.JENIS[u.jenis] ? u.jenis : (T.JENIS[d.jenis] ? d.jenis : 'nikah');
    u.tema = (u.tema && T.list.some(function (t) { return t.id === u.tema; })) ? u.tema : (d.tema || 'taman-nila');
    u.judul = u.judul || d.judul || 'Undangan Digital';
    d.jenis = u.jenis; d.tema = u.tema; d.judul = u.judul;
    return u;
  }
  function undanganById(id) {
    return state.undangan.find(function (u) { return u.id === id; }) || null;
  }
  function baseUrl() {
    return location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  }
  function linkUndangan(slug) {
    return baseUrl() + 'undangan.html?u=' + encodeURIComponent(slug || '');
  }
  function personalLink(u, nama) {
    return linkUndangan(u.slug) + '&kepada=' + encodeURIComponent(nama || '');
  }
  function initials(nama) {
    const p = String(nama || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return '?';
    return (p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase();
  }
  function fmtWa(w) {
    w = String(w || '');
    return /^62/.test(w) ? '0' + w.slice(2) : w;
  }
  function tglAcara(u) {
    const a = ((u.data && u.data.acara) || []).find(function (x) { return x && x.tanggal; });
    return a ? T.tanggalPendek(a.tanggal) : '';
  }
  function statusBadge(u) {
    return u.status === 'terbit'
      ? '<span class="badge badge--ok">Terbit</span>'
      : '<span class="badge">Draft</span>';
  }
  function setErr(input, msg) {
    const f = input.closest('.field'); if (!f) return;
    f.classList.add('has-err');
    const e = f.querySelector('.err'); if (e) e.textContent = msg;
  }
  function clearErr(input) {
    const f = input.closest('.field'); if (!f) return;
    f.classList.remove('has-err');
    const e = f.querySelector('.err'); if (e) e.textContent = '';
  }
  function twoStep(el, labelConfirm, fn) {
    if (el.getAttribute('data-confirm') === '1') { fn(); return; }
    el.setAttribute('data-confirm', '1');
    el.dataset.label = el.innerHTML;
    el.textContent = labelConfirm;
    setTimeout(function () {
      if (document.body.contains(el) && el.getAttribute('data-confirm') === '1') {
        el.removeAttribute('data-confirm');
        el.innerHTML = el.dataset.label;
      }
    }, 3200);
  }
  function setPath(root, path, val) {
    const ks = path.split('.');
    let o = root;
    for (let i = 0; i < ks.length - 1; i++) { o = o[ks[i]]; if (o == null) return; }
    o[ks[ks.length - 1]] = val;
  }
  function waTamuMsg(u, t) {
    const a0 = (u.data.acara || [])[0] || {};
    const tgl = T.tanggalPanjang(a0.tanggal);
    return 'Kepada Yth. ' + t.nama + '\n\n' +
      'Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di ' + (u.judul || 'acara kami') + (tgl ? ' pada ' + tgl : '') + '.\n\n' +
      'Detail acara & undangan dapat dibuka melalui tautan berikut:\n' + personalLink(u, t.nama) + '\n\n' +
      'Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir. Terima kasih.';
  }
  function orderWaMsg(p) {
    const nm = p.nama ? (', ' + p.nama) : '';
    if (p.jenis === 'pendaftaran') {
      return 'Halo' + nm + ', terima kasih sudah mendaftar ' + (p.paket || CFG.PAKET.nama) + ' di Cuanin. Berikut detail pembayaran & langkah selanjutnya:';
    }
    return 'Halo' + nm + ', terima kasih sudah memesan undangan digital' + (p.tema ? ' tema ' + p.tema : '') + (p.toko ? ' di ' + p.toko : '') + '. Boleh kirim data acaranya (nama, tanggal, tempat)?';
  }
  function orderWaPelanggan(p) {
    return 'Halo ' + (p.toko || 'admin') + ', saya ' + (p.nama || 'pelanggan') + ' yang memesan undangan digital' +
      (p.tema ? ' tema ' + temaNama(p.tema) : '') + '. Saya mau menanyakan status pesanan saya. Terima kasih.';
  }
  function allowedTabs() {
    return (state.user && TABS_BY_ROLE[state.user.peran]) || [];
  }
  function tabAllowed(t) { return allowedTabs().indexOf(t) >= 0; }
  function tokoUrl(slug) {
    return 'toko.html' + (slug ? '?toko=' + encodeURIComponent(slug) : '');
  }
  function tokoById(id) {
    return state.toko.find(function (t) { return t.id === id; }) || null;
  }
  function orderStatusBadge(status) {
    if (status === 'diproses') return '<span class="badge badge--info">Diproses</span>';
    if (status === 'selesai') return '<span class="badge badge--ok">Selesai</span>';
    if (status === 'batal') return '<span class="badge badge--danger">Dibatalkan</span>';
    return '<span class="badge badge--warn">Baru</span>';
  }
  function userName() { return state.user ? state.user.nama : ''; }
  function demoAccounts() {
    if (!Api.isDemo()) return [];
    return [
      { email: 'owner@cuanin.id', pass: 'owner123', label: 'Superadmin', hint: 'Pemilik website' },
      { email: 'dewi@cuanin.id', pass: 'dewi123', label: 'Admin Dewi', hint: 'Toko Dewi Invitation' },
      { email: 'siti@cuanin.id', pass: 'siti123', label: 'Admin Siti', hint: 'Toko Siti Invite' },
      { email: 'fitri@email.com', pass: 'fitri123', label: 'Pelanggan', hint: 'Pesanan saya' }
    ];
  }

  /* ================= DATA ================= */
  function loadData() {
    const role = state.user ? state.user.peran : '';
    if (role === 'pelanggan') {
      return Api.listPesanan().then(function (list) {
        state.pesanan = list || [];
      });
    }
    if (role === 'superadmin') {
      return Promise.all([Api.listToko(), Api.listPengguna(), Api.listUndangan(), Api.listPesanan(), Api.getStatistik()])
        .then(function (res) {
          state.toko = res[0] || [];
          state.pengguna = res[1] || [];
          state.undangan = (res[2] || []).map(normalizeUndangan);
          state.pesanan = res[3] || [];
          state.stat = res[4] || {};
        });
    }
    return Promise.all([Api.getStore(), Api.listUndangan(), Api.listPesanan(), Api.getStatistik()]).then(function (res) {
      state.store = Object.assign({}, CFG.TOKO_DEFAULT, res[0] || {});
      state.undangan = (res[1] || []).map(normalizeUndangan);
      state.pesanan = res[2] || [];
      state.stat = res[3] || {};
      return Promise.all(state.undangan.map(function (u) {
        return Promise.all([
          Api.listTamu(u.id).catch(function () { return []; }),
          Api.listRsvp(u.id).catch(function () { return []; })
        ]);
      }));
    }).then(function (pairs) {
      const tamu = [], rsvp = [];
      pairs.forEach(function (p) {
        (p[0] || []).forEach(function (t) { tamu.push(t); });
        (p[1] || []).forEach(function (r) { rsvp.push(r); });
      });
      state.tamu = tamu;
      state.rsvp = rsvp;
      if (!state.tamuUndanganId || !state.undangan.some(function (u) { return u.id === state.tamuUndanganId; })) {
        const first = state.undangan.find(function (u) { return u.status === 'terbit'; }) || state.undangan[0];
        state.tamuUndanganId = first ? first.id : '';
      }
    });
  }
  function refresh(renderAfter) {
    return loadData().then(function () {
      state.loading = false;
      if (renderAfter !== false) render();
    }).catch(function (e) {
      state.loading = false;
      if (/Sesi berakhir|Silakan masuk/i.test(e.message || '')) {
        state.user = null;
        render();
        return;
      }
      U.toast('Gagal memuat data: ' + e.message, 'err');
      if (renderAfter !== false && !state.editor && !state.done) render();
    });
  }

  /* ================= RENDER UMUM ================= */
  function renderTabs() {
    const tabs = allowedTabs();
    const nav = $('#appTabs');
    if (nav) {
      nav.innerHTML = tabs.map(function (t) {
        const m = TAB_META[t] || ['home', t];
        const label = (t === 'pesanan' && state.user && state.user.peran === 'pelanggan') ? 'Pesanan Saya' : m[1];
        const dot = t === 'pesanan' ? ' <span class="app-tab__dot"></span>' : '';
        return '<button class="app-tab' + (!state.editor && !state.done && state.tab === t ? ' is-active' : '') + '" type="button" data-nav="' + t + '">' + U.icon(m[0], 16) + ' ' + esc(label) + dot + '</button>';
      }).join('');
    }
    const tabP = $('#appTabs [data-nav="pesanan"]');
    if (tabP) tabP.classList.toggle('has-alert', state.pesanan.some(function (p) { return p.status === 'baru'; }));
    const badge = $('#demoBadge'); if (badge) badge.hidden = !Api.isDemo();

    const isAuth = !!state.user;
    const appbar = $('.appbar'); if (appbar) appbar.hidden = !isAuth;
    const topToko = $('#topTokoBtn'), topTokoLabel = $('#topTokoLabel');
    const newBtn = $('#topNewBtn');
    const userChip = $('#userChip'), logoutBtn = $('#logoutBtn');
    if (topToko) topToko.hidden = !isAuth;
    if (newBtn) newBtn.hidden = !isAuth || state.user.peran !== 'admin' || !!state.editor || !!state.done;
    if (userChip) userChip.hidden = !isAuth;
    if (logoutBtn) logoutBtn.hidden = !isAuth;

    const chip = $('#storeChip');
    if (!isAuth) {
      if (chip) { chip.textContent = 'Panel Penjual'; chip.title = ''; }
      return;
    }
    const role = state.user.peran;
    if (chip) {
      chip.textContent = role === 'admin' ? (state.store.nama_toko || 'Panel Toko') : role === 'superadmin' ? 'Semua Toko' : 'Pelanggan';
      chip.title = role === 'admin' && state.store.slug ? 'toko.html?toko=' + state.store.slug : '';
    }
    if (topToko && topTokoLabel) {
      if (role === 'admin') { topToko.href = tokoUrl(state.store.slug); topToko.target = '_blank'; topTokoLabel.textContent = 'Lihat Toko'; }
      else { topToko.href = 'portal.html'; topToko.target = '_blank'; topTokoLabel.textContent = 'Portal Toko'; }
    }
    if (userChip) {
      const ava = $('#userAva'), nm = $('#userName'), rl = $('#userRole');
      if (ava) ava.textContent = initials(state.user.nama);
      if (nm) nm.textContent = state.user.nama;
      if (rl) rl.textContent = ROLE_LABEL[role] || role;
      userChip.setAttribute('data-nav', role === 'pelanggan' ? 'akun' : 'pengaturan');
    }
  }

  function render() {
    if (!state.user) {
      state.editor = null;
      state.done = null;
      state.loading = false;
      renderTabs();
      view.innerHTML = renderAuth();
      U.hydrateIcons(view);
      bindAuth();
      return;
    }
    renderTabs();
    if (state.done) {
      view.innerHTML = doneHTML(state.done);
      U.hydrateIcons(view);
      return;
    }
    if (state.editor) { renderEditor(); return; }
    if (!tabAllowed(state.tab)) state.tab = allowedTabs()[0] || 'dasbor';
    const role = state.user.peran;
    let html = '';
    if (state.tab === 'dasbor') html = role === 'superadmin' ? renderDasborOwner() : renderDasbor();
    else if (state.tab === 'toko') html = renderTokoAdmin();
    else if (state.tab === 'pengguna') html = renderPengguna();
    else if (state.tab === 'undangan') html = renderUndangan();
    else if (state.tab === 'tamu') html = renderTamu();
    else if (state.tab === 'pesanan') html = role === 'pelanggan' ? renderPesananSaya() : renderPesanan();
    else if (state.tab === 'akun') html = renderAkun();
    else html = renderPengaturan();
    view.innerHTML = html;
    U.hydrateIcons(view);
    if (state.tab === 'tamu' && !state.loading) bindTamuForm();
    if (state.tab === 'pengaturan' && !state.loading) bindPengaturan();
    if (state.tab === 'akun' && !state.loading) bindAkun();
    if (state.tab === 'toko' && !state.loading) bindTokoForm();
    if (state.tab === 'pengguna' && !state.loading) bindPenggunaForm();
  }

  function statCard(ico, num, lbl) {
    return '<div class="stat-card"><div class="stat-card__ico">' + U.icon(ico, 19) + '</div>' +
      '<div><div class="stat-card__num">' + esc(num) + '</div><div class="stat-card__lbl">' + esc(lbl) + '</div></div></div>';
  }
  function emptyBlock(ico, title, text, cta) {
    return '<div class="empty"><div class="empty__ico">' + U.icon(ico, 24) + '</div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (cta || '') + '</div>';
  }
  function rowIcon(ico, label, val) {
    return '<div class="list-row"><div class="list-row__ava row-ico">' + U.icon(ico, 15) + '</div>' +
      '<div class="list-row__main"><div class="list-row__sub" style="margin:0;font-size:13.5px">' + esc(label) + '</div></div>' +
      '<b style="font-family:var(--font-display)">' + esc(val) + '</b></div>';
  }

  /* ================= LOGIN & DAFTAR ================= */
  function authError(msg) {
    const el = $('#authErr');
    if (el) { el.hidden = !msg; el.textContent = msg || ''; }
  }
  function renderAuth() {
    const login = state.authMode !== 'register';
    const demo = login ? demoAccounts() : [];
    const chips = demo.length ? '<div class="auth__demo"><div class="auth__demo-title">Akun demo siap pakai</div><div class="auth__demo-chips">' +
      demo.map(function (a) {
        return '<button type="button" class="auth-chip" data-demo-email="' + esc(a.email) + '" data-demo-pass="' + esc(a.pass) + '">' +
          '<b>' + esc(a.label) + '</b><span>' + esc(a.hint) + '</span></button>';
      }).join('') + '</div><p class="auth__demo-note">Password demo: owner123 · dewi123 · siti123 · fitri123</p></div>' : '';
    const fields = login
      ? '<div class="field" data-f="email"><label for="authEmail">Email</label><input class="input" id="authEmail" type="email" autocomplete="email" placeholder="nama@email.com"><p class="err"></p></div>' +
        '<div class="field" data-f="password"><label for="authPass">Password</label><input class="input" id="authPass" type="password" autocomplete="current-password" placeholder="Password akun"><p class="err"></p></div>'
      : '<div class="field" data-f="nama"><label for="regNama">Nama lengkap</label><input class="input" id="regNama" type="text" maxlength="60" autocomplete="name" placeholder="Contoh: Fitri Handayani"><p class="err"></p></div>' +
        '<div class="field" data-f="email"><label for="authEmail">Email</label><input class="input" id="authEmail" type="email" autocomplete="email" placeholder="nama@email.com"><p class="err"></p></div>' +
        '<div class="field" data-f="wa"><label for="regWa">No. WhatsApp <span class="opt">(opsional)</span></label><input class="input" id="regWa" type="tel" inputmode="numeric" maxlength="18" placeholder="0812xxxx" autocomplete="tel"><p class="err"></p></div>' +
        '<div class="field" data-f="password"><label for="authPass">Password</label><input class="input" id="authPass" type="password" autocomplete="new-password" placeholder="Minimal 6 karakter"><p class="err"></p></div>';
    return '<div class="auth"><div class="auth__card">' +
      '<div class="auth__head">' +
        '<span class="auth__mark">' + U.icon('store', 22) + '</span>' +
        '<h1>' + (login ? 'Masuk ke Cuanin' : 'Buat akun pelanggan') + '</h1>' +
        '<p>' + (login ? 'Kelola toko undanganmu, atau pantau pesanan yang sudah kamu buat.' : 'Akun pelanggan gratis untuk melihat status pesanan undanganmu.') + '</p>' +
      '</div>' +
      '<form id="authForm" novalidate>' + fields +
        '<p class="auth__err" id="authErr" hidden></p>' +
        '<button class="btn btn--primary auth__submit" type="submit">' + (login ? 'Masuk' : 'Daftar &amp; Masuk') + '</button>' +
      '</form>' +
      '<div class="auth__switch">' + (login
        ? 'Belum punya akun? <button type="button" data-auth="register">Daftar sebagai pelanggan</button>'
        : 'Sudah punya akun? <button type="button" data-auth="login">Masuk di sini</button>') + '</div>' +
      chips +
      (login && !demo.length ? '<p class="auth__demo-note">Akun admin toko dikelola pemilik website. Hubungi admin Cuanin bila lupa password.</p>' : '') +
      '</div></div>';
  }
  function bindAuth() {
    const form = $('#authForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const login = state.authMode !== 'register';
      const emailI = $('#authEmail'), passI = $('#authPass');
      const namaI = $('#regNama'), waI = $('#regWa');
      clearErr(emailI); clearErr(passI);
      if (namaI) clearErr(namaI);
      if (waI) clearErr(waI);
      authError('');
      const email = emailI.value.trim();
      const pass = passI.value;
      let ok = true;
      if (!email) { setErr(emailI, 'Email wajib diisi.'); ok = false; }
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setErr(emailI, 'Format email belum benar. Contoh: nama@email.com.'); ok = false; }
      if (!login) {
        if (namaI.value.trim().length < 2) { setErr(namaI, 'Nama wajib diisi, minimal 2 huruf.'); ok = false; }
        const waRaw = waI.value.replace(/[\s\-().]/g, '');
        if (waRaw && !/^(08|628|8)\d{7,13}$/.test(waRaw)) { setErr(waI, 'Nomor WhatsApp tidak valid. Contoh: 081234567890.'); ok = false; }
      }
      if (!pass) { setErr(passI, 'Password wajib diisi.'); ok = false; }
      else if (!login && pass.length < 6) { setErr(passI, 'Password minimal 6 karakter.'); ok = false; }
      if (!ok) {
        const bad = form.querySelector('.field.has-err .input');
        if (bad) bad.focus();
        return;
      }
      const btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = 'Memproses…'; }
      const call = login
        ? Api.login(email, pass)
        : Api.registerPelanggan({ nama: namaI.value.trim(), email: email, wa: waI.value.replace(/[\s\-().]/g, ''), password: pass });
      call.then(function (r) {
        state.user = r.pengguna;
        state.authMode = 'login';
        state.tab = allowedTabs()[0] || 'dasbor';
        return refresh();
      }).then(function () {
        U.toast('Selamat datang, ' + state.user.nama);
        const h = (location.hash || '').replace('#', '');
        if (tabAllowed(h) && h !== state.tab) { state.tab = h; render(); }
        window.scrollTo({ top: 0 });
      }).catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = login ? 'Masuk' : 'Daftar & Masuk'; }
        authError(err.message || 'Gagal masuk. Coba lagi.');
      });
    });
  }
  function logout() {
    Api.logout().catch(function () { }).then(function () {
      state.user = null;
      state.editor = null;
      state.done = null;
      state.store = Object.assign({}, CFG.TOKO_DEFAULT);
      state.toko = []; state.pengguna = []; state.undangan = []; state.tamu = []; state.rsvp = []; state.pesanan = [];
      state.stat = {}; state.tokoEdit = null; state.penggunaEdit = null;
      state.tab = 'dasbor'; state.authMode = 'login';
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file:// */ }
      render();
      window.scrollTo({ top: 0 });
      U.toast('Berhasil keluar');
    });
  }

  /* ================= DASBOR ================= */
  function renderDasbor() {
    const terbit = state.undangan.filter(function (u) { return u.status === 'terbit'; });
    const draft = state.undangan.length - terbit.length;
    const hadir = state.rsvp.filter(function (r) { return r.kehadiran === 'hadir'; });
    const jiwa = hadir.reduce(function (a, r) { return a + (parseInt(r.jumlah, 10) || 1); }, 0);
    const s = state.store;
    const kuota = CFG.PAKET.kuota || 30;
    const pakai = terbit.length;
    const pct = Math.min(100, Math.round(pakai / kuota * 100));
    const biaya = CFG.PAKET.biayaKuota || 15000;

    const recentU = state.undangan.slice().sort(function (a, b) {
      return String(b.diubah || '').localeCompare(String(a.diubah || ''));
    }).slice(0, 5);
    const rowsU = recentU.map(function (u) {
      const th = T.byId(u.tema), jd = T.JENIS[u.jenis] || T.JENIS.nikah;
      return '<div class="list-row">' +
        '<a class="list-row__thumb" href="' + esc(linkUndangan(u.slug)) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' + thumbHTML(u) + '</a>' +
        '<div class="list-row__main"><div class="list-row__title"><span class="list-row__name">' + esc(u.judul) + '</span> ' + statusBadge(u) + '</div>' +
        '<div class="list-row__sub">' + esc(jd.label) + ' · ' + esc(th.nama) + ' · ' + esc(tglAcara(u) || 'tanggal belum diisi') + '</div></div>' +
        '<button class="btn btn--ghost btn--xs" type="button" data-act="edit" data-id="' + esc(u.id) + '">Edit</button></div>';
    }).join('');

    const rowsP = state.pesanan.slice(0, 4).map(function (p) {
      const isDaftar = p.jenis === 'pendaftaran';
      const sub = isDaftar ? (p.paket || CFG.PAKET.nama) : ((p.tema ? 'Tema ' + temaNama(p.tema) + ' · ' : '') + (p.toko || 'Toko'));
      return '<div class="list-row"><div class="list-row__ava">' + esc(initials(p.nama)) + '</div>' +
        '<div class="list-row__main"><div class="list-row__title"><span class="list-row__name">' + esc(p.nama || 'Tanpa nama') + '</span> <span class="badge ' + (isDaftar ? 'badge--ok' : 'badge--warn') + '">' + (isDaftar ? 'Pendaftaran' : 'Pesanan') + '</span></div>' +
        '<div class="list-row__sub">' + esc(sub) + '</div></div>' +
        '<span class="list-row__time">' + esc(U.relativeTime(p.waktu)) + '</span></div>';
    }).join('');

    return '<div class="app-head"><div>' +
      '<h1 class="app-title">Halo, ' + esc(s.nama_toko || 'Kak') + '</h1>' +
      '<p class="app-sub">Ini ringkasan usaha undangan digitalmu hari ini.</p></div>' +
      '<div class="app-head__actions">' +
      '<button class="btn btn--primary" type="button" data-act="new">' + U.icon('plus', 16) + ' Buat Undangan</button>' +
      '<a class="btn btn--ghost" href="' + esc(tokoUrl(s.slug)) + '" target="_blank" rel="noopener">' + U.icon('eye', 16) + ' Lihat Toko</a>' +
      '</div></div>' +

      (Api.isDemo() ? '<div class="demo-strip">' + U.icon('spark', 16) + '<span><b>Mode demo aktif.</b> Semua data tersimpan di browser ini (localStorage). Hubungkan Google Sheets lewat <b>API_URL</b> di <b>assets/js/config.js</b> untuk pemakaian nyata.</span></div>' : '') +

      '<div class="stat-grid">' +
        statCard('mail', terbit.length, 'undangan terbit' + (draft ? ' · ' + draft + ' draft' : '')) +
        statCard('users', state.tamu.length, 'tamu diundang') +
        statCard('check', hadir.length, 'konfirmasi hadir · ' + jiwa + ' orang') +
        statCard('chart', state.stat.kunjungan || 0, 'kunjungan ke toko online') +
      '</div>' +

      '<div class="dash-grid">' +
        '<div class="panel-stack">' +
          '<div class="panel"><div class="panel__head"><div class="panel__title">Undangan terbaru</div>' +
            '<button class="panel__link" type="button" data-nav="undangan">Lihat semua ' + U.icon('arrow', 13) + '</button></div>' +
            '<div class="panel__body">' + (rowsU || emptyBlock('mail', 'Belum ada undangan',
              'Mulai buat undangan pertamamu — pilih tema, isi data, lalu terbitkan dalam hitungan menit.',
              '<button class="btn btn--primary btn--sm" type="button" data-act="new">' + U.icon('plus', 15) + ' Buat Undangan</button>')) + '</div></div>' +

          '<div class="panel"><div class="panel__head"><div class="panel__title">Pesanan &amp; pendaftar terbaru</div>' +
            '<button class="panel__link" type="button" data-nav="pesanan">Lihat semua ' + U.icon('arrow', 13) + '</button></div>' +
            '<div class="panel__body">' + (rowsP || emptyBlock('clipboard', 'Belum ada pesanan',
              'Pesanan dari toko online dan pendaftaran paket akan tampil di sini.')) + '</div></div>' +
        '</div>' +

        '<div class="panel-stack">' +
          '<div class="panel"><div class="panel__head"><div class="panel__title">Aksi cepat</div></div>' +
            '<div class="panel__body"><div class="quick-grid">' +
              '<button class="quick" type="button" data-act="new"><span class="quick__ico">' + U.icon('plus', 17) + '</span>Buat undangan baru</button>' +
              '<button class="quick" type="button" data-nav="tamu"><span class="quick__ico">' + U.icon('users', 17) + '</span>Kelola tamu &amp; RSVP</button>' +
              '<a class="quick" href="' + esc(tokoUrl(s.slug)) + '" target="_blank" rel="noopener"><span class="quick__ico">' + U.icon('store', 17) + '</span>Buka toko online</a>' +
              '<button class="quick" type="button" data-nav="pengaturan"><span class="quick__ico">' + U.icon('gear', 17) + '</span>Pengaturan toko</button>' +
            '</div></div></div>' +

          '<div class="panel"><div class="panel__head"><div class="panel__title">Aktivitas toko</div></div>' +
            '<div class="panel__body">' +
              rowIcon('eye', 'Kunjungan ke toko', state.stat.kunjungan || 0) +
              rowIcon('image', 'Lihat contoh tema', state.stat.lihat_tema || 0) +
              rowIcon('wa', 'Klik pesan WhatsApp', state.stat.klik_pesan || 0) +
            '</div></div>' +

          '<div class="panel"><div class="panel__head"><div class="panel__title">Kuota undangan</div></div>' +
            '<div class="panel__body">' +
              '<div class="list-row__sub" style="margin-bottom:8px"><b>' + pakai + '</b> dari ' + kuota + ' kuota terpakai</div>' +
              '<div class="progress"><span style="width:' + pct + '%"></span></div>' +
              '<p class="list-row__sub" style="margin-top:8px;white-space:normal">' +
                (pakai >= kuota
                  ? 'Kuota habis — undangan berikutnya Rp' + biaya.toLocaleString('id-ID') + ' / undangan.'
                  : 'Sisa kuota ' + (kuota - pakai) + ' undangan. Berikutnya Rp' + biaya.toLocaleString('id-ID') + ' / undangan.') +
              '</p></div></div>' +
        '</div>' +
      '</div>';
  }

  function temaNama(id) {
    return T.list.some(function (t) { return t.id === id; }) ? T.byId(id).nama : (id || '—');
  }

  /* ================= DASBOR PEMILIK ================= */
  function renderDasborOwner() {
    const aktif = state.toko.filter(function (t) { return t.status === 'aktif'; }).length;
    const terbit = state.undangan.filter(function (u) { return u.status === 'terbit'; }).length;
    const baru = state.pesanan.filter(function (p) { return p.status === 'baru'; });
    const roleCount = function (r) { return state.pengguna.filter(function (p) { return p.peran === r; }).length; };

    const tokoRows = state.toko.slice(0, 5).map(function (t) {
      return '<div class="list-row">' +
        '<div class="list-row__ava">' + esc(initials(t.nama_toko)) + '</div>' +
        '<div class="list-row__main"><div class="list-row__title"><span class="list-row__name">' + esc(t.nama_toko) + '</span> ' +
          (t.status === 'aktif' ? '<span class="badge badge--ok">Aktif</span>' : '<span class="badge badge--danger">Nonaktif</span>') + '</div>' +
        '<div class="list-row__sub">' + (t.undangan_terbit || 0) + ' undangan terbit · ' + (t.pesanan_baru || 0) + ' pesanan baru</div></div>' +
        '<button class="btn btn--ghost btn--xs" type="button" data-act="toko-edit" data-id="' + esc(t.id) + '">Kelola</button></div>';
    }).join('');

    const pesananRows = baru.slice(0, 4).map(function (p) {
      const isDaftar = p.jenis === 'pendaftaran';
      return '<div class="list-row"><div class="list-row__ava">' + esc(initials(p.nama)) + '</div>' +
        '<div class="list-row__main"><div class="list-row__title"><span class="list-row__name">' + esc(p.nama || 'Tanpa nama') + '</span> ' +
          orderStatusBadge(p.status) + '</div>' +
        '<div class="list-row__sub">' + esc(isDaftar ? 'Pendaftaran paket' : (p.toko || 'Toko')) + ' · ' + esc(U.relativeTime(p.waktu)) + '</div></div></div>';
    }).join('');

    return '<div class="app-head"><div>' +
      '<h1 class="app-title">Halo, ' + esc(state.user.nama) + '</h1>' +
      '<p class="app-sub">Ringkasan seluruh toko, pengguna, dan pesanan di Cuanin.</p></div>' +
      '<div class="app-head__actions">' +
      '<button class="btn btn--primary" type="button" data-act="toko-new">' + U.icon('plus', 16) + ' Tambah Toko</button>' +
      '<a class="btn btn--ghost" href="portal.html" target="_blank" rel="noopener">' + U.icon('eye', 16) + ' Buka Portal</a>' +
      '</div></div>' +

      (Api.isDemo() ? '<div class="demo-strip">' + U.icon('spark', 16) + '<span><b>Mode demo aktif.</b> Semua data tersimpan di browser ini. Akun demo: superadmin, 2 admin toko, dan 1 pelanggan.</span></div>' : '') +

      '<div class="stat-grid">' +
        statCard('store', aktif, 'toko aktif · ' + state.toko.length + ' total') +
        statCard('users', state.pengguna.length, 'akun pengguna') +
        statCard('mail', terbit, 'undangan terbit') +
        statCard('clipboard', baru.length, 'pesanan baru') +
      '</div>' +

      '<div class="dash-grid">' +
        '<div class="panel-stack">' +
          '<div class="panel"><div class="panel__head"><div class="panel__title">Daftar toko</div>' +
            '<button class="panel__link" type="button" data-nav="toko">Kelola semua ' + U.icon('arrow', 13) + '</button></div>' +
            '<div class="panel__body">' + (tokoRows || emptyBlock('store', 'Belum ada toko',
              'Tambahkan toko pertama, lalu buat akun admin untuk mengelolanya.', '')) + '</div></div>' +
          '<div class="panel"><div class="panel__head"><div class="panel__title">Pesanan baru</div>' +
            '<button class="panel__link" type="button" data-nav="pesanan">Lihat semua ' + U.icon('arrow', 13) + '</button></div>' +
            '<div class="panel__body">' + (pesananRows || emptyBlock('clipboard', 'Tidak ada pesanan baru',
              'Pesanan dari toko dan pendaftaran paket akan tampil di sini.', '')) + '</div></div>' +
        '</div>' +
        '<div class="panel-stack">' +
          '<div class="panel"><div class="panel__head"><div class="panel__title">Aksi cepat</div></div>' +
            '<div class="panel__body"><div class="quick-grid">' +
              '<button class="quick" type="button" data-act="toko-new"><span class="quick__ico">' + U.icon('store', 17) + '</span>Tambah toko baru</button>' +
              '<button class="quick" type="button" data-act="pengguna-new"><span class="quick__ico">' + U.icon('users', 17) + '</span>Tambah pengguna</button>' +
              '<a class="quick" href="portal.html" target="_blank" rel="noopener"><span class="quick__ico">' + U.icon('eye', 17) + '</span>Lihat portal publik</a>' +
              '<button class="quick" type="button" data-nav="pesanan"><span class="quick__ico">' + U.icon('clipboard', 17) + '</span>Kelola pesanan</button>' +
            '</div></div></div>' +
          '<div class="panel"><div class="panel__head"><div class="panel__title">Pengguna</div>' +
            '<button class="panel__link" type="button" data-nav="pengguna">Atur ' + U.icon('arrow', 13) + '</button></div>' +
            '<div class="panel__body">' +
              rowIcon('shield', 'Superadmin', roleCount('superadmin')) +
              rowIcon('store', 'Admin toko', roleCount('admin')) +
              rowIcon('user', 'Pelanggan', roleCount('pelanggan')) +
            '</div></div>' +
          '<div class="panel"><div class="panel__head"><div class="panel__title">Aktivitas pengunjung</div></div>' +
            '<div class="panel__body">' +
              rowIcon('eye', 'Kunjungan ke toko', state.stat.kunjungan || 0) +
              rowIcon('image', 'Lihat contoh tema', state.stat.lihat_tema || 0) +
              rowIcon('wa', 'Klik pesan WhatsApp', state.stat.klik_pesan || 0) +
            '</div></div>' +
        '</div>' +
      '</div>';
  }

  /* ================= KELOLA TOKO ================= */
  function tokoFormHTML(t) {
    return '<form id="tokoForm" class="toko-form" novalidate>' +
      '<div class="field-row">' +
        '<div class="field" data-f="tkNama"><label for="tkNama">Nama toko</label><input class="input" id="tkNama" type="text" maxlength="50" value="' + esc(t.nama_toko || '') + '" placeholder="Contoh: Dewi Invitation" autocomplete="off"><p class="err"></p></div>' +
        '<div class="field" data-f="tkSlug"><label for="tkSlug">Alamat toko</label>' +
          '<div class="slug-row"><span class="slug-row__prefix">toko.html?toko=</span><input id="tkSlug" type="text" maxlength="50" value="' + esc(t.slug || '') + '" placeholder="nama-toko" autocomplete="off" spellcheck="false"></div>' +
          '<p class="hint">Kosongkan untuk dibuat otomatis dari nama toko.</p><p class="err"></p></div>' +
      '</div>' +
      '<div class="field-row">' +
        '<div class="field" data-f="tkWa"><label for="tkWa">No. WhatsApp toko</label><input class="input" id="tkWa" type="tel" inputmode="numeric" maxlength="18" value="' + esc(t.wa || '') + '" placeholder="0812xxxx" autocomplete="off"><p class="err"></p></div>' +
        '<div class="field"><label for="tkKota">Kota</label><input class="input" id="tkKota" type="text" maxlength="40" value="' + esc(t.kota || '') + '" placeholder="Yogyakarta"></div>' +
      '</div>' +
      '<div class="field"><label for="tkTagline">Tagline <span class="opt">(opsional)</span></label><input class="input" id="tkTagline" type="text" maxlength="90" value="' + esc(t.tagline || '') + '" placeholder="Undangan digital elegan, jadi dalam sehari."></div>' +
      '<div class="field-row">' +
        '<div class="field"><label for="tkRek">Rekening pembayaran</label><input class="input" id="tkRek" type="text" maxlength="90" value="' + esc(t.rekening || '') + '" placeholder="BCA 1234567890 a.n. Nama Pemilik"></div>' +
        '<div class="field"><label for="tkHarga">Harga default undangan</label><input class="input" id="tkHarga" type="text" inputmode="numeric" maxlength="12" value="' + (parseInt(t.harga_default, 10) ? parseInt(t.harga_default, 10).toLocaleString('id-ID') : '') + '" placeholder="125.000"></div>' +
      '</div>' +
      '<div class="field"><label for="tkStatus">Status toko</label><select class="select" id="tkStatus">' +
        '<option value="aktif"' + (t.status !== 'nonaktif' ? ' selected' : '') + '>Aktif — tampil di portal & undangan bisa dibuka</option>' +
        '<option value="nonaktif"' + (t.status === 'nonaktif' ? ' selected' : '') + '>Nonaktif — sembunyikan toko dari publik</option>' +
      '</select></div>' +
      '<div class="toko-form__actions">' +
        '<button class="btn btn--primary" type="submit">' + U.icon('check', 16) + ' Simpan Toko</button>' +
        '<button class="btn btn--ghost" type="button" data-act="toko-cancel">Batal</button>' +
      '</div></form>';
  }

  function renderTokoAdmin() {
    const cards = state.toko.map(function (t) {
      return '<article class="toko-card">' +
        '<div class="toko-card__head">' +
          '<span class="toko-card__ava">' + esc(initials(t.nama_toko)) + '</span>' +
          '<div class="toko-card__id"><h3>' + esc(t.nama_toko) + '</h3>' +
            '<a href="' + esc(tokoUrl(t.slug)) + '" target="_blank" rel="noopener">' + esc(t.slug) + '</a></div>' +
          (t.status === 'aktif' ? '<span class="badge badge--ok">Aktif</span>' : '<span class="badge badge--danger">Nonaktif</span>') +
        '</div>' +
        '<div class="toko-card__meta">' +
          (t.kota ? esc(t.kota) + ' · ' : '') + (t.wa ? esc(fmtWa(t.wa)) : 'Tanpa WhatsApp') +
          (parseInt(t.harga_default, 10) ? ' · mulai ' + esc(U.rupiah(t.harga_default)) : '') +
        '</div>' +
        '<div class="toko-card__stats">' +
          '<span><b>' + (t.undangan_terbit || 0) + '</b> undangan terbit</span>' +
          '<span><b>' + (t.pengguna || 0) + '</b> admin</span>' +
          '<span><b>' + (t.pesanan_baru || 0) + '</b> pesanan baru</span>' +
        '</div>' +
        '<div class="toko-card__actions">' +
          '<button class="btn btn--primary btn--xs" type="button" data-act="toko-edit" data-id="' + esc(t.id) + '">' + U.icon('edit', 13) + ' Edit</button>' +
          '<a class="btn btn--ghost btn--xs" href="' + esc(tokoUrl(t.slug)) + '" target="_blank" rel="noopener">' + U.icon('eye', 13) + ' Lihat</a>' +
          '<button class="btn btn--ghost btn--xs" type="button" data-act="toko-status" data-id="' + esc(t.id) + '">' + (t.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
        '</div></article>';
    }).join('');

    return '<div class="app-head"><div><h1 class="app-title">Toko</h1>' +
      '<p class="app-sub">Setiap toko punya katalog, undangan, tamu, dan pesanannya sendiri. Admin toko hanya melihat data tokonya.</p></div>' +
      '<div class="app-head__actions"><button class="btn btn--primary" type="button" data-act="toko-new">' + U.icon('plus', 16) + ' Tambah Toko</button></div></div>' +
      (state.tokoEdit ? '<div class="panel tko-form-panel"><div class="panel__head"><div class="panel__title">' + (state.tokoEdit.id ? 'Edit Toko' : 'Toko Baru') + '</div></div><div class="panel__body">' + tokoFormHTML(state.tokoEdit) + '</div></div>' : '') +
      (state.toko.length ? '<div class="toko-grid">' + cards + '</div>'
        : '<div class="panel">' + emptyBlock('store', 'Belum ada toko',
            'Tambahkan toko pertama. Setelah itu buat akun admin toko di menu Pengguna.',
            '<button class="btn btn--primary" type="button" data-act="toko-new">' + U.icon('plus', 16) + ' Tambah Toko</button>') + '</div>');
  }

  function bindTokoForm() {
    const form = $('#tokoForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const namaI = $('#tkNama'), waI = $('#tkWa'), slugI = $('#tkSlug');
      clearErr(namaI); clearErr(waI); clearErr(slugI);
      const nama = namaI.value.trim();
      const waRaw = waI.value.replace(/[\s\-().]/g, '');
      let ok = true;
      if (nama.length < 2) { setErr(namaI, 'Nama toko wajib diisi, minimal 2 huruf.'); ok = false; }
      if (!waRaw) { setErr(waI, 'Nomor WhatsApp toko wajib diisi.'); ok = false; }
      else if (!/^(08|628|8)\d{7,13}$/.test(waRaw)) { setErr(waI, 'Nomor WhatsApp tidak valid. Contoh: 081234567890.'); ok = false; }
      if (!ok) { (namaI.closest('.field').classList.contains('has-err') ? namaI : waI).focus(); return; }
      const price = parseInt($('#tkHarga').value.replace(/[^\d]/g, ''), 10) || 0;
      const payload = {
        id: state.tokoEdit.id || '',
        nama_toko: nama,
        slug: slugI.value.trim(),
        wa: U.normalizePhone(waRaw),
        kota: $('#tkKota').value.trim(),
        tagline: $('#tkTagline').value.trim(),
        rekening: $('#tkRek').value.trim(),
        harga_default: price,
        status: $('#tkStatus').value
      };
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      Api.saveToko(payload).then(function () {
        state.tokoEdit = null;
        U.toast('Toko tersimpan');
        return refresh();
      }).catch(function (err) {
        if (btn) btn.disabled = false;
        if (/slug/i.test(err.message || '')) setErr(slugI, err.message);
        U.toast('Gagal menyimpan toko: ' + err.message, 'err');
      });
    });
  }

  /* ================= KELOLA PENGGUNA ================= */
  function penggunaFormHTML(p) {
    const tokoOpts = state.toko.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (p.toko_id === t.id ? ' selected' : '') + '>' + esc(t.nama_toko) + '</option>';
    }).join('');
    return '<form id="penggunaForm" class="toko-form" novalidate>' +
      '<div class="field-row">' +
        '<div class="field" data-f="pgNama"><label for="pgNama">Nama lengkap</label><input class="input" id="pgNama" type="text" maxlength="60" value="' + esc(p.nama || '') + '" placeholder="Contoh: Dewi Lestari" autocomplete="off"><p class="err"></p></div>' +
        '<div class="field" data-f="pgEmail"><label for="pgEmail">Email (untuk masuk)</label><input class="input" id="pgEmail" type="email" maxlength="80" value="' + esc(p.email || '') + '" placeholder="nama@email.com" autocomplete="off"><p class="err"></p></div>' +
      '</div>' +
      '<div class="field-row">' +
        '<div class="field"><label for="pgPeran">Peran</label><select class="select" id="pgPeran">' +
          '<option value="superadmin"' + (p.peran === 'superadmin' ? ' selected' : '') + '>Superadmin — pemilik website</option>' +
          '<option value="admin"' + (p.peran === 'admin' ? ' selected' : '') + '>Admin toko</option>' +
          '<option value="pelanggan"' + (p.peran === 'pelanggan' ? ' selected' : '') + '>Pelanggan</option>' +
        '</select></div>' +
        '<div class="field"><label for="pgToko">Toko <span class="opt">(wajib untuk admin)</span></label><select class="select" id="pgToko">' +
          '<option value=""' + (!p.toko_id ? ' selected' : '') + '>— Tanpa toko —</option>' + tokoOpts + '</select></div>' +
      '</div>' +
      '<div class="field-row">' +
        '<div class="field" data-f="pgWa"><label for="pgWa">No. WhatsApp <span class="opt">(opsional)</span></label><input class="input" id="pgWa" type="tel" inputmode="numeric" maxlength="18" value="' + esc(p.wa || '') + '" placeholder="0812xxxx" autocomplete="off"><p class="err"></p></div>' +
        '<div class="field"><label for="pgStatus">Status akun</label><select class="select" id="pgStatus">' +
          '<option value="aktif"' + (p.status !== 'nonaktif' ? ' selected' : '') + '>Aktif</option>' +
          '<option value="nonaktif"' + (p.status === 'nonaktif' ? ' selected' : '') + '>Nonaktif</option>' +
        '</select></div>' +
      '</div>' +
      '<div class="field" data-f="pgPass"><label for="pgPass">' + (p.id ? 'Reset password <span class="opt">(kosongkan jika tidak diubah)</span>' : 'Password awal') + '</label>' +
        '<input class="input" id="pgPass" type="password" maxlength="60" autocomplete="new-password" placeholder="Minimal 6 karakter"><p class="err"></p></div>' +
      '<div class="toko-form__actions">' +
        '<button class="btn btn--primary" type="submit">' + U.icon('check', 16) + ' Simpan Pengguna</button>' +
        '<button class="btn btn--ghost" type="button" data-act="pengguna-cancel">Batal</button>' +
      '</div></form>';
  }

  function peranBadge(peran) {
    if (peran === 'superadmin') return '<span class="badge badge--ok">Pemilik</span>';
    if (peran === 'admin') return '<span class="badge badge--warn">Admin Toko</span>';
    return '<span class="badge">Pelanggan</span>';
  }

  function renderPengguna() {
    const rows = state.pengguna.map(function (p) {
      const self = state.user && p.id === state.user.id;
      const tokoName = p.toko_nama || (p.toko_id && tokoById(p.toko_id) ? tokoById(p.toko_id).nama_toko : '');
      return '<tr>' +
        '<td class="tbl__name">' + esc(p.nama) + (self ? ' <span class="badge">Anda</span>' : '') +
          '<div class="list-row__sub">' + esc(p.email) + '</div></td>' +
        '<td data-label="Peran">' + peranBadge(p.peran) + '</td>' +
        '<td data-label="Toko">' + esc(p.peran === 'superadmin' ? 'Semua toko' : (tokoName || '—')) + '</td>' +
        '<td data-label="Status">' + (p.status === 'aktif' ? '<span class="badge badge--ok">Aktif</span>' : '<span class="badge badge--danger">Nonaktif</span>') + '</td>' +
        '<td><div class="tbl__actions">' +
          '<button class="btn btn--ghost btn--xs" type="button" data-act="pengguna-edit" data-id="' + esc(p.id) + '">' + U.icon('edit', 13) + ' Edit</button>' +
          (self ? '' : '<button class="btn btn--ghost btn--xs" type="button" data-act="pengguna-status" data-id="' + esc(p.id) + '">' + (p.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button>') +
          (self ? '' : '<button class="btn btn--danger btn--xs" type="button" data-act="pengguna-hapus" data-id="' + esc(p.id) + '">' + U.icon('trash', 13) + '</button>') +
        '</div></td></tr>';
    }).join('');

    return '<div class="app-head"><div><h1 class="app-title">Pengguna</h1>' +
      '<p class="app-sub">Akun superadmin mengelola semua toko, admin toko mengelola tokonya sendiri, pelanggan melihat riwayat pesanannya.</p></div>' +
      '<div class="app-head__actions"><button class="btn btn--primary" type="button" data-act="pengguna-new">' + U.icon('plus', 16) + ' Tambah Pengguna</button></div></div>' +
      (state.penggunaEdit ? '<div class="panel tko-form-panel"><div class="panel__head"><div class="panel__title">' + (state.penggunaEdit.id ? 'Edit Pengguna' : 'Pengguna Baru') + '</div></div><div class="panel__body">' + penggunaFormHTML(state.penggunaEdit) + '</div></div>' : '') +
      '<div class="panel"><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>Pengguna</th><th>Peran</th><th>Toko</th><th>Status</th><th>Aksi</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="5" style="padding:0">' + emptyBlock('users', 'Belum ada pengguna', 'Tambahkan pengguna lewat tombol di atas.', '') + '</td></tr>') + '</tbody>' +
      '</table></div></div>';
  }

  function bindPenggunaForm() {
    const form = $('#penggunaForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const namaI = $('#pgNama'), emailI = $('#pgEmail'), waI = $('#pgWa'), passI = $('#pgPass');
      clearErr(namaI); clearErr(emailI); clearErr(waI); clearErr(passI);
      const nama = namaI.value.trim(), email = emailI.value.trim();
      const peran = $('#pgPeran').value;
      const pass = passI.value;
      let ok = true;
      if (nama.length < 2) { setErr(namaI, 'Nama wajib diisi, minimal 2 huruf.'); ok = false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setErr(emailI, 'Format email belum benar. Contoh: nama@email.com.'); ok = false; }
      const waRaw = waI.value.replace(/[\s\-().]/g, '');
      if (waRaw && !/^(08|628|8)\d{7,13}$/.test(waRaw)) { setErr(waI, 'Nomor WhatsApp tidak valid. Contoh: 081234567890.'); ok = false; }
      if (peran === 'admin' && !$('#pgToko').value) {
        U.toast('Pilih toko untuk akun admin.', 'err');
        ok = false;
      }
      if (!state.penggunaEdit.id && pass.length < 6) { setErr(passI, 'Password awal minimal 6 karakter.'); ok = false; }
      else if (pass && pass.length < 6) { setErr(passI, 'Password minimal 6 karakter.'); ok = false; }
      if (!ok) {
        const bad = form.querySelector('.field.has-err .input');
        if (bad) bad.focus();
        return;
      }
      const payload = {
        id: state.penggunaEdit.id || '',
        nama: nama, email: email, wa: waRaw ? U.normalizePhone(waRaw) : '',
        peran: peran, toko_id: peran === 'admin' ? $('#pgToko').value : '',
        status: $('#pgStatus').value
      };
      if (pass) payload.password = pass;
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      Api.savePengguna(payload).then(function () {
        state.penggunaEdit = null;
        U.toast('Pengguna tersimpan');
        return refresh();
      }).catch(function (err) {
        if (btn) btn.disabled = false;
        if (/email/i.test(err.message || '')) setErr(emailI, err.message);
        U.toast('Gagal menyimpan pengguna: ' + err.message, 'err');
      });
    });
  }

  /* ================= AKUN PELANGGAN ================= */
  function passwordFormHTML() {
    return '<form id="passForm" class="acct-form" novalidate>' +
      '<div class="field" data-f="lama"><label for="passLama">Password saat ini</label><input class="input" id="passLama" type="password" autocomplete="current-password" placeholder="Password lama"><p class="err"></p></div>' +
      '<div class="field" data-f="baru"><label for="passBaru">Password baru</label><input class="input" id="passBaru" type="password" autocomplete="new-password" placeholder="Minimal 6 karakter"><p class="err"></p></div>' +
      '<div><button class="btn btn--primary" type="submit">' + U.icon('check', 16) + ' Simpan Password</button></div>' +
    '</form>';
  }
  function bindPassForm() {
    const form = $('#passForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const lamaI = $('#passLama'), baruI = $('#passBaru');
      clearErr(lamaI); clearErr(baruI);
      let ok = true;
      if (!lamaI.value) { setErr(lamaI, 'Password saat ini wajib diisi.'); ok = false; }
      if (baruI.value.length < 6) { setErr(baruI, 'Password baru minimal 6 karakter.'); ok = false; }
      if (!ok) { (lamaI.closest('.field').classList.contains('has-err') ? lamaI : baruI).focus(); return; }
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      Api.ubahPassword(lamaI.value, baruI.value).then(function () {
        form.reset();
        if (btn) btn.disabled = false;
        U.toast('Password berhasil diubah');
      }).catch(function (err) {
        if (btn) btn.disabled = false;
        if (/lama/i.test(err.message || '')) setErr(lamaI, err.message);
        else if (/baru/i.test(err.message || '')) setErr(baruI, err.message);
        else U.toast('Gagal mengubah password: ' + err.message, 'err');
      });
    });
  }
  function bindAkun() { bindPassForm(); }

  function renderAkun() {
    const u = state.user;
    return '<div class="app-head"><div><h1 class="app-title">Akun Saya</h1>' +
      '<p class="app-sub">Data akun yang dipakai untuk melihat riwayat pesanan undangan.</p></div></div>' +
      '<div class="set-grid">' +
        '<div class="set-card">' +
          '<div class="acct-head"><span class="acct-ava">' + esc(initials(u.nama)) + '</span>' +
            '<div><b>' + esc(u.nama) + '</b><span>' + esc(u.email) + '</span></div>' +
            peranBadge(u.peran) + '</div>' +
          '<div class="acct-rows">' +
            '<div><span>WhatsApp</span><b>' + esc(u.wa ? fmtWa(u.wa) : '—') + '</b></div>' +
            '<div><span>Status akun</span><b>Aktif</b></div>' +
          '</div>' +
          '<p class="set-card__sub">Perlu mengubah nama atau nomor WhatsApp? Hubungi admin toko melalui WhatsApp pada pesananmu.</p>' +
          '<div class="acct-actions">' +
            '<a class="btn btn--ghost" href="portal.html">' + U.icon('store', 16) + ' Jelajahi Toko</a>' +
            '<button class="btn btn--danger" type="button" data-logout="1">' + U.icon('logout', 15) + ' Keluar</button>' +
          '</div>' +
        '</div>' +
        '<div class="set-card"><div class="set-card__title">Ganti Password</div>' +
          '<p class="set-card__sub">Gunakan password yang tidak dipakai di akun lain.</p>' +
          passwordFormHTML() +
        '</div>' +
      '</div>';
  }

  /* ================= DAFTAR UNDANGAN ================= */
  function renderUndangan() {
    const cards = state.undangan.map(function (u) {
      const th = T.byId(u.tema), jd = T.JENIS[u.jenis] || T.JENIS.nikah;
      const link = linkUndangan(u.slug);
      const isTerbit = u.status === 'terbit';
      return '<article class="und-card">' +
        '<div class="und-card__top">' +
          '<a class="und-card__thumb" href="' + esc(link) + '" target="_blank" rel="noopener" tabindex="-1">' + thumbHTML(u) + '</a>' +
          '<div class="und-card__info">' + statusBadge(u) +
            '<h3 class="und-card__title">' + esc(u.judul) + '</h3>' +
            '<div class="und-card__meta"><b>' + esc(jd.label) + '</b> · ' + esc(th.nama) + '<br>' +
              esc(tglAcara(u) || 'Tanggal belum diisi') + (u.diubah ? ' · diubah ' + esc(U.relativeTime(u.diubah)) : '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="und-card__actions">' +
          '<button class="btn btn--primary btn--xs" type="button" data-act="edit" data-id="' + esc(u.id) + '">' + U.icon('edit', 13) + ' Edit</button>' +
          (isTerbit ? '<a class="btn btn--ghost btn--xs" href="' + esc(link) + '" target="_blank" rel="noopener">' + U.icon('eye', 13) + ' Buka</a>' : '') +
          (isTerbit ? '<button class="btn btn--ghost btn--xs" type="button" data-act="copy-link" data-id="' + esc(u.id) + '">' + U.icon('link', 13) + ' Salin link</button>' : '') +
          '<button class="btn btn--ghost btn--xs" type="button" data-act="tamu" data-id="' + esc(u.id) + '">' + U.icon('users', 13) + ' Tamu</button>' +
          '<button class="btn btn--danger btn--xs" type="button" data-act="hapus" data-id="' + esc(u.id) + '">' + U.icon('trash', 13) + ' Hapus</button>' +
        '</div></article>';
    }).join('');

    return '<div class="app-head"><div><h1 class="app-title">Undangan</h1>' +
      '<p class="app-sub">' + (state.undangan.length
        ? state.undangan.length + ' undangan tersimpan. Edit kapan saja, dan bagikan link-nya ke tamu.'
        : 'Buat, edit, dan terbitkan undangan untuk klienmu.') + '</p></div>' +
      '<div class="app-head__actions"><button class="btn btn--primary" type="button" data-act="new">' + U.icon('plus', 16) + ' Undangan Baru</button></div></div>' +
      (state.undangan.length
        ? '<div class="und-grid">' + cards + '</div>'
        : '<div class="panel">' + emptyBlock('mail', 'Belum ada undangan',
            'Pilih tema, isi data mempelai & acara, lalu terbitkan. Undangan siap dibagikan dalam beberapa menit.',
            '<button class="btn btn--primary" type="button" data-act="new">' + U.icon('plus', 16) + ' Buat Undangan Pertama</button>') + '</div>');
  }

  /* ================= TAMU & RSVP ================= */
  function renderTamu() {
    if (!state.undangan.length) {
      return '<div class="app-head"><div><h1 class="app-title">Tamu &amp; RSVP</h1>' +
        '<p class="app-sub">Kelola daftar tamu, kirim link personal, dan pantau konfirmasi kehadiran.</p></div></div>' +
        '<div class="panel">' + emptyBlock('users', 'Belum ada undangan',
          'Buat undangan dulu, lalu tamu-tamunya bisa dikelola di halaman ini.',
          '<button class="btn btn--primary" type="button" data-act="new">' + U.icon('plus', 16) + ' Buat Undangan</button>') + '</div>';
    }
    const cur = undanganById(state.tamuUndanganId) || state.undangan[0];
    state.tamuUndanganId = cur.id;
    const isTerbit = cur.status === 'terbit';
    const list = state.tamu.filter(function (t) { return t.undangan_id === cur.id; });
    const rsvp = state.rsvp.filter(function (r) { return r.undangan_id === cur.id; }).sort(function (a, b) {
      return String(b.waktu || '').localeCompare(String(a.waktu || ''));
    });
    const terkirim = list.filter(function (t) { return t.status === 'terkirim'; }).length;
    const hadir = rsvp.filter(function (r) { return r.kehadiran === 'hadir'; });
    const ragu = rsvp.filter(function (r) { return r.kehadiran === 'ragu'; });
    const tidak = rsvp.filter(function (r) { return r.kehadiran === 'tidak'; });
    const jiwa = hadir.reduce(function (a, r) { return a + (parseInt(r.jumlah, 10) || 1); }, 0);
    const total = rsvp.length || 1;

    const opts = state.undangan.map(function (u) {
      return '<option value="' + esc(u.id) + '"' + (u.id === cur.id ? ' selected' : '') + '>' +
        esc(u.judul) + ' — ' + (u.status === 'terbit' ? 'Terbit' : 'Draft') + '</option>';
    }).join('');

    const q = (state.tamuSearch || '').trim().toLowerCase();
    const rows = list.map(function (t) {
      const link = personalLink(cur, t.nama);
      const waHref = t.wa ? U.waLink(t.wa, waTamuMsg(cur, t)) : '';
      const hay = (t.nama + ' ' + (t.wa || '') + ' ' + fmtWa(t.wa) + ' ' + (t.kategori || '')).toLowerCase();
      return '<tr data-row="' + esc(t.id) + '" data-hay="' + esc(hay) + '"' + (q && hay.indexOf(q) < 0 ? ' hidden' : '') + '>' +
        '<td class="tbl__name">' + esc(t.nama) + '<div class="list-row__sub">' + esc(t.kategori || '—') + '</div></td>' +
        '<td class="tbl__wa" data-label="WhatsApp">' + (t.wa ? esc(fmtWa(t.wa)) : '<span style="color:var(--ink-3)">—</span>') + '</td>' +
        '<td data-label="Status">' + (t.status === 'terkirim' ? '<span class="badge badge--ok">Terkirim</span>' : '<span class="badge">Belum dikirim</span>') + '</td>' +
        '<td><div class="tbl__actions">' +
          (t.wa ? '<a class="btn btn--wa btn--xs" href="' + esc(waHref) + '" target="_blank" rel="noopener" data-tamu="wa" data-id="' + esc(t.id) + '" title="Kirim undangan via WhatsApp">' + U.icon('wa', 13) + ' Kirim</a>' : '') +
          '<button class="btn btn--ghost btn--xs" type="button" data-tamu="link" data-id="' + esc(t.id) + '" title="Salin link undangan personal ' + esc(link) + '">' + U.icon('link', 13) + ' Salin</button>' +
          '<button class="icon-btn" type="button" data-tamu="hapus" data-id="' + esc(t.id) + '" title="Hapus tamu">' + U.icon('trash', 14) + '</button>' +
        '</div></td></tr>';
    }).join('');

    const rsvpHtml = rsvp.map(function (r) {
      const badge = r.kehadiran === 'hadir'
        ? '<span class="badge badge--ok">Hadir' + (parseInt(r.jumlah, 10) ? ' · ' + parseInt(r.jumlah, 10) + ' org' : '') + '</span>'
        : r.kehadiran === 'tidak'
          ? '<span class="badge badge--danger">Tidak hadir</span>'
          : '<span class="badge badge--warn">Masih ragu</span>';
      return '<div class="rsvp-item"><div class="rsvp-item__ava">' + esc(initials(r.nama)) + '</div>' +
        '<div class="rsvp-item__main"><div class="rsvp-item__head">' +
          '<span class="rsvp-item__name">' + esc(r.nama || 'Tamu') + '</span>' + badge +
          '<span class="rsvp-item__time">' + esc(U.relativeTime(r.waktu)) + '</span></div>' +
          (r.ucapan ? '<div class="rsvp-item__text">' + esc(r.ucapan) + '</div>' : '') +
        '</div></div>';
    }).join('');

    function rekapRow(label, val, pct, color) {
      return '<div style="padding:10px 0;border-top:1px solid var(--rule)">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;font-size:13.8px;font-weight:600;margin-bottom:6px"><span>' + esc(label) + '</span><span>' + esc(val) + '</span></div>' +
        '<div class="progress"><span style="width:' + pct + '%;background:' + color + '"></span></div></div>';
    }

    return '<div class="app-head"><div><h1 class="app-title">Tamu &amp; RSVP</h1>' +
      '<p class="app-sub">Tambah tamu, kirim link undangan personal lewat WhatsApp, dan pantau konfirmasi kehadiran.</p></div></div>' +

      '<div class="tamu-bar">' +
        '<div class="field"><label for="tamuSelect">Pilih undangan</label><select class="select" id="tamuSelect">' + opts + '</select></div>' +
        '<button class="btn btn--ghost" type="button" data-act="new">' + U.icon('plus', 15) + ' Undangan baru</button>' +
      '</div>' +

      (isTerbit ? '' : '<div class="callout callout--sun" style="margin-bottom:14px">' + U.icon('clock', 16) +
        '<div><b>Undangan ini masih draft.</b> Link undangan belum bisa dibuka publik. Terbitkan dulu lewat menu Undangan agar tamu bisa membuka &amp; mengisi RSVP.</div></div>') +

      '<div class="mini-stats">' +
        '<div class="mini-stat"><b>' + list.length + '</b><span>Total tamu</span></div>' +
        '<div class="mini-stat mini-stat--ok"><b>' + terkirim + '</b><span>Terkirim</span></div>' +
        '<div class="mini-stat"><b>' + (list.length - terkirim) + '</b><span>Belum dikirim</span></div>' +
        '<div class="mini-stat mini-stat--ok"><b>' + hadir.length + '</b><span>Hadir · ' + jiwa + ' org</span></div>' +
        '<div class="mini-stat mini-stat--warn"><b>' + ragu.length + '</b><span>Masih ragu</span></div>' +
        '<div class="mini-stat mini-stat--danger"><b>' + tidak.length + '</b><span>Tidak hadir</span></div>' +
      '</div>' +

      '<form class="panel add-tamu" id="addTamuForm" novalidate style="margin-bottom:16px">' +
        '<div class="field field--nama"><label for="tamuNama">Nama tamu</label><input class="input" id="tamuNama" type="text" maxlength="60" placeholder="Contoh: Budi Santoso" autocomplete="off"><p class="err"></p></div>' +
        '<div class="field"><label for="tamuWa">No. WhatsApp <span class="opt">(opsional)</span></label><input class="input" id="tamuWa" type="tel" inputmode="numeric" maxlength="18" placeholder="0812xxxx" autocomplete="off"><p class="err"></p></div>' +
        '<div class="field"><label for="tamuKat">Kategori</label><select class="select" id="tamuKat">' + KATEGORI_TAMU.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></div>' +
        '<button class="btn btn--primary" type="submit" style="padding:12px 18px">' + U.icon('plus', 16) + ' Tambah</button>' +
      '</form>' +

      '<div class="panel"><div class="tamu-tools">' +
        '<input class="input" id="tamuSearch" type="search" placeholder="Cari nama, nomor, kategori…" value="' + esc(state.tamuSearch || '') + '">' +
        '<span class="list-row__sub" id="tamuCount" style="margin:0">' + (q ? (list.filter(function (t) { return (t.nama + ' ' + (t.wa || '') + ' ' + fmtWa(t.wa) + ' ' + (t.kategori || '')).toLowerCase().indexOf(q) >= 0; }).length + ' dari ' + list.length + ' tamu') : (list.length + ' tamu')) + '</span>' +
        '<button class="btn btn--light btn--sm" type="button" data-tamu="copy-all" style="margin-left:auto">' + U.icon('copy', 14) + ' Salin semua link</button>' +
      '</div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tamu</th><th>WhatsApp</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="4" style="padding:0">' + emptyBlock('users', 'Belum ada tamu', 'Tambahkan tamu lewat formulir di atas, lalu kirim link undangan personal lewat WhatsApp.', '') + '</td></tr>') +
      '</tbody></table></div></div>' +

      '<div class="rsvp-grid">' +
        '<div class="panel"><div class="panel__head"><div class="panel__title">Konfirmasi &amp; ucapan (' + rsvp.length + ')</div></div>' +
          '<div class="panel__body">' + (rsvpHtml || emptyBlock('chat', 'Belum ada konfirmasi',
            'Tamu yang membuka undangan dan mengisi formulir RSVP akan muncul di sini.', '')) + '</div></div>' +
        '<div class="panel"><div class="panel__head"><div class="panel__title">Rekap kehadiran</div></div>' +
          '<div class="panel__body" style="padding-top:0">' +
            rekapRow('Hadir', hadir.length + ' tamu · ' + jiwa + ' orang', Math.round(hadir.length / total * 100), 'var(--brand)') +
            rekapRow('Masih ragu', ragu.length + ' tamu', Math.round(ragu.length / total * 100), 'var(--sun)') +
            rekapRow('Tidak hadir', tidak.length + ' tamu', Math.round(tidak.length / total * 100), '#d0655a') +
            '<div class="ed-note" style="margin-top:12px">Total <b>' + rsvp.length + '</b> tanggapan dari <b>' + list.length + '</b> tamu yang diundang.</div>' +
          '</div></div>' +
      '</div>';
  }

  function filterTamuRows() {
    const q = (state.tamuSearch || '').trim().toLowerCase();
    const rows = $$('#view .tbl tbody tr[data-row]');
    let n = 0;
    rows.forEach(function (tr) {
      const hay = tr.getAttribute('data-hay') || '';
      const show = !q || hay.indexOf(q) >= 0;
      tr.hidden = !show;
      if (show) n++;
    });
    const c = $('#tamuCount');
    if (c) c.textContent = q ? (n + ' dari ' + rows.length + ' tamu') : (rows.length + ' tamu');
  }

  function bindTamuForm() {
    const form = $('#addTamuForm'); if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const namaI = $('#tamuNama'), waI = $('#tamuWa'), katI = $('#tamuKat');
      clearErr(namaI); clearErr(waI);
      const nama = namaI.value.trim();
      let ok = true;
      if (nama.length < 2) { setErr(namaI, 'Nama tamu wajib diisi, minimal 2 huruf.'); ok = false; }
      const waRaw = waI.value.replace(/[\s\-().]/g, '');
      let wa = '';
      if (waRaw) {
        if (!/^(08|628|8)\d{7,13}$/.test(waRaw)) { setErr(waI, 'Nomor WhatsApp tidak valid. Contoh: 081234567890.'); ok = false; }
        else wa = U.normalizePhone(waRaw);
      }
      if (!ok) { (namaI.closest('.field').classList.contains('has-err') ? namaI : waI).focus(); return; }
      const cur = undanganById(state.tamuUndanganId); if (!cur) return;
      const btn = form.querySelector('button[type="submit"]'); if (btn) btn.disabled = true;
      Api.addTamu({ undangan_id: cur.id, nama: nama, wa: wa, kategori: katI.value, status: 'belum' }).then(function (res) {
        const saved = (res && res.tamu) ? res.tamu : res;
        if (saved && saved.id) state.tamu.push(saved);
        U.toast('Tamu "' + nama + '" ditambahkan');
        render();
        const n2 = $('#tamuNama'); if (n2) n2.focus();
      }).catch(function (err) {
        if (btn) btn.disabled = false;
        U.toast('Gagal menambah tamu: ' + err.message, 'err');
      });
    });
  }

  /* ================= PESANAN ================= */
  function orderCardHTML(p, opts) {
    opts = opts || {};
    const isDaftar = p.jenis === 'pendaftaran';
    const manage = !!opts.manage;
    const waHref = opts.pelanggan
      ? (p.toko_wa ? U.waLink(p.toko_wa, orderWaPelanggan(p)) : '')
      : (p.wa ? U.waLink(p.wa, orderWaMsg(p)) : '');
    const statusCtl = manage
      ? '<select class="select order-status" data-ord-status="' + esc(p.id) + '" aria-label="Ubah status pesanan">' +
          Object.keys(STATUS_LABEL).map(function (s) {
            return '<option value="' + s + '"' + (p.status === s ? ' selected' : '') + '>' + STATUS_LABEL[s] + '</option>';
          }).join('') + '</select>'
      : '';
    const cancel = opts.pelanggan && p.status === 'baru'
      ? '<button class="btn btn--ghost btn--xs" type="button" data-ord-batal="' + esc(p.id) + '">Batalkan</button>' : '';
    return '<div class="order-card">' +
      '<div class="order-card__ico' + (isDaftar ? '' : ' order-card__ico--toko') + '">' + U.icon(isDaftar ? 'clipboard' : 'store', 19) + '</div>' +
      '<div class="order-card__main">' +
        '<div class="order-card__title">' + esc(p.nama || 'Tanpa nama') + ' <span class="badge ' + (isDaftar ? 'badge--ok' : 'badge--warn') + '">' + (isDaftar ? 'Pendaftaran paket' : 'Pesanan toko') + '</span>' +
          (opts.showToko && p.toko ? ' <span class="order-card__shop">' + esc(p.toko) + '</span>' : '') + '</div>' +
        '<div class="order-card__meta">' + (p.wa ? esc(fmtWa(p.wa)) : 'Tanpa nomor') + (p.toko && !opts.showToko ? ' · ' + esc(p.toko) : '') + (p.email ? ' · ' + esc(p.email) : '') +
          '<br>' + esc(isDaftar ? (p.paket || CFG.PAKET.nama) : ('Tema ' + temaNama(p.tema) + ' · ' + (p.paket || 'Undangan digital'))) + '</div>' +
        (p.pesan ? '<div class="order-card__msg">' + esc(p.pesan) + '</div>' : '') +
      '</div>' +
      '<div class="order-card__side">' +
        (parseInt(p.harga, 10) ? '<div class="order-card__price">' + esc(U.rupiah(p.harga)) + '</div>' : '') +
        '<div class="order-card__time">' + esc(U.waktuLengkap(p.waktu)) + '</div>' +
        (opts.pelanggan ? orderStatusBadge(p.status) : '') +
        (waHref ? '<a class="btn btn--wa btn--sm" href="' + esc(waHref) + '" target="_blank" rel="noopener">' + U.icon('wa', 14) + ' Chat</a>' : '') +
        statusCtl + cancel +
      '</div></div>';
  }

  function renderPesanan() {
    const f = state.orderFilter;
    const tk = state.orderToko;
    const isOwner = state.user.peran === 'superadmin';
    const list = state.pesanan.filter(function (p) {
      return (f === 'semua' || p.jenis === f) && (!tk || p.toko_id === tk);
    });
    const chips = [['semua', 'Semua'], ['pendaftaran', 'Pendaftaran paket'], ['pesanan', 'Pesanan toko']].map(function (c) {
      return '<button class="btn btn--xs ' + (f === c[0] ? 'btn--dark' : 'btn--ghost') + '" type="button" data-ord-filter="' + c[0] + '">' + c[1] + '</button>';
    }).join('');
    const tokoSel = isOwner && state.toko.length
      ? '<select class="select order-toko" id="ordToko" aria-label="Filter toko"><option value="">Semua toko</option>' +
        state.toko.map(function (t) {
          return '<option value="' + esc(t.id) + '"' + (tk === t.id ? ' selected' : '') + '>' + esc(t.nama_toko) + '</option>';
        }).join('') + '</select>'
      : '';
    const cards = list.map(function (p) {
      return orderCardHTML(p, { manage: true, showToko: isOwner });
    }).join('');

    return '<div class="app-head"><div><h1 class="app-title">' + (isOwner ? 'Semua Pesanan' : 'Pesanan &amp; Pendaftar') + '</h1>' +
      '<p class="app-sub">' + (isOwner
        ? 'Pesanan dari seluruh toko dan pendaftaran paket Cuanin. Ubah status untuk menandai progres.'
        : 'Pesanan undangan dari tokoku. Data masuk otomatis dari halaman toko. Ubah status sesuai progres.') + '</p></div></div>' +
      '<div class="order-filter">' + chips + tokoSel + '</div>' +
      (cards || '<div class="panel">' + emptyBlock('clipboard', 'Belum ada data',
        f === 'semua' ? 'Pesanan dari toko online dan pendaftaran paket akan tampil di sini.' : 'Belum ada data untuk filter ini.', '') + '</div>');
  }

  function renderPesananSaya() {
    const cards = state.pesanan.map(function (p) {
      return orderCardHTML(p, { pelanggan: true, showToko: true });
    }).join('');
    return '<div class="app-head"><div><h1 class="app-title">Pesanan Saya</h1>' +
      '<p class="app-sub">Riwayat pesanan undangan digital yang kamu buat. Hubungi toko lewat WhatsApp untuk menanyakan progres.</p></div>' +
      '<div class="app-head__actions"><a class="btn btn--primary" href="portal.html">' + U.icon('store', 16) + ' Pesan Undangan</a></div></div>' +
      (cards || '<div class="panel">' + emptyBlock('clipboard', 'Belum ada pesanan',
        'Pesanan yang kamu buat lewat halaman toko akan tampil di sini beserta statusnya.',
        '<a class="btn btn--primary" href="portal.html">' + U.icon('store', 16) + ' Jelajahi Toko</a>') + '</div>');
  }

  /* ================= PENGATURAN ================= */
  function renderPengaturanOwner() {
    const u = state.user;
    return '<div class="app-head"><div><h1 class="app-title">Pengaturan Pemilik</h1>' +
      '<p class="app-sub">Akun pemilik website mengelola semua toko dan pengguna lewat menu di atas.</p></div></div>' +
      '<div class="set-grid">' +
        '<div class="set-card">' +
          '<div class="acct-head"><span class="acct-ava">' + esc(initials(u.nama)) + '</span>' +
            '<div><b>' + esc(u.nama) + '</b><span>' + esc(u.email) + '</span></div>' +
            '<span class="badge badge--ok">Pemilik</span></div>' +
          '<div class="acct-rows">' +
            '<div><span>Peran</span><b>Superadmin</b></div>' +
            '<div><span>Total toko</span><b>' + state.toko.length + '</b></div>' +
            '<div><span>Total pengguna</span><b>' + state.pengguna.length + '</b></div>' +
          '</div>' +
          (Api.isDemo()
            ? '<div class="callout callout--sun">' + U.icon('spark', 16) + '<div><b>Mode demo aktif.</b> Data hanya tersimpan di browser ini. Hubungkan Google Sheets lewat <b>API_URL</b> untuk pemakaian nyata.</div></div>' +
              '<div><button class="btn btn--danger btn--sm" type="button" data-set="reset">' + U.icon('trash', 14) + ' Reset Data Demo</button></div>'
            : '<div class="callout">' + U.icon('check', 16) + '<div><b>Terhubung ke Google Sheets.</b> Semua data toko dan pengguna tersimpan permanen.</div></div>') +
          '<div class="acct-actions">' +
            '<a class="btn btn--ghost" href="portal.html">' + U.icon('store', 16) + ' Lihat Portal</a>' +
            '<button class="btn btn--danger" type="button" data-logout="1">' + U.icon('logout', 15) + ' Keluar</button>' +
          '</div>' +
        '</div>' +
        '<div class="set-card"><div class="set-card__title">Ganti Password</div>' +
          '<p class="set-card__sub">Gunakan password yang kuat dan tidak dipakai di akun lain.</p>' +
          passwordFormHTML() +
        '</div>' +
      '</div>';
  }

  function renderPengaturan() {
    if (state.user.peran === 'superadmin') return renderPengaturanOwner();
    const s = state.store;
    const hargaTema = s.harga_tema || {};
    const rows = T.list.map(function (t) {
      const val = (hargaTema[t.id] != null && hargaTema[t.id] !== '') ? Number(hargaTema[t.id]) : 0;
      return '<div class="harga-row">' +
        '<div class="harga-row__name">' + esc(t.nama) + '<small>' + esc(t.kategori) + ' · bawaan ' + esc(U.rupiah(t.harga)) + '</small></div>' +
        '<div class="harga-row__input"><span>Rp</span><input type="text" inputmode="numeric" data-harga="' + esc(t.id) + '" value="' + (val ? val.toLocaleString('id-ID') : '') + '" placeholder="' + t.harga.toLocaleString('id-ID') + '" aria-label="Harga tema ' + esc(t.nama) + '"></div></div>';
    }).join('');

    return '<div class="app-head"><div><h1 class="app-title">Pengaturan Toko</h1>' +
      '<p class="app-sub">Atur identitas toko, kontak WhatsApp, dan harga jual tema. Perubahan tampil di halaman toko online.</p></div>' +
      '<div class="app-head__actions"><a class="btn btn--ghost" href="' + esc(tokoUrl(s.slug)) + '" target="_blank" rel="noopener">' + U.icon('eye', 16) + ' Lihat Toko</a></div></div>' +

      '<div class="set-grid">' +
        '<form class="set-card" id="setForm" novalidate>' +
          '<div class="set-card__title">Identitas Toko</div>' +
          '<p class="set-card__sub">Tampil di header, katalog, dan pesan WhatsApp toko online.</p>' +
          '<div class="field"><label for="setNama">Nama toko</label><input class="input" id="setNama" type="text" maxlength="50" value="' + esc(s.nama_toko || '') + '" placeholder="Contoh: Dewi Invitation" autocomplete="off"><p class="err"></p></div>' +
          '<div class="field"><label for="setTagline">Tagline <span class="opt">(opsional)</span></label><input class="input" id="setTagline" type="text" maxlength="90" value="' + esc(s.tagline || '') + '" placeholder="Undangan digital elegan, jadi dalam sehari."></div>' +
          '<div class="field-row">' +
            '<div class="field"><label for="setWa">No. WhatsApp toko</label><input class="input" id="setWa" type="tel" inputmode="numeric" maxlength="18" value="' + esc(s.wa || '') + '" placeholder="0812xxxx" autocomplete="off"><p class="err"></p></div>' +
            '<div class="field"><label for="setKota">Kota</label><input class="input" id="setKota" type="text" maxlength="40" value="' + esc(s.kota || '') + '" placeholder="Yogyakarta"></div>' +
          '</div>' +
          '<div class="field"><label for="setRek">Rekening pembayaran</label><input class="input" id="setRek" type="text" maxlength="90" value="' + esc(s.rekening || '') + '" placeholder="BCA 1234567890 a.n. Nama Pemilik"><p class="hint">Ditampilkan di pesan konfirmasi ke pembeli.</p></div>' +
          '<div><button class="btn btn--primary" type="submit">' + U.icon('check', 16) + ' Simpan Pengaturan</button></div>' +
          (Api.isDemo()
            ? '<div class="callout callout--sun">' + U.icon('spark', 16) + '<div><b>Mode demo aktif.</b> Data tersimpan di browser ini. Untuk database Google Sheets, isi <b>API_URL</b> di <b>assets/js/config.js</b> (panduan lengkap ada di README).</div></div>' +
              '<div><button class="btn btn--danger btn--sm" type="button" data-set="reset">' + U.icon('trash', 14) + ' Reset Data Demo</button></div>'
            : '<div class="callout">' + U.icon('check', 16) + '<div><b>Terhubung ke Google Sheets.</b> Semua perubahan tersimpan permanen di spreadsheetmu.</div></div>') +
        '</form>' +

        '<form class="set-card" id="hargaForm" novalidate>' +
          '<div class="set-card__title">Harga Jual Tema</div>' +
          '<p class="set-card__sub">Harga tampil di katalog toko online. Kosongkan untuk memakai harga bawaan tema. Pembeli menghubungi WhatsApp toko untuk memesan.</p>' +
          '<div>' + rows + '</div>' +
          '<div><button class="btn btn--primary" type="submit">' + U.icon('check', 16) + ' Simpan Harga</button></div>' +
        '</form>' +

        '<div class="set-card" id="akunCard">' +
          '<div class="set-card__title">Akun Saya</div>' +
          '<p class="set-card__sub">Masuk sebagai <b>' + esc(state.user.email) + '</b> · Admin Toko. Ganti password secara berkala.</p>' +
          passwordFormHTML() +
          '<button class="btn btn--danger btn--sm" type="button" data-logout="1" style="align-self:flex-start">' + U.icon('logout', 14) + ' Keluar dari akun</button>' +
        '</div>' +
      '</div>';
  }

  function bindPengaturan() {
    const sf = $('#setForm');
    if (sf) sf.addEventListener('submit', function (e) {
      e.preventDefault();
      const namaI = $('#setNama'), waI = $('#setWa');
      clearErr(namaI); clearErr(waI);
      const nama = namaI.value.trim();
      const waRaw = waI.value.replace(/[\s\-().]/g, '');
      let ok = true, wa = '';
      if (nama.length < 2) { setErr(namaI, 'Nama toko wajib diisi, minimal 2 huruf.'); ok = false; }
      if (!waRaw) { setErr(waI, 'Nomor WhatsApp toko wajib diisi.'); ok = false; }
      else if (!/^(08|628|8)\d{7,13}$/.test(waRaw)) { setErr(waI, 'Nomor WhatsApp tidak valid. Contoh: 081234567890.'); ok = false; }
      else wa = U.normalizePhone(waRaw);
      if (!ok) { (namaI.closest('.field').classList.contains('has-err') ? namaI : waI).focus(); return; }
      const btn = sf.querySelector('button[type="submit"]'); if (btn) btn.disabled = true;
      const payload = {
        nama_toko: nama, tagline: $('#setTagline').value.trim(), wa: wa,
        kota: $('#setKota').value.trim(), rekening: $('#setRek').value.trim()
      };
      Api.saveStore(payload).then(function (res) {
        state.store = Object.assign({}, state.store, payload, (res && res.store) || {});
        U.toast('Pengaturan toko tersimpan');
        render();
      }).catch(function (err) {
        if (btn) btn.disabled = false;
        U.toast('Gagal menyimpan pengaturan: ' + err.message, 'err');
      });
    });

    const hf = $('#hargaForm');
    if (hf) hf.addEventListener('submit', function (e) {
      e.preventDefault();
      const hargaTema = Object.assign({}, state.store.harga_tema || {});
      $$('[data-harga]', hf).forEach(function (inp) {
        const id = inp.getAttribute('data-harga');
        const raw = inp.value.replace(/[^\d]/g, '');
        const n = parseInt(raw, 10);
        const base = T.byId(id).harga;
        if (n > 0 && n !== base) hargaTema[id] = n; else delete hargaTema[id];
      });
      const btn = hf.querySelector('button[type="submit"]'); if (btn) btn.disabled = true;
      const payload = { harga_tema: hargaTema };
      Api.saveStore(payload).then(function (res) {
        state.store = Object.assign({}, state.store, payload, (res && res.store) || {});
        U.toast('Harga tema tersimpan');
        render();
      }).catch(function (err) {
        if (btn) btn.disabled = false;
        U.toast('Gagal menyimpan harga: ' + err.message, 'err');
      });
    });

    bindPassForm();
  }

  /* ================= EDITOR: DATA & PRATINJAU ================= */
  function autoJudul(u) {
    const d = u.data || {};
    const ms = (d.mempelai || []).map(function (m) { return T.namaPendek((m && (m.nama || m.lengkap)) || ''); }).filter(Boolean);
    if (u.jenis === 'nikah') return ms.length >= 2 ? ('The Wedding of ' + ms[0] + ' & ' + ms[1]) : '';
    const map = { aqiqah: 'Tasyakuran Aqiqah', khitanan: 'Tasyakuran Khitanan', ulangtahun: 'Syukuran Ulang Tahun', tahlilan: 'Tahlilan & Doa Bersama' };
    return ms[0] ? ((map[u.jenis] || 'Acara') + ' ' + ms[0]) : '';
  }
  function displayJudul(u) {
    return String(u.judul || '').trim() || autoJudul(u) || 'Undangan Digital';
  }
  function backfillData(jenis, tema, judul) {
    const jd = T.JENIS[jenis];
    const iso = isoPlus(30);
    const mempelai = [];
    for (let i = 0; i < jd.jumlahMempelai; i++) mempelai.push({ nama: '', lengkap: '', ortu: '', ig: '', foto: '' });
    const acara = (jenis === 'nikah' ? jd.acaraDefault : [jd.acaraDefault[0]]).map(function (a, i) {
      return {
        judul: a, tanggal: iso,
        jam: jenis === 'tahlilan' ? '19:00' : '09:00',
        selesai: jenis === 'tahlilan' ? '21:00' : (jenis === 'nikah' && i === 1 ? '14:00' : '11:00'),
        tempat: '', alamat: '', maps: ''
      };
    });
    return { jenis: jenis, tema: tema, judul: judul || '', mempelai: mempelai, acara: acara, quote: jd.quote, quoteSumber: jd.quoteSumber, kisah: [], galeri: [], hadiah: { bank: '', norek: '', atasNama: '' }, musik: '' };
  }
  function normalizeEditor(u) {
    const d = u.data || (u.data = {});
    u.jenis = T.JENIS[u.jenis] ? u.jenis : 'nikah';
    u.tema = (u.tema && T.list.some(function (t) { return t.id === u.tema; })) ? u.tema : 'taman-nila';
    d.jenis = u.jenis; d.tema = u.tema;
    const n = T.JENIS[u.jenis].jumlahMempelai;
    if (!Array.isArray(d.mempelai)) d.mempelai = [];
    while (d.mempelai.length < n) d.mempelai.push({ nama: '', lengkap: '', ortu: '', ig: '', foto: '' });
    if (d.mempelai.length > n) d.mempelai = d.mempelai.slice(0, n);
    d.mempelai.forEach(function (m) {
      ['nama', 'lengkap', 'ortu', 'ig', 'foto'].forEach(function (k) { if (m[k] == null) m[k] = ''; });
    });
    if (!Array.isArray(d.acara) || !d.acara.length) {
      d.acara = [{ judul: T.JENIS[u.jenis].acaraDefault[0], tanggal: isoPlus(30), jam: '09:00', selesai: '11:00', tempat: '', alamat: '', maps: '' }];
    }
    d.acara.forEach(function (a, i) {
      if (a.judul == null || a.judul === '') a.judul = T.JENIS[u.jenis].acaraDefault[i] || ('Acara ' + (i + 1));
      ['tanggal', 'jam', 'selesai', 'tempat', 'alamat', 'maps'].forEach(function (k) { if (a[k] == null) a[k] = ''; });
    });
    if (!Array.isArray(d.kisah)) d.kisah = [];
    d.kisah.forEach(function (k) { if (k.tanggal == null) k.tanggal = ''; if (k.judul == null) k.judul = ''; if (k.cerita == null) k.cerita = ''; });
    if (!Array.isArray(d.galeri)) d.galeri = [];
    if (!d.hadiah || typeof d.hadiah !== 'object') d.hadiah = { bank: '', norek: '', atasNama: '' };
    ['bank', 'norek', 'atasNama'].forEach(function (k) { if (d.hadiah[k] == null) d.hadiah[k] = ''; });
    d.musik = d.musik || '';
    d.quote = d.quote || ''; d.quoteSumber = d.quoteSumber || '';
    u.judul = u.judul || d.judul || '';
    u.slug = u.slug || '';
    return u;
  }
  function coverData(u, temaId) {
    const sd = T.sampleData(u.jenis, temaId);
    const tj = (u.judul || '').trim() || autoJudul(u);
    if (tj) sd.judul = tj;
    const d = u.data || {};
    (d.mempelai || []).forEach(function (m, i) {
      const nm = ((m && (m.nama || m.lengkap)) || '').trim();
      if (nm && sd.mempelai[i]) sd.mempelai[i].nama = nm;
    });
    const tgl = d.acara && d.acara[0] && d.acara[0].tanggal;
    if (tgl) sd.acara.forEach(function (a) { a.tanggal = tgl; });
    return sd;
  }
  function thumbHTML(u) {
    const theme = T.byId(u.tema);
    const d = u.data || {};
    const has = (d.mempelai || []).some(function (m) { return m && (m.nama || m.lengkap); });
    return T.coverHTML(theme, has ? d : coverData(u, u.tema), { mini: true });
  }
  function writePreviewLS() {
    const E = state.editor; if (!E) return;
    const u = E.u;
    const judul = displayJudul(u);
    const data = Object.assign({}, u.data, { jenis: u.jenis, tema: u.tema, judul: judul });
    try {
      localStorage.setItem('cuanin_preview', JSON.stringify({ tema: u.tema, jenis: u.jenis, judul: judul, data: data }));
    } catch (e) { /* penyimpanan penuh / diblokir */ }
  }
  let prevTimer = null;
  function schedulePreview() {
    clearTimeout(prevTimer);
    prevTimer = setTimeout(updatePreview, 650);
  }
  function updatePreview() {
    const E = state.editor; if (!E) return;
    writePreviewLS();
    const f = $('#edFrame'); if (f) f.src = 'undangan.html?preview=1&t=' + Date.now();
    const cap = $('#edPrevTema'); if (cap) cap.textContent = T.byId(E.u.tema).nama;
  }

  /* ================= EDITOR: BUKA / TUTUP / LANGKAH ================= */
  function openEditor(existing, opts) {
    opts = opts || {};
    let u;
    if (existing) {
      u = JSON.parse(JSON.stringify(existing));
      if (typeof u.data === 'string') u.data = parseData(u);
      state.editor = { mode: 'edit', step: 1, u: u, slugTouched: !!u.slug, temaScroll: 0, from: state.tab };
      normalizeEditor(u);
    } else {
      const jenis = T.JENIS[opts.jenis] ? opts.jenis : 'nikah';
      const tema = (opts.tema && T.list.some(function (t) { return t.id === opts.tema; })) ? opts.tema : 'taman-nila';
      u = { slug: '', jenis: jenis, tema: tema, judul: '', status: 'draft', data: backfillData(jenis, tema, '') };
      state.editor = { mode: 'new', step: 1, u: u, slugTouched: false, temaScroll: 0, from: state.tab };
      normalizeEditor(u);
    }
    state.done = null;
    render();
    window.scrollTo({ top: 0 });
  }
  function closeEditor() {
    const from = state.editor && state.editor.from;
    state.editor = null;
    state.tab = tabAllowed(from) ? from : (tabAllowed('undangan') ? 'undangan' : (allowedTabs()[0] || 'dasbor'));
    render();
    window.scrollTo({ top: 0 });
  }
  function validateStep(step) {
    const E = state.editor; if (!E) return null;
    const u = E.u, d = u.data;
    if (step === 2) {
      if (!(d.mempelai[0].nama || '').trim() && !(d.mempelai[0].lengkap || '').trim()) {
        return { bind: 'mempelai.0.nama', msg: u.jenis === 'nikah' ? 'Nama mempelai pria wajib diisi.' : 'Nama wajib diisi.' };
      }
      if (u.jenis === 'nikah') {
        const m = d.mempelai[1];
        if (!(m.nama || '').trim() && !(m.lengkap || '').trim()) return { bind: 'mempelai.1.nama', msg: 'Nama mempelai wanita wajib diisi.' };
      }
    }
    if (step === 3) {
      const a = d.acara[0];
      if (!a.tanggal) return { bind: 'acara.0.tanggal', msg: 'Tanggal acara wajib diisi.' };
      if (!(a.tempat || '').trim()) return { bind: 'acara.0.tempat', msg: 'Nama tempat wajib diisi.' };
    }
    return null;
  }
  function showBindError(bind, msg) {
    const inp = view.querySelector('[data-bind="' + bind + '"]');
    if (!inp) return;
    const f = inp.closest('.field');
    if (f) { f.classList.add('has-err'); const e = f.querySelector('.err'); if (e) e.textContent = msg; }
    try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
    inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function tryNext(targetN) {
    const E = state.editor; if (!E) return;
    const err = validateStep(E.step);
    if (err) { showBindError(err.bind, err.msg); return; }
    E.step = targetN ? Math.max(1, Math.min(5, targetN)) : Math.min(5, E.step + 1);
    renderEditor();
  }
  function finalValidate(u) {
    const d = u.data;
    if (!(d.mempelai[0].nama || '').trim() && !(d.mempelai[0].lengkap || '').trim()) {
      return { step: 2, bind: 'mempelai.0.nama', msg: u.jenis === 'nikah' ? 'Nama mempelai pria wajib diisi.' : 'Nama wajib diisi.' };
    }
    if (u.jenis === 'nikah') {
      const m = d.mempelai[1];
      if (!(m.nama || '').trim() && !(m.lengkap || '').trim()) return { step: 2, bind: 'mempelai.1.nama', msg: 'Nama mempelai wanita wajib diisi.' };
    }
    const a = d.acara[0];
    if (!a.tanggal) return { step: 3, bind: 'acara.0.tanggal', msg: 'Tanggal acara wajib diisi.' };
    if (!(a.tempat || '').trim()) return { step: 3, bind: 'acara.0.tempat', msg: 'Nama tempat wajib diisi.' };
    return null;
  }
  function changeJenis(key) {
    const E = state.editor; if (!E || !T.JENIS[key]) return;
    const old = E.u.jenis; if (old === key) return;
    const oldJ = T.JENIS[old], newJ = T.JENIS[key];
    E.u.jenis = key; E.u.data.jenis = key;
    if (!E.u.data.quote || E.u.data.quote === oldJ.quote) E.u.data.quote = newJ.quote;
    if (!E.u.data.quoteSumber || E.u.data.quoteSumber === oldJ.quoteSumber) E.u.data.quoteSumber = newJ.quoteSumber;
    const a0 = E.u.data.acara[0];
    if (a0 && oldJ.acaraDefault.indexOf(a0.judul) >= 0) {
      a0.judul = newJ.acaraDefault[0];
      if (key !== 'nikah' && E.u.data.acara.length > 1) E.u.data.acara = E.u.data.acara.slice(0, 1);
      if (key === 'nikah' && E.u.data.acara.length === 1) {
        E.u.data.acara.push({ judul: newJ.acaraDefault[1] || 'Resepsi', tanggal: a0.tanggal, jam: '11:00', selesai: '14:00', tempat: '', alamat: '', maps: '' });
      }
    }
    if (!E.u.judul && !E.slugTouched) E.u.slug = U.slugify(autoJudul(E.u) || '');
    normalizeEditor(E.u);
    renderEditor();
  }
  function setTema(id) {
    const E = state.editor; if (!E || !T.list.some(function (t) { return t.id === id; })) return;
    if (E.u.tema === id) return;
    const grid = $('#edTemaGrid'); if (grid) E.temaScroll = grid.scrollTop;
    E.u.tema = id; E.u.data.tema = id;
    renderEditor();
    const g2 = $('#edTemaGrid'); if (g2 && E.temaScroll) g2.scrollTop = E.temaScroll;
  }
  function addAcara() {
    const E = state.editor; const d = E.u.data;
    if (d.acara.length >= 2) return;
    const base = d.acara[0] || {};
    d.acara.push({
      judul: E.u.jenis === 'nikah' ? 'Resepsi' : ('Acara ' + (d.acara.length + 1)),
      tanggal: base.tanggal || isoPlus(30), jam: '10:00', selesai: '', tempat: '', alamat: '', maps: ''
    });
    renderEditor();
  }
  function onBind(el) {
    const E = state.editor; if (!E) return;
    const p = el.getAttribute('data-bind');
    const v = el.value;
    if (p === 'judul') {
      E.u.judul = v; E.u.data.judul = v;
      if (!E.slugTouched) E.u.slug = U.slugify(v || autoJudul(E.u));
    } else if (p === 'slug') {
      E.u.slug = v; E.slugTouched = true;
    } else {
      setPath(E.u.data, p, v);
    }
    const f = el.closest('.field');
    if (f && f.classList.contains('has-err')) { f.classList.remove('has-err'); const er = f.querySelector('.err'); if (er) er.textContent = ''; }
    schedulePreview();
  }
  function setEdBusy(busy) {
    $$('#edPanel .ed-nav .btn').forEach(function (b) { b.disabled = !!busy; });
  }

  /* ================= EDITOR: HTML LANGKAH ================= */
  function edNavHTML() {
    const E = state.editor, u = E.u, n = E.step;
    const prev = n > 1
      ? '<button type="button" class="btn btn--ghost" data-ed="prev">&larr; Kembali</button>'
      : '<button type="button" class="btn btn--ghost" data-ed="back">Batal</button>';
    let right;
    if (n < 5) right = '<button type="button" class="btn btn--primary" data-ed="next">Lanjut &rarr;</button>';
    else if (u.status === 'terbit') {
      right = '<button type="button" class="btn btn--ghost" data-ed="save-draft">Jadikan Draft</button>' +
        '<button type="button" class="btn btn--primary" data-ed="publish">' + U.icon('check', 16) + ' Simpan Perubahan</button>';
    } else {
      right = '<button type="button" class="btn btn--ghost" data-ed="save-draft">Simpan sebagai Draft</button>' +
        '<button type="button" class="btn btn--primary" data-ed="publish">' + U.icon('check', 16) + ' Terbitkan Undangan</button>';
    }
    return '<div class="ed-nav">' + prev + '<div class="ed-nav__right">' + right + '</div></div>';
  }

  function edStep1HTML() {
    const E = state.editor, u = E.u;
    const jenisBtns = Object.keys(T.JENIS).map(function (k) {
      const j = T.JENIS[k];
      return '<button type="button" class="jenis-opt' + (u.jenis === k ? ' is-active' : '') + '" data-ed="jenis" data-jenis="' + k + '">' +
        esc(j.label) + '<small>' + esc(j.eyebrow) + '</small></button>';
    }).join('');
    const temaBtns = T.list.map(function (t) {
      return '<button type="button" class="tema-opt' + (u.tema === t.id ? ' is-active' : '') + '" data-ed="tema" data-tema="' + t.id + '" title="' + esc(t.nama) + '">' +
        '<span class="tema-opt__thumb">' + T.coverHTML(t, coverData(u, t.id), { mini: true }) + '</span>' +
        '<span class="tema-opt__name">' + esc(t.nama) + '</span></button>';
    }).join('');
    const auto = autoJudul(u);
    return '<div class="ed-card__title">Pilih jenis acara &amp; tema</div>' +
      '<p class="ed-card__sub">Jenis acara memengaruhi teks cover dan susunan acara. Tema bisa diganti kapan saja — data yang sudah diisi tidak hilang.</p>' +
      '<div class="field"><label>Jenis acara</label><div class="jenis-grid">' + jenisBtns + '</div></div>' +
      '<div class="field"><label>Tema undangan</label><div class="tema-grid" id="edTemaGrid">' + temaBtns + '</div></div>' +
      '<div class="field" data-f="judul"><label for="edJudul">Judul undangan <span class="opt">(opsional — kosongkan untuk otomatis)</span></label>' +
        '<input class="input" id="edJudul" data-bind="judul" type="text" maxlength="80" value="' + esc(u.judul || '') + '" placeholder="' + esc(auto || 'Contoh: The Wedding of Dimas & Rina') + '" autocomplete="off">' +
        '<p class="hint">' + (auto ? 'Judul otomatis: <b>' + esc(auto) + '</b>' : 'Judul otomatis mengikuti nama di langkah berikutnya.') + '</p></div>' +
      edNavHTML();
  }

  function edStep2HTML() {
    const E = state.editor, u = E.u, jd = T.JENIS[u.jenis], d = u.data;
    const persons = d.mempelai.map(function (m, i) {
      const lbl = jd.mempelaiLabels[i] || ('Mempelai ' + (i + 1));
      const nikah = u.jenis === 'nikah';
      const phNama = nikah ? (i === 0 ? 'Contoh: Dimas' : 'Contoh: Rina') : 'Contoh: Raka Adhitama';
      const phLengkap = nikah ? (i === 0 ? 'Contoh: Dimas Pratama, S.T.' : 'Contoh: Rina Kartika, S.Pd.') : 'Nama lengkap & gelar';
      return '<div class="person-card">' +
        '<div class="person-card__head"><span class="person-card__label"><i>' + (i + 1) + '</i> ' + esc(lbl) + '</span></div>' +
        '<div class="field-row">' +
          '<div class="field" data-f="mempelai.' + i + '.nama"><label for="mNama' + i + '">Nama panggilan <span class="opt">(tampil di cover)</span></label>' +
            '<input class="input" id="mNama' + i + '" data-bind="mempelai.' + i + '.nama" type="text" maxlength="40" value="' + esc(m.nama) + '" placeholder="' + esc(phNama) + '" autocomplete="off"><p class="err"></p></div>' +
          '<div class="field"><label for="mLengkap' + i + '">Nama lengkap &amp; gelar</label>' +
            '<input class="input" id="mLengkap' + i + '" data-bind="mempelai.' + i + '.lengkap" type="text" maxlength="70" value="' + esc(m.lengkap) + '" placeholder="' + esc(phLengkap) + '" autocomplete="off"></div>' +
        '</div>' +
        '<div class="field" data-f="mempelai.' + i + '.ortu"><label for="mOrtu' + i + '">' + esc(jd.ortuLabel) + '</label>' +
          '<input class="input" id="mOrtu' + i + '" data-bind="mempelai.' + i + '.ortu" type="text" maxlength="90" value="' + esc(m.ortu) + '" placeholder="Bapak ... &amp; Ibu ..." autocomplete="off"><p class="err"></p></div>' +
        '<div class="field"><label for="mIg' + i + '">Instagram <span class="opt">(opsional)</span></label>' +
          '<input class="input" id="mIg' + i + '" data-bind="mempelai.' + i + '.ig" type="text" maxlength="40" value="' + esc(m.ig) + '" placeholder="@namainstagram" autocomplete="off"></div>' +
      '</div>';
    }).join('');
    return '<div class="ed-card__title">Data ' + (u.jenis === 'nikah' ? 'kedua mempelai' : 'yang punya hajat') + '</div>' +
      '<p class="ed-card__sub">Nama panggilan tampil besar di cover. Nama lengkap, orang tua, dan Instagram tampil di bagian profil undangan.</p>' +
      persons +
      '<div class="ed-sec"><div class="ed-sec__title">Kutipan pembuka <span class="opt">(opsional)</span></div>' +
        '<div class="field"><textarea class="textarea" id="edQuote" data-bind="quote" maxlength="400" rows="3" placeholder="Ayat atau kata-kata pembuka…">' + esc(d.quote || '') + '</textarea></div>' +
        '<div class="field"><label for="edQuoteSumber">Sumber kutipan</label><input class="input" id="edQuoteSumber" data-bind="quoteSumber" type="text" maxlength="60" value="' + esc(d.quoteSumber || '') + '" placeholder="Contoh: QS. Ar-Rum: 21"></div>' +
      '</div>' +
      edNavHTML();
  }

  function edStep3HTML() {
    const E = state.editor, d = E.u.data;
    const cards = d.acara.map(function (a, i) {
      return '<div class="acara-card">' +
        '<div class="acara-card__head"><span class="acara-card__label"><i>' + (i + 1) + '</i> Acara ' + (i + 1) + '</span>' +
          (d.acara.length > 1 ? '<button type="button" class="icon-btn" data-ed="del-acara" data-i="' + i + '" title="Hapus acara ini">' + U.icon('trash', 14) + '</button>' : '') + '</div>' +
        '<div class="field"><label for="aJudul' + i + '">Nama acara</label><input class="input" id="aJudul' + i + '" data-bind="acara.' + i + '.judul" type="text" maxlength="50" value="' + esc(a.judul) + '" placeholder="Contoh: Akad Nikah / Resepsi" autocomplete="off"></div>' +
        '<div class="field-row field-row--3">' +
          '<div class="field" data-f="acara.' + i + '.tanggal"><label for="aTgl' + i + '">Tanggal</label><input class="input" id="aTgl' + i + '" data-bind="acara.' + i + '.tanggal" type="date" value="' + esc(a.tanggal) + '"><p class="err"></p></div>' +
          '<div class="field"><label for="aJam' + i + '">Jam mulai</label><input class="input" id="aJam' + i + '" data-bind="acara.' + i + '.jam" type="time" value="' + esc(a.jam) + '"></div>' +
          '<div class="field"><label for="aSel' + i + '">Jam selesai <span class="opt">(opsional)</span></label><input class="input" id="aSel' + i + '" data-bind="acara.' + i + '.selesai" type="time" value="' + esc(a.selesai) + '"></div>' +
        '</div>' +
        '<div class="field" data-f="acara.' + i + '.tempat"><label for="aTempat' + i + '">Nama tempat</label><input class="input" id="aTempat' + i + '" data-bind="acara.' + i + '.tempat" type="text" maxlength="80" value="' + esc(a.tempat) + '" placeholder="Contoh: Gedung Serbaguna Graha Asri" autocomplete="off"><p class="err"></p></div>' +
        '<div class="field"><label for="aAlamat' + i + '">Alamat lengkap <span class="opt">(opsional)</span></label><input class="input" id="aAlamat' + i + '" data-bind="acara.' + i + '.alamat" type="text" maxlength="140" value="' + esc(a.alamat) + '" placeholder="Nama jalan, nomor, kota" autocomplete="off"></div>' +
        '<div class="field"><label for="aMaps' + i + '">Link Google Maps <span class="opt">(opsional)</span></label><input class="input" id="aMaps' + i + '" data-bind="acara.' + i + '.maps" type="url" maxlength="300" value="' + esc(a.maps) + '" placeholder="https://maps.app.goo.gl/..."><p class="hint">Kalau kosong, tombol peta di undangan otomatis memakai nama tempat &amp; alamat.</p></div>' +
      '</div>';
    }).join('');
    return '<div class="ed-card__title">Waktu &amp; tempat acara</div>' +
      '<p class="ed-card__sub">' + (E.u.jenis === 'nikah' ? 'Bisa sampai dua acara (mis. Akad Nikah dan Resepsi).' : 'Isi tanggal, jam, dan tempat acaranya.') + '</p>' +
      cards +
      (d.acara.length < 2 ? '<button type="button" class="add-btn" data-ed="add-acara">' + U.icon('plus', 15) + ' Tambah acara kedua (mis. Resepsi)</button>' : '') +
      edNavHTML();
  }

  function edStep4HTML() {
    const E = state.editor, d = E.u.data;
    const kisah = d.kisah.map(function (k, i) {
      return '<div class="rep-item"><div class="rep-item__head"><span>Momen ' + (i + 1) + '</span>' +
        '<button type="button" class="icon-btn" data-ed="del-kisah" data-i="' + i + '" title="Hapus momen">' + U.icon('trash', 14) + '</button></div>' +
        '<div class="field-row">' +
          '<div class="field"><label>Judul momen</label><input class="input" data-bind="kisah.' + i + '.judul" type="text" maxlength="50" value="' + esc(k.judul || '') + '" placeholder="Contoh: Pertama Bertemu" autocomplete="off"></div>' +
          '<div class="field"><label>Tanggal <span class="opt">(opsional)</span></label><input class="input" data-bind="kisah.' + i + '.tanggal" type="date" value="' + esc(k.tanggal || '') + '"></div>' +
        '</div>' +
        '<div class="field"><label>Cerita singkat</label><textarea class="textarea" data-bind="kisah.' + i + '.cerita" maxlength="400" rows="2" placeholder="Tulis momennya di sini…">' + esc(k.cerita || '') + '</textarea></div></div>';
    }).join('');
    const galeri = d.galeri.map(function (g, i) {
      return '<div class="rep-item"><div class="rep-item__head"><span>Foto ' + (i + 1) + '</span>' +
        '<button type="button" class="icon-btn" data-ed="del-gal" data-i="' + i + '" title="Hapus foto">' + U.icon('trash', 14) + '</button></div>' +
        '<input class="input" data-bind="galeri.' + i + '" type="url" maxlength="300" value="' + esc(g) + '" placeholder="https://drive.google.com/... atau https://i.imgur.com/....jpg"></div>';
    }).join('');
    const h = d.hadiah || {};
    return '<div class="ed-card__title">Pelengkap undangan <span class="opt">(semua opsional)</span></div>' +
      '<p class="ed-card__sub">Kosongkan bagian yang tidak diperlukan — bagian yang kosong otomatis disembunyikan di undangan.</p>' +
      '<div class="ed-sec"><div class="ed-sec__title">Kisah cinta / perjalanan <span class="opt">' + (d.kisah.length ? d.kisah.length + ' momen' : 'belum ada') + '</span></div>' +
        (kisah || '') +
        (d.kisah.length < 6 ? '<button type="button" class="add-btn" data-ed="add-kisah">' + U.icon('plus', 15) + ' Tambah momen</button>' : '') +
      '</div>' +
      '<div class="ed-sec"><div class="ed-sec__title">Galeri foto <span class="opt">' + (d.galeri.length ? d.galeri.length + ' dari 6 link' : 'belum ada') + '</span></div>' +
        (galeri || '') +
        (d.galeri.length < 6 ? '<button type="button" class="add-btn" data-ed="add-gal">' + U.icon('plus', 15) + ' Tambah link foto</button>' : '') +
        '<div class="ed-note">Gunakan link foto yang bisa dibuka publik (mis. Google Drive dengan akses "siapa saja yang memiliki link", Imgur, atau Dropbox). Jika kosong, galeri menampilkan hiasan bawaan tema.</div>' +
      '</div>' +
      '<div class="ed-sec"><div class="ed-sec__title">Kirim hadiah (rekening) <span class="opt">opsional</span></div>' +
        '<div class="field-row field-row--3">' +
          '<div class="field"><label>Bank / e-wallet</label><input class="input" data-bind="hadiah.bank" type="text" maxlength="30" value="' + esc(h.bank || '') + '" placeholder="BCA / DANA / OVO" autocomplete="off"></div>' +
          '<div class="field"><label>Nomor rekening</label><input class="input" data-bind="hadiah.norek" type="text" inputmode="numeric" maxlength="30" value="' + esc(h.norek || '') + '" placeholder="1234567890" autocomplete="off"></div>' +
          '<div class="field"><label>Atas nama</label><input class="input" data-bind="hadiah.atasNama" type="text" maxlength="50" value="' + esc(h.atasNama || '') + '" placeholder="Nama pemilik rekening" autocomplete="off"></div>' +
        '</div>' +
        '<div class="ed-note">Bagian kirim hadiah hanya tampil di undangan jika nomor rekening diisi.</div>' +
      '</div>' +
      '<div class="ed-sec"><div class="ed-sec__title">Musik latar <span class="opt">opsional</span></div>' +
        '<div class="field"><label for="edMusik">Link file MP3</label><input class="input" id="edMusik" data-bind="musik" type="url" maxlength="300" value="' + esc(d.musik || '') + '" placeholder="https://contoh.com/lagu.mp3"><p class="hint">Link langsung ke file audio (http/https). Tombol musik akan muncul di undangan.</p></div>' +
      '</div>' +
      edNavHTML();
  }

  function edStep5HTML() {
    const E = state.editor, u = E.u, jd = T.JENIS[u.jenis], th = T.byId(u.tema), a0 = u.data.acara[0] || {};
    const judul = displayJudul(u);
    const slugPreview = U.slugify(u.slug || judul || 'undangan');
    const namaM = u.data.mempelai.map(function (m) { return (m.nama || m.lengkap || '').trim(); }).filter(Boolean).join(' & ') || '—';
    const tglTempat = [T.tanggalPanjang(a0.tanggal), a0.tempat].filter(Boolean).join(' · ') || '—';
    return '<div class="ed-card__title">' + (u.status === 'terbit' ? 'Simpan perubahan' : 'Terbitkan undangan') + '</div>' +
      '<p class="ed-card__sub">Periksa ringkasan di bawah. Setelah diterbitkan, undangan bisa langsung dibuka lewat link publik dan tetap bisa diedit kapan saja.</p>' +
      '<div class="pub-box">' +
        '<div class="pub-box__row"><span>Judul</span><b>' + esc(judul) + '</b></div>' +
        '<div class="pub-box__row"><span>Jenis &amp; tema</span><b>' + esc(jd.label) + ' · ' + esc(th.nama) + '</b></div>' +
        '<div class="pub-box__row"><span>Nama</span><b>' + esc(namaM) + '</b></div>' +
        '<div class="pub-box__row"><span>Acara utama</span><b>' + esc(tglTempat) + '</b></div>' +
      '</div>' +
      '<div class="field" data-f="slug"><label for="edSlug">Alamat link undangan</label>' +
        '<div class="slug-row"><span class="slug-row__prefix">undangan.html?u=</span><input id="edSlug" data-bind="slug" type="text" maxlength="60" value="' + esc(slugPreview) + '" placeholder="nama-undangan" autocomplete="off" spellcheck="false"></div>' +
        '<p class="hint">Huruf kecil, angka, dan tanda hubung. Kalau sudah dipakai undangan lain, sistem otomatis menambahkan angka di belakang.</p></div>' +
      (u.status === 'terbit'
        ? '<div class="callout">' + U.icon('check', 16) + '<div>Undangan ini sudah terbit di link publik. Simpan untuk memperbarui isinya, atau jadikan draft untuk menonaktifkannya sementara.</div></div>'
        : '<div class="callout callout--sun">' + U.icon('spark', 16) + '<div><b>Belum terbit.</b> Pilih "Terbitkan Undangan" agar link bisa dibuka tamu. Pilih "Simpan sebagai Draft" kalau masih mau melanjutkan nanti.</div></div>') +
      edNavHTML();
  }

  let edSession = 0;
  function renderEditor() {
    const E = state.editor; if (!E) return;
    writePreviewLS();
    edSession++;
    const u = E.u;
    const stepsHTML = STEPS.map(function (s) {
      return '<button type="button" class="ed-step' + (s.n === E.step ? ' is-active' : '') + (s.n < E.step ? ' is-done' : '') + '" data-ed="step" data-step="' + s.n + '">' +
        '<b>' + (s.n < E.step ? '&#10003;' : s.n) + '</b>' + s.label + '</button>';
    }).join('');
    let panel;
    if (E.step === 1) panel = edStep1HTML();
    else if (E.step === 2) panel = edStep2HTML();
    else if (E.step === 3) panel = edStep3HTML();
    else if (E.step === 4) panel = edStep4HTML();
    else panel = edStep5HTML();

    view.innerHTML = '<div class="app-head"><div>' +
        '<button type="button" class="btn btn--ghost btn--xs" data-ed="back" style="margin-bottom:10px">&larr; Kembali</button>' +
        '<h1 class="app-title">' + (E.mode === 'edit' ? 'Edit Undangan' : 'Buat Undangan Baru') + '</h1>' +
        '<p class="app-sub">Isi data di sebelah kiri — perubahannya langsung terlihat di pratinjau ponsel.</p></div></div>' +
      '<div class="ed"><div>' +
        '<div class="ed-steps">' + stepsHTML + '</div>' +
        '<div class="ed-card" id="edPanel">' + panel + '</div>' +
      '</div>' +
      '<aside class="ed__preview">' +
        '<div class="ed-preview-cap">Pratinjau langsung · <b id="edPrevTema">' + esc(T.byId(u.tema).nama) + '</b></div>' +
        '<div class="phone ed-preview-phone"><div class="phone__notch"></div><div class="phone__screen">' +
          '<iframe class="ed-frame" id="edFrame" title="Pratinjau undangan" src="undangan.html?preview=1&s=' + edSession + '"></iframe>' +
        '</div></div>' +
      '</aside></div>';
    U.hydrateIcons(view);

    if (E.step === 1) {
      const grid = $('#edTemaGrid');
      if (grid) {
        if (E.temaScroll) grid.scrollTop = E.temaScroll;
        else {
          const act = grid.querySelector('.tema-opt.is-active');
          if (act) grid.scrollTop = Math.max(0, act.offsetTop - 80);
        }
      }
    }
  }

  function doneHTML(saved) {
    const link = linkUndangan(saved.slug);
    return '<div class="done-card">' +
      '<div class="done-card__ico">' + U.icon('check', 32) + '</div>' +
      '<h2>Undangan berhasil diterbitkan!</h2>' +
      '<p><b>' + esc(saved.judul) + '</b> sudah aktif dan bisa dibuka lewat link berikut. Salin dan bagikan ke tamu-tamumu, atau kirim link personal per tamu lewat menu Tamu &amp; RSVP.</p>' +
      '<div class="link-box"><input type="text" id="doneLink" readonly value="' + esc(link) + '" onclick="this.select()">' +
        '<button class="btn btn--dark btn--sm" type="button" data-ed="copy-done">' + U.icon('copy', 15) + ' Salin</button></div>' +
      '<div class="done-card__actions">' +
        '<a class="btn btn--primary" href="' + esc(link) + '" target="_blank" rel="noopener">' + U.icon('eye', 16) + ' Buka undangan</a>' +
        '<button class="btn btn--ghost" type="button" data-ed="done-tamu" data-id="' + esc(saved.id) + '">' + U.icon('users', 16) + ' Kelola tamu</button>' +
        '<button class="btn btn--ghost" type="button" data-ed="back">Kembali ke daftar</button>' +
      '</div></div>';
  }

  /* ================= EDITOR: SIMPAN ================= */
  function saveEditor(status) {
    const E = state.editor; if (!E || E.busy) return;
    const u = E.u;
    const err = finalValidate(u);
    if (err) {
      E.step = err.step;
      renderEditor();
      showBindError(err.bind, err.msg);
      return;
    }
    const d = u.data;
    const judul = displayJudul(u);
    const slug = U.slugify(u.slug || judul || 'undangan');
    const data = {
      jenis: u.jenis, tema: u.tema, judul: judul,
      mempelai: d.mempelai.map(function (m) {
        return { nama: (m.nama || '').trim(), lengkap: (m.lengkap || '').trim(), ortu: (m.ortu || '').trim(), ig: (m.ig || '').trim(), foto: m.foto || '' };
      }),
      acara: d.acara.map(function (a) {
        return {
          judul: (a.judul || '').trim() || 'Acara', tanggal: a.tanggal || '', jam: a.jam || '', selesai: a.selesai || '',
          tempat: (a.tempat || '').trim(), alamat: (a.alamat || '').trim(), maps: (a.maps || '').trim()
        };
      }),
      quote: (d.quote || '').trim(), quoteSumber: (d.quoteSumber || '').trim(),
      kisah: (d.kisah || []).filter(function (k) { return (k.judul || '').trim() || (k.cerita || '').trim(); }).map(function (k) {
        return { tanggal: k.tanggal || '', judul: (k.judul || '').trim(), cerita: (k.cerita || '').trim() };
      }),
      galeri: (d.galeri || []).map(function (g) { return (g || '').trim(); }).filter(function (g) { return /^https?:\/\//.test(g); }),
      hadiah: { bank: (d.hadiah.bank || '').trim(), norek: (d.hadiah.norek || '').trim(), atasNama: (d.hadiah.atasNama || '').trim() },
      musik: (d.musik || '').trim()
    };
    const payload = { id: u.id, slug: slug, jenis: u.jenis, tema: u.tema, judul: judul, status: status, data: data };
    E.busy = true;
    setEdBusy(true);
    Api.saveUndangan(payload).then(function (res) {
      let saved = (res && res.undangan) ? res.undangan : res;
      if (!saved || !saved.id) {
        saved = Object.assign({}, payload, { id: u.id || U.uid('u'), data: data, dibuat: new Date().toISOString(), diubah: new Date().toISOString() });
      }
      if (typeof saved.data === 'string') { try { saved.data = JSON.parse(saved.data); } catch (e) { saved.data = data; } }
      if (!saved.judul) saved.judul = judul;
      if (!saved.jenis) saved.jenis = u.jenis;
      if (!saved.tema) saved.tema = u.tema;
      state.editor = null;
      return loadData().then(function () {
        state.loading = false;
        if (status === 'terbit') {
          state.done = normalizeUndangan(saved);
          state.tab = 'undangan';
          U.toast('Undangan berhasil diterbitkan');
        } else {
          state.tab = 'undangan';
          U.toast(u.status === 'terbit' ? 'Undangan dipindah ke draft' : 'Draft undangan tersimpan');
        }
        render();
        window.scrollTo({ top: 0 });
      });
    }).catch(function (e) {
      E.busy = false;
      setEdBusy(false);
      U.toast('Gagal menyimpan: ' + e.message, 'err');
    });
  }

  /* ================= AKSI VIEW ================= */
  function go(tab) {
    if (!tabAllowed(tab)) tab = allowedTabs()[0] || 'dasbor';
    state.editor = null; state.done = null; state.tab = tab;
    try { history.replaceState(null, '', '#' + tab); } catch (e) { /* file:// */ }
    render();
    window.scrollTo({ top: 0 });
  }

  function handleEd(el) {
    const a = el.getAttribute('data-ed');
    if (state.done) {
      if (a === 'copy-done') { const inp = $('#doneLink'); if (inp) U.copyText(inp.value, 'Link undangan disalin'); return; }
      if (a === 'done-tamu') { state.tamuUndanganId = el.getAttribute('data-id'); state.done = null; go('tamu'); return; }
      if (a === 'back') { state.done = null; state.tab = tabAllowed('undangan') ? 'undangan' : (allowedTabs()[0] || 'dasbor'); render(); window.scrollTo({ top: 0 }); return; }
      return;
    }
    const E = state.editor; if (!E) return;
    switch (a) {
      case 'back': closeEditor(); break;
      case 'step': {
        const n = +el.getAttribute('data-step');
        if (n <= E.step) { E.step = n; renderEditor(); }
        else tryNext(n);
        break;
      }
      case 'next': tryNext(); break;
      case 'prev': E.step = Math.max(1, E.step - 1); renderEditor(); break;
      case 'jenis': changeJenis(el.getAttribute('data-jenis')); break;
      case 'tema': setTema(el.getAttribute('data-tema')); break;
      case 'add-acara': addAcara(); break;
      case 'del-acara': E.u.data.acara.splice(+el.getAttribute('data-i'), 1); renderEditor(); break;
      case 'add-kisah': E.u.data.kisah.push({ tanggal: '', judul: '', cerita: '' }); renderEditor(); break;
      case 'del-kisah': E.u.data.kisah.splice(+el.getAttribute('data-i'), 1); renderEditor(); break;
      case 'add-gal':
        if (E.u.data.galeri.length < 6) {
          E.u.data.galeri.push('');
          renderEditor();
          const ins = view.querySelectorAll('[data-bind^="galeri."]');
          if (ins.length) ins[ins.length - 1].focus();
        }
        break;
      case 'del-gal': E.u.data.galeri.splice(+el.getAttribute('data-i'), 1); renderEditor(); break;
      case 'save-draft': saveEditor('draft'); break;
      case 'publish': saveEditor('terbit'); break;
    }
  }

  function handleAct(el) {
    const a = el.getAttribute('data-act');
    const id = el.getAttribute('data-id');
    if (a && a.indexOf('toko-') === 0) { handleTokoAct(el); return; }
    if (a && a.indexOf('pengguna-') === 0) { handlePenggunaAct(el); return; }
    if (a === 'new') { if (state.user && state.user.peran === 'admin') openEditor(null); return; }
    if (a === 'edit') { const u = undanganById(id); if (u) openEditor(u); return; }
    if (a === 'tamu') { state.tamuUndanganId = id; go('tamu'); return; }
    if (a === 'copy-link') { const u = undanganById(id); if (u) U.copyText(linkUndangan(u.slug), 'Link undangan disalin'); return; }
    if (a === 'hapus') {
      twoStep(el, 'Yakin hapus?', function () {
        Api.deleteUndangan(id).then(function () {
          state.tamu = state.tamu.filter(function (t) { return t.undangan_id !== id; });
          state.rsvp = state.rsvp.filter(function (r) { return r.undangan_id !== id; });
          U.toast('Undangan dihapus');
          return loadData();
        }).then(function () {
          render();
        }).catch(function (e) { U.toast('Gagal menghapus: ' + e.message, 'err'); });
      });
    }
  }

  function handleTokoAct(el) {
    const a = el.getAttribute('data-act');
    const id = el.getAttribute('data-id');
    if (a === 'toko-new') {
      state.tokoEdit = { nama_toko: '', slug: '', wa: '', kota: '', tagline: '', rekening: '', harga_default: 100000, status: 'aktif' };
      go('toko');
      return;
    }
    if (a === 'toko-edit') {
      const t = tokoById(id);
      if (t) { state.tokoEdit = JSON.parse(JSON.stringify(t)); go('toko'); }
      return;
    }
    if (a === 'toko-cancel') { state.tokoEdit = null; render(); return; }
    if (a === 'toko-status') {
      const t = tokoById(id);
      if (!t) return;
      const next = t.status === 'aktif' ? 'nonaktif' : 'aktif';
      Api.saveToko(Object.assign({}, t, { status: next })).then(function () {
        U.toast(next === 'aktif' ? 'Toko diaktifkan' : 'Toko dinonaktifkan');
        return refresh();
      }).catch(function (e) { U.toast('Gagal mengubah status toko: ' + e.message, 'err'); });
    }
  }

  function handlePenggunaAct(el) {
    const a = el.getAttribute('data-act');
    const id = el.getAttribute('data-id');
    if (a === 'pengguna-new') {
      state.penggunaEdit = { nama: '', email: '', wa: '', peran: 'admin', toko_id: (state.toko[0] || {}).id || '', status: 'aktif' };
      go('pengguna');
      return;
    }
    if (a === 'pengguna-edit') {
      const p = state.pengguna.find(function (x) { return x.id === id; });
      if (p) { state.penggunaEdit = JSON.parse(JSON.stringify(p)); go('pengguna'); }
      return;
    }
    if (a === 'pengguna-cancel') { state.penggunaEdit = null; render(); return; }
    if (a === 'pengguna-status') {
      const p = state.pengguna.find(function (x) { return x.id === id; });
      if (!p) return;
      const next = p.status === 'aktif' ? 'nonaktif' : 'aktif';
      Api.savePengguna(Object.assign({}, p, { status: next })).then(function () {
        U.toast(next === 'aktif' ? 'Akun diaktifkan' : 'Akun dinonaktifkan');
        return refresh();
      }).catch(function (e) { U.toast('Gagal mengubah status akun: ' + e.message, 'err'); });
      return;
    }
    if (a === 'pengguna-hapus') {
      twoStep(el, 'Yakin hapus?', function () {
        Api.deletePengguna(id).then(function () {
          U.toast('Pengguna dihapus');
          return refresh();
        }).catch(function (e) { U.toast('Gagal menghapus pengguna: ' + e.message, 'err'); });
      });
    }
  }

  function setOrderStatus(sel) {
    const id = sel.getAttribute('data-ord-status');
    const val = sel.value;
    sel.disabled = true;
    Api.setPesananStatus(id, val).then(function (res) {
      const p = state.pesanan.find(function (x) { return x.id === id; });
      if (p) p.status = (res && res.pesanan && res.pesanan.status) || val;
      U.toast('Status pesanan: ' + STATUS_LABEL[val]);
      render();
    }).catch(function (e) {
      sel.disabled = false;
      U.toast('Gagal mengubah status: ' + e.message, 'err');
    });
  }

  function handleOrdBatal(el) {
    const id = el.getAttribute('data-ord-batal');
    twoStep(el, 'Yakin batalkan?', function () {
      Api.setPesananStatus(id, 'batal').then(function () {
        const p = state.pesanan.find(function (x) { return x.id === id; });
        if (p) p.status = 'batal';
        U.toast('Pesanan dibatalkan');
        render();
      }).catch(function (e) { U.toast('Gagal membatalkan: ' + e.message, 'err'); });
    });
  }

  function handleTamuAction(el) {
    if (el.getAttribute('data-tamu') === 'copy-all') {
      const cur = undanganById(state.tamuUndanganId); if (!cur) return;
      const list = state.tamu.filter(function (t) { return t.undangan_id === cur.id; });
      if (!list.length) { U.toast('Belum ada tamu untuk disalin', 'err'); return; }
      const text = list.map(function (t) { return t.nama + ': ' + personalLink(cur, t.nama); }).join('\n');
      U.copyText(text, list.length + ' link tamu disalin');
      return;
    }
    const id = el.getAttribute('data-id');
    const t = state.tamu.find(function (x) { return x.id === id; });
    if (!t) return;
    const u = undanganById(t.undangan_id);
    const a = el.getAttribute('data-tamu');
    if (a === 'wa') {
      if (t.status !== 'terkirim') {
        t.status = 'terkirim';
        Api.updateTamu(Object.assign({}, t, { status: 'terkirim' })).then(function () {
          render();
        }).catch(function () { /* status lokal tetap diperbarui */ });
      }
      return;
    }
    if (a === 'link') { if (u) U.copyText(personalLink(u, t.nama), 'Link untuk ' + t.nama + ' disalin'); return; }
    if (a === 'hapus') {
      twoStep(el, 'Hapus?', function () {
        Api.deleteTamu(t.id).then(function () {
          state.tamu = state.tamu.filter(function (x) { return x.id !== t.id; });
          U.toast('Tamu "' + t.nama + '" dihapus');
          render();
        }).catch(function (e) { U.toast('Gagal menghapus tamu: ' + e.message, 'err'); });
      });
    }
  }

  function handleSet(el) {
    if (el.getAttribute('data-set') !== 'reset') return;
    twoStep(el, 'Yakin reset?', function () {
      Api.resetDemo();
      state.tamuSearch = ''; state.tamuUndanganId = ''; state.orderFilter = 'semua';
      state.user = null; state.tokoEdit = null; state.penggunaEdit = null;
      state.orderToko = '';
      state.tab = 'dasbor'; state.authMode = 'login';
      render();
      U.toast('Data demo dikembalikan ke contoh awal');
    });
  }

  function onViewClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    const au = t.closest('[data-auth]');
    if (au) { state.authMode = au.getAttribute('data-auth'); authError(''); render(); return; }
    const dm = t.closest('[data-demo-email]');
    if (dm) {
      const em = $('#authEmail'), ps = $('#authPass'), form = $('#authForm');
      if (em && ps && form) {
        em.value = dm.getAttribute('data-demo-email');
        ps.value = dm.getAttribute('data-demo-pass');
        clearErr(em); clearErr(ps); authError('');
        form.dispatchEvent(new Event('submit', { cancelable: true }));
      }
      return;
    }
    const ob = t.closest('[data-ord-batal]'); if (ob) { handleOrdBatal(ob); return; }
    const act = t.closest('[data-act]'); if (act) { handleAct(act); return; }
    const ed = t.closest('[data-ed]'); if (ed) { handleEd(ed); return; }
    const tm = t.closest('[data-tamu]'); if (tm) { handleTamuAction(tm); return; }
    const of = t.closest('[data-ord-filter]'); if (of) { state.orderFilter = of.getAttribute('data-ord-filter'); render(); return; }
    const sb = t.closest('[data-set]'); if (sb) { handleSet(sb); return; }
  }

  function onViewInput(e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'tamuSearch') { state.tamuSearch = t.value; filterTamuRows(); return; }
    const bind = t.closest ? t.closest('[data-bind]') : null;
    if (bind) onBind(bind);
  }

  function onViewChange(e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'tamuSelect') { state.tamuUndanganId = t.value; render(); return; }
    if (t.id === 'ordToko') { state.orderToko = t.value; render(); return; }
    if (t.getAttribute && t.getAttribute('data-ord-status')) { setOrderStatus(t); return; }
    const bind = t.closest ? t.closest('[data-bind]') : null;
    if (bind) onBind(bind);
  }

  /* ================= INIT ================= */
  function init() {
    view = $('#view');
    U.hydrateIcons();
    const y = $('#yearNow'); if (y) y.textContent = new Date().getFullYear();
    const params = new URLSearchParams(location.search);
    renderTabs();

    document.addEventListener('click', function (e) {
      const t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-logout]')) { logout(); return; }
      const nw = t.closest('[data-new]');
      if (nw) { if (state.user && state.user.peran === 'admin') openEditor(null); return; }
      const nav = t.closest('[data-nav]');
      if (nav) { go(nav.getAttribute('data-nav')); }
    });
    window.addEventListener('hashchange', function () {
      const tab = (location.hash || '').replace('#', '');
      if (state.user && tabAllowed(tab) && !state.editor && !state.done && tab !== state.tab) {
        state.tab = tab;
        render();
      }
    });
    view.addEventListener('click', onViewClick);
    view.addEventListener('input', onViewInput);
    view.addEventListener('change', onViewChange);

    Api.me().then(function (u) {
      if (!u) { state.user = null; render(); return; }
      state.user = u;
      const h = (location.hash || '').replace('#', '');
      state.tab = tabAllowed(h) ? h : (allowedTabs()[0] || 'dasbor');
      return refresh().then(function () {
        const tema = params.get('tema'), jenis = params.get('jenis');
        if (state.user.peran === 'admin' && (tema || jenis)) openEditor(null, { tema: tema, jenis: jenis });
      });
    }).catch(function () {
      state.user = null;
      render();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
