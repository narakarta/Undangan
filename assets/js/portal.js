/* ============================================================
   PORTAL TOKO — direktori publik toko undangan (portal.html)
   ============================================================ */
(function () {
  const T = window.Themes;
  const U = window.UI;
  const esc = U.esc;
  const $ = U.$;

  U.hydrateIcons();
  const yearEl = $('#yearNow');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Topbar: scroll + menu mobile ---------- */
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

  /* ---------- Data ---------- */
  const grid = $('#portalGrid');
  const countEl = $('#portalCount');
  const searchEl = $('#portalSearch');
  let semua = [];

  function initials(nama) {
    const p = String(nama || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return '?';
    return (p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase();
  }
  function temaNama(id) {
    return id && T.list.some(function (t) { return t.id === id; }) ? T.byId(id).nama : '';
  }
  function jenisLabel(id) {
    return (T.JENIS[id] || {}).label || 'Undangan';
  }
  function coverHTML(t) {
    const tema = t.tema && T.list.some(function (x) { return x.id === t.tema; }) ? T.byId(t.tema) : null;
    if (!tema) {
      return '<div class="ptr-card__cover ptr-card__cover--empty"><b>' + esc(initials(t.nama_toko)) + '</b></div>';
    }
    const data = T.sampleData(t.jenis || 'nikah', tema.id);
    return '<a class="ptr-card__cover" href="' + esc(tokoUrl(t.slug)) + '" tabindex="-1" aria-hidden="true">' +
      T.coverHTML(tema, data, { mini: true }) + '</a>';
  }
  function tokoUrl(slug) {
    return 'toko.html?toko=' + encodeURIComponent(slug || '');
  }

  function cardHTML(t) {
    const waMsg = 'Halo ' + (t.nama_toko || 'admin') + ', saya menemukan toko Anda di Portal Cuanin. Saya mau tanya tentang undangan digital.';
    const tema = temaNama(t.tema);
    const meta = (t.undangan_terbit || 0) + ' undangan terbit' + (tema ? ' · tema ' + esc(tema) : '');
    return '<article class="ptr-card">' +
      coverHTML(t) +
      '<div class="ptr-card__body">' +
        '<div class="ptr-card__head"><h3>' + esc(t.nama_toko) + '</h3>' +
          (t.kota ? '<span class="ptr-card__kota">' + esc(t.kota) + '</span>' : '') + '</div>' +
        (t.tagline ? '<p class="ptr-card__tag">' + esc(t.tagline) + '</p>' : '') +
        '<div class="ptr-card__meta">' + esc(jenisLabel(t.jenis)) + ' · ' + meta + '</div>' +
        '<div class="ptr-card__foot">' +
          '<span class="ptr-card__price">Mulai<b>' + esc(U.rupiah(t.harga_default)) + '</b></span>' +
          '<div class="ptr-card__actions">' +
            '<a class="btn btn--primary btn--xs" href="' + esc(tokoUrl(t.slug)) + '">Lihat Toko</a>' +
            (t.wa ? '<a class="btn btn--wa btn--xs" href="' + esc(U.waLink(t.wa, waMsg)) + '" target="_blank" rel="noopener">' + U.icon('wa', 13) + ' Chat</a>' : '') +
          '</div>' +
        '</div>' +
      '</div></article>';
  }

  function emptyBlock(title, text) {
    return '<div class="ptr-empty"><div class="empty"><div class="empty__ico">' + U.icon('store', 24) + '</div>' +
      '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
      '<a class="btn btn--ghost" href="index.html#daftar">Buka toko sendiri</a></div></div>';
  }

  function applyFilter() {
    const q = (searchEl && searchEl.value || '').trim().toLowerCase();
    const list = semua.filter(function (t) {
      return !q || (t.nama_toko + ' ' + (t.kota || '') + ' ' + (t.tagline || '')).toLowerCase().indexOf(q) >= 0;
    });
    if (countEl) {
      countEl.textContent = q
        ? list.length + ' dari ' + semua.length + ' toko'
        : semua.length + ' toko aktif';
    }
    if (!semua.length) { grid.innerHTML = emptyBlock('Belum ada toko aktif', 'Toko yang dibuka lewat Cuanin akan tampil di sini.'); return; }
    if (!list.length) { grid.innerHTML = emptyBlock('Toko tidak ditemukan', 'Coba kata kunci lain, misalnya nama toko atau kota.'); return; }
    grid.innerHTML = list.map(cardHTML).join('');
  }

  function load() {
    if (!window.Api || !Api.listTokoPublik) {
      grid.innerHTML = emptyBlock('Data belum tersedia', 'Aplikasi belum termuat dengan benar. Muat ulang halaman ini.');
      return;
    }
    Api.listTokoPublik().then(function (list) {
      semua = list || [];
      applyFilter();
    }).catch(function (e) {
      if (countEl) countEl.textContent = 'Gagal memuat';
      grid.innerHTML = emptyBlock('Gagal memuat toko', e.message || 'Coba muat ulang halaman ini.');
    });
    try {
      if (Api.catatKunjungan && !sessionStorage.getItem('cuanin_portal_visited')) {
        sessionStorage.setItem('cuanin_portal_visited', '1');
        Api.catatKunjungan('kunjungan', '').catch(function () { });
      }
    } catch (e) { /* mode privat */ }
  }

  if (searchEl) searchEl.addEventListener('input', U.debounce(applyFilter, 160));
  load();
})();
