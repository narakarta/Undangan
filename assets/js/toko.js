/* ============================================================
   TOKO KATALOG — etalase undangan milik penjual
   ============================================================ */
(function () {
  const CFG = window.CUANIN_CONFIG;
  const T = window.Themes;
  const U = window.UI;
  const $ = U.$;
  const $$ = U.$$;

  U.hydrateIcons();
  const yearEl = $('#yearNow');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Header: scroll + menu mobile ---------- */
  const topbar = $('#topbar');
  function onScroll() { topbar.classList.toggle('is-scrolled', window.scrollY > 8); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  const burger = $('#burger'), nav = $('#navMenu');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      const open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- FAQ: buka satu, tutup yang lain ---------- */
  const faqItems = $$('.faq details');
  faqItems.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      faqItems.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- Animasi muncul ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (r) { io.observe(r); });
  } else {
    reveals.forEach(function (r) { r.classList.add('is-in'); });
  }

  /* ---------- Kipas cover di hero ---------- */
  const fan = $('#heroFan');
  if (fan) {
    ['puri-mawar', 'sakura', 'tirai-tulip', 'adat-jawa'].forEach(function (id) {
      const theme = T.byId(id);
      const card = document.createElement('div');
      card.className = 'store-hero__fan-card';
      card.innerHTML = T.coverHTML(theme, T.sampleData('nikah', id), { mini: true });
      fan.appendChild(card);
    });
  }
  if ($('#statTemaToko')) $('#statTemaToko').textContent = T.list.length;

  /* ---------- Muat data toko ---------- */
  const SLUG = new URLSearchParams(location.search).get('toko') || '';
  let store = Object.assign({}, CFG.TOKO_DEFAULT);
  let akun = null;
  let shopReady = null;

  function hargaTema(theme) {
    const ht = store.harga_tema || {};
    if (ht[theme.id] != null && ht[theme.id] !== '') return Number(ht[theme.id]);
    return Number(theme.harga || store.harga_default || 0);
  }

  function waUmum() {
    return U.waLink(store.wa, 'Halo ' + (store.nama_toko || 'admin') + ', saya mau tanya tentang undangan digital.');
  }

  function applyStore(s) {
    store = Object.assign({}, CFG.TOKO_DEFAULT, s || {});
    const nama = store.nama_toko || 'Toko Undangan';
    const initial = (nama.trim()[0] || 'T').toUpperCase();
    document.title = nama + ' — Undangan Digital' + (store.kota ? ' · ' + store.kota : '');
    if ($('#storeName')) $('#storeName').textContent = nama;
    if ($('#storeMark')) $('#storeMark').textContent = initial;
    if ($('#heroStore')) $('#heroStore').textContent = nama;
    if ($('#heroKota')) $('#heroKota').textContent = store.kota || 'Indonesia';
    if ($('#footStore')) $('#footStore').textContent = nama;
    if ($('#footStore2')) $('#footStore2').textContent = nama;
    if ($('#footMark')) $('#footMark').textContent = initial;
    if ($('#footTagline')) $('#footTagline').textContent = store.tagline || '';
    if ($('#footKota')) $('#footKota').textContent = store.kota || '';

    // Judul hero dari tagline: bagian setelah koma terakhir dibuat miring
    if ($('#heroTitle') && store.tagline) {
      const tg = store.tagline.trim();
      const i = tg.lastIndexOf(',');
      if (i > 0) {
        $('#heroTitle').innerHTML = U.esc(tg.slice(0, i + 1)) + ' <span class="serif">' + U.esc(tg.slice(i + 1).trim()) + '</span>';
      } else {
        $('#heroTitle').textContent = tg;
      }
    }
    // Semua link WhatsApp umum
    const waHref = waUmum();
    $$('.js-wa').forEach(function (a) { a.href = waHref; });
  }

  function renderCatalog() {
    const chipsWrap = $('#shopChips');
    const grid = $('#shopGrid');
    if (!chipsWrap || !grid) return;
    const cats = ['Semua'].concat(T.KATEGORI);
    chipsWrap.innerHTML = cats.map(function (c, i) {
      return '<button type="button" class="chip' + (i === 0 ? ' is-active' : '') + '" data-kat="' + (i === 0 ? '' : U.esc(c)) + '">' + U.esc(c) + '</button>';
    }).join('');
    grid.innerHTML = T.list.map(function (t) {
      return window.Thumbs.cardHTML(t, { harga: hargaTema(t), cta: 'order' });
    }).join('');
    if (!chipsWrap.dataset.bound) {
      chipsWrap.dataset.bound = '1';
      chipsWrap.addEventListener('click', function (e) {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        $$('.chip', chipsWrap).forEach(function (x) { x.classList.toggle('is-active', x === chip); });
        const kat = chip.getAttribute('data-kat');
        $$('.theme-card', grid).forEach(function (card) {
          card.hidden = !!kat && card.getAttribute('data-kategori') !== kat;
        });
      });
    }
  }

  function renderOrderHandler() {
    const grid = $('#shopGrid');
    if (!grid || grid.dataset.orderBound) return;
    grid.dataset.orderBound = '1';
    grid.addEventListener('click', function (e) {
      const btn = e.target.closest('.js-order-tema');
      if (!btn) return;
      e.preventDefault();
      const card = btn.closest('.theme-card');
      const themeId = btn.getAttribute('data-theme') || (card && card.getAttribute('data-theme'));
      const theme = T.byId(themeId);
      const harga = hargaTema(theme);
      const nama = store.nama_toko || 'Admin';
      const msg = 'Halo ' + nama + ', saya mau pesan undangan digital.' +
        (akun ? '\nNama saya: ' + akun.nama : '') +
        '\nTema: ' + theme.nama + ' (' + theme.kategori + ')' +
        '\nHarga: ' + U.rupiah(harga) +
        '\nContoh: ' + location.href.replace(/toko\.html.*$/, '') + window.Thumbs.urlContoh(theme.id, 'nikah') +
        '\n\nData acara saya:\n- Nama acara:\n- Nama mempelai / yang berulang tahun:\n- Tanggal:\n- Tempat:';
      const href = U.waLink(store.wa, msg);
      // Catat pesanan (best effort) lalu buka WhatsApp
      if (window.Api && Api.pesan) {
        Api.pesan({
          nama: akun ? akun.nama : '', wa: akun ? akun.wa : '', email: akun ? akun.email : '',
          toko: nama, toko_slug: store.slug || SLUG, tema: theme.id, harga: harga,
          paket: 'Undangan ' + theme.nama, pesan: 'Pesanan dari katalog toko (via tombol Pesan).'
        }).catch(function () { });
      }
      window.open(href, '_blank', 'noopener');
    });
  }

  function renderMissing() {
    document.title = 'Toko tidak ditemukan — Cuanin';
    if ($('#storeName')) $('#storeName').textContent = 'Toko tidak ditemukan';
    if ($('#storeMark')) $('#storeMark').textContent = '?';
    if ($('#heroStore')) $('#heroStore').textContent = 'Toko tidak ditemukan';
    if ($('#heroKota')) $('#heroKota').textContent = 'Alamat toko mungkin salah atau toko sudah nonaktif';
    if ($('#heroTitle')) $('#heroTitle').innerHTML = 'Toko tidak ditemukan. <span class="serif">Lihat toko lain di portal.</span>';
    const lead = $('.store-hero__lead');
    if (lead) lead.textContent = 'Alamat toko mungkin salah ketik atau tokonya sudah nonaktif. Jelajahi toko undangan yang aktif di portal Cuanin, lalu pilih yang paling cocok.';
    const fan = $('#heroFan'); if (fan) fan.innerHTML = '';
    const stats = $('.store-hero__stats'); if (stats) stats.hidden = true;
    const cta = $('.store-hero .hero__cta');
    if (cta) cta.innerHTML = '<a class="btn btn--primary btn--lg" href="portal.html">' + U.icon('store', 18) + ' Lihat semua toko</a><a class="btn btn--ghost btn--lg" href="index.html">Beranda Cuanin</a>';
    const grid = $('#shopGrid');
    if (grid) {
      const sec = grid.closest('section');
      const notice = '<div class="store-missing"><div class="empty__ico">' + U.icon('store', 24) + '</div>' +
        '<h2 class="h3">Toko ini tidak tersedia</h2>' +
        '<p>Alamat toko mungkin salah ketik atau tokonya sudah dinonaktifkan pemiliknya. Kamu bisa memilih toko undangan lain yang aktif di portal.</p>' +
        '<a class="btn btn--primary" href="portal.html">' + U.icon('store', 16) + ' Lihat semua toko</a></div>';
      if (sec) sec.innerHTML = '<div class="wrap">' + notice + '</div>';
      else grid.innerHTML = notice;
    }
    const perks = $('.perks');
    if (perks) { const ps = perks.closest('section'); if (ps) ps.hidden = true; }
    try { document.querySelectorAll('.js-wa').forEach(function (a) { a.hidden = true; }); } catch (e) { }
  }

  function trackVisit(slug) {
    if (!window.Api || !Api.catatKunjungan) return;
    try {
      if (sessionStorage.getItem('cuanin_toko_visited')) return;
      sessionStorage.setItem('cuanin_toko_visited', '1');
      Api.catatKunjungan('kunjungan', slug || '').catch(function () { });
    } catch (e) { }
  }

  applyStore(null);
  renderCatalog();
  renderOrderHandler();

  if (window.Api && Api.getStore) {
    if (Api.me) Api.me().then(function (u) { if (u) akun = u; });
    shopReady = Api.getStore(SLUG || undefined).then(function (s) {
      if (!s) { renderMissing(); return; }
      applyStore(s);
      renderCatalog();
      renderOrderHandler();
      if (!SLUG) { try { history.replaceState(null, '', '?toko=' + encodeURIComponent(s.slug)); } catch (e) { /* file:// */ } }
      trackVisit(s.slug);
    }).catch(function () { });
  }
})();
