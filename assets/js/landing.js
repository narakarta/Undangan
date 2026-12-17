/* ============================================================
   LANDING PAGE — interaksi beranda penjualan Cuanin
   ============================================================ */
(function () {
  const CFG = window.CUANIN_CONFIG;
  const T = window.Themes;
  const U = window.UI;
  const PAKET = CFG.PAKET || {};
  const $ = U.$;
  const $$ = U.$$;

  function isoLocal(d) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dd;
  }
  function isoPlus(n) { const d = new Date(); d.setDate(d.getDate() + n); return isoLocal(d); }

  /* ---------- Ikon & tahun ---------- */
  U.hydrateIcons();
  const yearEl = $('#yearNow');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Header: scroll + menu mobile ---------- */
  const topbar = $('#topbar');
  function onScroll() { topbar.classList.toggle('is-scrolled', window.scrollY > 8); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const burger = $('#burger');
  const nav = $('#navMenu');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      const open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Angka tema & harga dari konfigurasi ---------- */
  const statTema = $('#statTema');
  if (statTema) statTema.textContent = T.list.length;
  const normal = PAKET.hargaNormal || 697000;
  const promo = PAKET.hargaPromo || 197000;
  const hemat = Math.max(0, Math.round((1 - promo / normal) * 100));
  if ($('#hematPersen')) $('#hematPersen').textContent = hemat;
  if ($('#hargaNormal')) $('#hargaNormal').textContent = U.rupiah(normal);
  if ($('#hargaPromo')) $('#hargaPromo').textContent = U.rupiah(promo);
  if ($('#totalBayar')) $('#totalBayar').textContent = U.rupiah(promo);
  if ($('#daftarSubmit')) {
    // biarkan ikon di dalam tombol
    const btn = $('#daftarSubmit');
    btn.innerHTML = 'Bayar ' + U.rupiah(promo) + ' Sekarang ' + U.icon('arrow', 18);
  }

  /* ---------- Hero: ponsel dengan tema berganti ---------- */
  const heroPhone = $('#heroPhone');
  if (heroPhone) {
    const heroIds = ['sakura', 'tirai-tulip', 'lentera-malam', 'adat-jawa', 'puri-mawar'];
    let heroIdx = 0;
    function heroRender() {
      const theme = T.byId(heroIds[heroIdx % heroIds.length]);
      heroPhone.innerHTML = T.coverHTML(theme, T.sampleData('nikah', theme.id));
    }
    heroRender();
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) {
      setInterval(function () {
        if (document.hidden) return;
        const cur = heroPhone.querySelector('.tcover');
        heroIdx++;
        if (!cur) { heroRender(); return; }
        cur.classList.add('is-swap');
        setTimeout(function () {
          const theme = T.byId(heroIds[heroIdx % heroIds.length]);
          heroPhone.innerHTML = T.coverHTML(theme, T.sampleData('nikah', theme.id));
          const next = heroPhone.querySelector('.tcover');
          if (next) {
            next.style.opacity = '0';
            requestAnimationFrame(function () { requestAnimationFrame(function () { next.style.opacity = ''; }); });
          }
        }, 460);
      }, 3600);
    }
  }

  /* ---------- Demo interaktif aplikasi ---------- */
  const trialScreen = $('#trialScreen');
  const trialOpen = $('#trialOpen');
  if (trialScreen) {
    const inPria = $('#trialPria');
    const inWanita = $('#trialWanita');
    const inTgl = $('#trialTanggal');
    const chips = $$('.trial-theme-chip');
    let trialTema = 'taman-nila';
    inTgl.value = isoPlus(45);
    inTgl.min = isoLocal(new Date());

    function trialRender() {
      const d = T.sampleData('nikah', trialTema);
      const wanita = (inWanita.value || '').trim() || 'Rina';
      const pria = (inPria.value || '').trim() || 'Dimas';
      d.tema = trialTema;
      d.mempelai[0].nama = wanita;
      d.mempelai[0].lengkap = wanita;
      d.mempelai[1].nama = pria;
      d.mempelai[1].lengkap = pria;
      d.judul = 'The Wedding of ' + wanita + ' & ' + pria;
      const tgl = inTgl.value || isoPlus(45);
      d.acara.forEach(function (a) { a.tanggal = tgl; });
      trialScreen.innerHTML = T.coverHTML(T.byId(trialTema), d);
      if (trialOpen) trialOpen.href = 'undangan.html?demo=' + encodeURIComponent(trialTema) + '&jenis=nikah';
    }
    [inPria, inWanita, inTgl].forEach(function (el) {
      if (el) el.addEventListener('input', trialRender);
    });
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        chips.forEach(function (x) { x.classList.remove('is-active'); });
        c.classList.add('is-active');
        trialTema = c.getAttribute('data-tema') || 'taman-nila';
        trialRender();
      });
    });
    trialRender();
  }

  /* ---------- Toko mini (mock browser) ---------- */
  const miniGrid = $('#miniShopGrid');
  function renderMiniShop(store) {
    if (!miniGrid) return;
    const s = Object.assign({}, CFG.TOKO_DEFAULT, store || {});
    const nameEl = $('#mockShopName');
    if (nameEl) nameEl.textContent = s.nama_toko || 'Toko Undangan';
    const urlEl = $('#mockUrl');
    if (urlEl) urlEl.textContent = (U.slugify(s.nama_toko || 'toko-undangan') || 'toko-undangan').replace(/-/g, '') + '.cuanin.id';
    const ids = ['puri-mawar', 'sakura', 'tirai-tulip'];
    const hargaTema = s.harga_tema || {};
    miniGrid.innerHTML = ids.map(function (id) {
      const theme = T.byId(id);
      const harga = hargaTema[id] != null ? hargaTema[id] : (s.harga_default || theme.harga);
      return '<div class="mini-shop__card">' +
        '<a href="undangan.html?demo=' + encodeURIComponent(id) + '&jenis=nikah" target="_blank" rel="noopener" aria-label="Contoh tema ' + U.esc(theme.nama) + '">' +
        T.coverHTML(theme, T.sampleData('nikah', id), { mini: true }) + '</a>' +
        '<div class="mini-shop__card-body"><b>' + U.esc(theme.nama) + '</b><span>' + U.rupiah(harga) + '</span></div>' +
        '</div>';
    }).join('');
  }
  renderMiniShop(null);
  if (window.Api && Api.getStore) {
    Api.getStore().then(renderMiniShop).catch(function () { });
  }

  /* ---------- Galeri tema + filter kategori ---------- */
  const chipsWrap = $('#themeChips');
  const grid = $('#themesGrid');
  if (chipsWrap && grid) {
    const cats = ['Semua'].concat(T.KATEGORI);
    chipsWrap.innerHTML = cats.map(function (c, i) {
      return '<button type="button" class="chip' + (i === 0 ? ' is-active' : '') + '" data-kat="' + (i === 0 ? '' : U.esc(c)) + '">' + U.esc(c) + '</button>';
    }).join('');
    grid.innerHTML = T.list.map(function (t) { return window.Thumbs.cardHTML(t, { cta: 'use' }); }).join('');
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

  /* ---------- Kalkulator cuan ---------- */
  const rHarga = $('#calcHarga');
  const rJumlah = $('#calcJumlah');
  if (rHarga && rJumlah) {
    const BIAYA_KUOTA = 15000, KUOTA_GRATIS = PAKET.kuota || 30;
    function fillRange(el) {
      const pct = ((el.value - el.min) / (el.max - el.min)) * 100;
      el.style.setProperty('--fill', pct + '%');
    }
    function calc() {
      const h = +rHarga.value, j = +rJumlah.value;
      const bulanan = h * j;
      const kuota = Math.max(0, j - KUOTA_GRATIS) * BIAYA_KUOTA;
      $('#calcHargaVal').textContent = U.rupiah(h);
      $('#calcJumlahVal').textContent = j + ' pesanan';
      $('#calcBulan').textContent = U.rupiah(bulanan);
      $('#calcTahun').textContent = U.rupiah(bulanan * 12);
      $('#calcKuota').textContent = U.rupiah(kuota);
      fillRange(rHarga); fillRange(rJumlah);
    }
    rHarga.addEventListener('input', calc);
    rJumlah.addEventListener('input', calc);
    calc();
  }

  /* ---------- Hitung mundur harga promo (sampai akhir hari ini) ---------- */
  const cdH = $('#cdH'), cdM = $('#cdM'), cdS = $('#cdS');
  if (cdH) {
    function tick() {
      const now = new Date();
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      let ms = end - now;
      if (ms < 0) ms += 86400000;
      const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
      cdH.textContent = String(h).padStart(2, '0');
      cdM.textContent = String(m).padStart(2, '0');
      cdS.textContent = String(s).padStart(2, '0');
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Link WhatsApp admin ---------- */
  const waAdmin = CFG.WA_ADMIN || '6281234567890';
  const waFaq = $('#waAdminFaq'), waFooter = $('#waAdminFooter');
  if (waFaq) waFaq.href = U.waLink(waAdmin, 'Halo admin ' + CFG.BRAND + ', saya mau tanya-tanya dulu tentang usaha undangan digital.');
  if (waFooter) waFooter.href = U.waLink(waAdmin, 'Halo admin ' + CFG.BRAND + ', saya mau tanya tentang aplikasi undangan digital.');

  /* ---------- FAQ: buka satu, tutup yang lain ---------- */
  const faqItems = $$('.faq details');
  faqItems.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      faqItems.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- Formulir pendaftaran ---------- */
  const form = $('#daftarForm');
  if (form) {
    const fNama = $('#fNama'), fWa = $('#fWa'), fEmail = $('#fEmail'), fToko = $('#fToko');
    const inNama = $('#dfNama'), inWa = $('#dfWa'), inEmail = $('#dfEmail'), inToko = $('#dfToko');
    const promoWrap = $('#promoWrap'), promoToggle = $('#promoToggle'), inPromo = $('#dfPromo');
    const btn = $('#daftarSubmit');

    promoToggle.addEventListener('click', function () {
      promoWrap.hidden = !promoWrap.hidden;
      promoToggle.textContent = promoWrap.hidden ? 'Punya kode promo? Klik di sini' : 'Tutup kode promo';
      if (!promoWrap.hidden) inPromo.focus();
    });

    function setErr(fieldEl, msg) {
      fieldEl.classList.toggle('has-err', !!msg);
      const e = fieldEl.querySelector('.err');
      if (e) e.textContent = msg || '';
    }
    function validate() {
      let first = null;
      const nama = inNama.value.trim();
      if (nama.length < 2) { setErr(fNama, 'Nama wajib diisi, minimal 2 huruf.'); first = first || inNama; }
      else setErr(fNama, '');

      const waRaw = inWa.value.trim();
      const waDigits = waRaw.replace(/\D/g, '');
      const waNorm = U.normalizePhone(waRaw);
      if (!waRaw) { setErr(fWa, 'Nomor WhatsApp wajib diisi.'); first = first || inWa; }
      else if (!/^(08|628|8)\d{7,13}$/.test(waDigits) || waNorm.length < 10 || waNorm.length > 15) {
        setErr(fWa, 'Nomor WhatsApp tidak valid. Contoh: 081234567890.'); first = first || inWa;
      } else setErr(fWa, '');

      const email = inEmail.value.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setErr(fEmail, 'Format email tidak valid. Contoh: nama@email.com'); first = first || inEmail; }
      else setErr(fEmail, '');

      if (inToko.value.trim().length > 50) { setErr(fToko, 'Nama usaha maksimal 50 karakter.'); first = first || inToko; }
      else setErr(fToko, '');

      return first;
    }
    [inNama, inWa, inEmail, inToko].forEach(function (inp) {
      inp.addEventListener('input', function () {
        const f = inp.closest('.field');
        if (f && f.classList.contains('has-err')) setErr(f, '');
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const bad = validate();
      if (bad) { bad.focus(); return; }

      const lead = {
        nama: inNama.value.trim(),
        wa: U.normalizePhone(inWa.value),
        email: inEmail.value.trim(),
        toko: inToko.value.trim(),
        paket: PAKET.nama || 'Aplikasi Usaha Undangan Digital',
        tema: '',
        harga: promo,
        pesan: inPromo.value.trim() ? 'Kode promo: ' + inPromo.value.trim().toUpperCase() : ''
      };
      btn.disabled = true;
      const oldHTML = btn.innerHTML;
      btn.textContent = 'Memproses…';

      Api.daftar(lead).then(function () {
        const card = form.closest('.form-card');
        $('#formWrap').hidden = true;
        $('#formSuccess').hidden = false;
        $('#successName').textContent = lead.nama.split(' ')[0];
        const isDemo = window.Api.isDemo ? Api.isDemo() : true;
        $('#successDemo').hidden = !isDemo;
        const waText = 'Halo admin ' + CFG.BRAND + ', saya *' + lead.nama + '* baru saja mendaftar paket *' + lead.paket + '* (' + U.rupiah(promo) + ').' +
          (lead.toko ? '\nNama usaha: ' + lead.toko : '') +
          (lead.pesan ? '\n' + lead.pesan : '') +
          '\nMohon info langkah pembayarannya. Terima kasih.';
        $('#successWa').href = U.waLink(waAdmin, waText);
        U.hydrateIcons($('#formSuccess'));
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        U.toast('Pendaftaran terkirim!');
      }).catch(function (err) {
        btn.disabled = false;
        btn.innerHTML = oldHTML;
        U.toast('Gagal mengirim pendaftaran: ' + (err && err.message ? err.message : 'coba lagi'), 'err');
      });
    });
  }

  /* ---------- Animasi muncul saat di-scroll ---------- */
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
})();
