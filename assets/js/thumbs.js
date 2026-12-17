/* ============================================================
   KARTU TEMA — thumbnail cover + info, dipakai di landing & toko
   ============================================================ */
(function () {
  const T = window.Themes;

  function urlContoh(themeId, jenis) {
    return 'undangan.html?demo=' + encodeURIComponent(themeId) + '&jenis=' + encodeURIComponent(jenis || 'nikah');
  }

  function cardHTML(theme, opts) {
    opts = opts || {};
    const jenis = opts.jenis || 'nikah';
    const sample = T.sampleData(jenis, theme.id);
    const href = urlContoh(theme.id, jenis);
    const harga = opts.harga != null ? opts.harga : theme.harga;
    const cta = opts.cta === 'use'
      ? '<a class="btn btn--primary btn--sm" href="app.html?tema=' + encodeURIComponent(theme.id) + '&jenis=' + encodeURIComponent(jenis) + '">Pakai tema ini</a>'
      : '<a class="btn btn--wa btn--sm js-order-tema" href="' + href + '" data-theme="' + theme.id + '">Pesan</a>';
    return '<article class="theme-card" data-theme="' + theme.id + '" data-kategori="' + T.esc(theme.kategori) + '">' +
      '<a class="theme-card__thumb" href="' + href + '" target="_blank" rel="noopener" aria-label="Lihat contoh tema ' + T.esc(theme.nama) + '">' +
      T.coverHTML(theme, sample, { mini: true }) +
      '</a>' +
      '<div class="theme-card__body">' +
      '<span class="theme-card__cat">' + T.esc(theme.kategori) + '</span>' +
      '<h3 class="theme-card__name">' + T.esc(theme.nama) + '</h3>' +
      '<p class="theme-card__desc">' + T.esc(theme.desc) + '</p>' +
      '<div class="theme-card__foot">' +
      '<div class="theme-card__price">' + window.UI.rupiah(harga) + ' <small>harga jual</small></div>' +
      '</div>' +
      '<div class="theme-card__actions">' +
      '<a class="btn btn--ghost btn--sm" href="' + href + '" target="_blank" rel="noopener">Lihat contoh</a>' +
      cta +
      '</div>' +
      '</div></article>';
  }

  window.Thumbs = { urlContoh: urlContoh, cardHTML: cardHTML };
})();
