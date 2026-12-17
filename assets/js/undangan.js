/* ============================================================
   HALAMAN UNDANGAN PUBLIK
   Parameter URL:
     ?u=<slug>[&kepada=Nama]      → undangan terbit (Google Sheets / demo)
     ?demo=<tema>&jenis=<jenis>   → contoh tema dengan data contoh
     ?preview=1                   → pratinjau dari editor aplikasi
   ============================================================ */
(function () {
  const T = window.Themes;
  const esc = T.esc;
  const root = document.getElementById('app');
  const params = new URLSearchParams(location.search);

  const state = {
    undangan: null, ucapan: [], mode: '', kepada: '', tamuId: '',
    countTimer: null, audio: null, theme: null, data: null
  };

  const BADGE = { hadir: ['Hadir', 'hadir'], tidak: ['Tidak Hadir', 'tidak'], ragu: ['Masih Ragu', 'ragu'] };

  function trackKey() {
    if (state.mode === 'demo') Api.catatKunjungan('lihat_tema').catch(function () {});
  }

  function renderError(title, msg, withHome) {
    document.body.classList.remove('is-locked');
    root.innerHTML = '<div class="inv-state"><div class="inv-state__card">' +
      '<h1>' + esc(title) + '</h1><p>' + esc(msg || '') + '</p>' +
      '<a class="btn btn--primary" href="index.html">' + (withHome ? 'Ke Halaman Utama' : 'Kembali ke Halaman Utama') + '</a>' +
      '</div></div>';
  }

  async function init() {
    try {
      const demo = params.get('demo');
      const slug = params.get('u') || params.get('undangan');
      const isPreview = params.get('preview') === '1';
      state.kepada = params.get('kepada') || params.get('to') || '';
      state.tamuId = params.get('tamu') || '';
      let undangan = null, ucapan = [];

      if (isPreview) {
        const raw = localStorage.getItem('cuanin_preview');
        if (!raw) return renderError('Pratinjau tidak ditemukan', 'Buka kembali pratinjau dari editor di aplikasi.');
        const p = JSON.parse(raw);
        undangan = { id: 'preview', slug: 'preview', tema: p.tema, jenis: p.jenis, judul: p.judul, data: p.data, status: 'draft' };
        state.mode = 'preview';
      } else if (demo) {
        const theme = T.byId(demo);
        const jenis = params.get('jenis') || 'nikah';
        undangan = { id: 'demo', slug: 'demo', tema: theme.id, jenis: jenis, judul: '', data: T.sampleData(jenis, theme.id), status: 'demo' };
        state.mode = 'demo';
        trackKey();
      } else if (slug) {
        const res = await Api.getUndangan(slug);
        if (!res) return renderError('Undangan tidak ditemukan', 'Tautan undangan mungkin salah ketik atau sudah tidak aktif.');
        undangan = res.undangan;
        ucapan = res.ucapan || [];
        state.mode = 'live';
      } else {
        return renderError('Tidak ada undangan yang dipilih', 'Halaman ini menampilkan undangan dari sebuah tautan. Kunjungi halaman utama untuk melihat contoh tema atau membuat undangan.', true);
      }

      if (typeof undangan.data === 'string') {
        try { undangan.data = JSON.parse(undangan.data); } catch (e) { undangan.data = {}; }
      }
      state.undangan = undangan;
      state.ucapan = ucapan;
      render();
    } catch (e) {
      renderError('Gagal memuat undangan', e.message || 'Terjadi kendala saat menghubungi server.');
    }
  }

  /* ---------- Potongan HTML isi undangan ---------- */
  function initials(nama) {
    const parts = String(nama || '').replace(/,.*$/, '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function personHTML(m, jenis, label) {
    if (!m || (!m.nama && !m.lengkap)) return '';
    const nama = m.lengkap || m.nama;
    const pendek = T.namaPendek(m.nama || m.lengkap);
    const ortu = (m.ortu || '').trim();
    return '<div class="inv-person">' +
      '<div class="inv-person__ava">' + (m.foto ? '<img src="' + esc(m.foto) + '" alt="' + esc(nama) + '" loading="lazy">' : esc(initials(nama))) + '</div>' +
      '<div class="inv-person__full">' + esc(nama) + '</div>' +
      (ortu ? '<div class="inv-person__ortu">' + esc(jenis.ortuLabel) + ' ' + esc(ortu) + '</div>' : '') +
      (m.ig ? '<div class="inv-person__ig">' + esc(m.ig) + '</div>' : '') +
      '</div>';
  }

  function coupleHTML(data, jenis) {
    const list = (data.mempelai || []).filter(function (m) { return m && (m.nama || m.lengkap); });
    if (!list.length) return '';
    if (list.length === 1) {
      return '<section class="inv-sec inv-reveal" id="mempelai"><div class="inv-title"><span class="inv-title__script">Mempelai</span><h2 class="inv-title__h">' + esc(jenis.label) + '</h2></div>' +
        '<div class="inv-card inv-couple">' + personHTML(list[0], jenis) + '</div></section>';
    }
    return '<section class="inv-sec inv-reveal" id="mempelai"><div class="inv-title"><span class="inv-title__script">Mempelai</span><h2 class="inv-title__h">Kedua Mempelai</h2></div>' +
      '<div class="inv-card inv-couple">' +
      personHTML(list[0], jenis) +
      '<div class="inv-couple__amp">&amp;</div>' +
      personHTML(list[1], jenis) +
      '</div></section>';
  }

  function gcalUrl(ev, judul) {
    const d = T.parseISO(ev.tanggal);
    if (!d) return '#';
    function hm(s, def) {
      const m = /^(\d{1,2})[:.](\d{2})/.exec(String(s || ''));
      return m ? [+m[1], +m[2]] : def;
    }
    const a = hm(ev.jam, [9, 0]);
    const b = hm(ev.selesai, [(a[0] + 1) % 24, a[1]]);
    function pad(x) { return String(x).padStart(2, '0'); }
    function fmt(h, mi) { return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(h) + pad(mi) + '00'; }
    const text = encodeURIComponent((ev.judul || 'Acara') + (judul ? ' — ' + judul : ''));
    const loc = encodeURIComponent([ev.tempat, ev.alamat].filter(Boolean).join(', '));
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + text +
      '&dates=' + fmt(a[0], a[1]) + '/' + fmt(b[0], b[1]) + '&location=' + loc;
  }

  function mapsUrl(ev) {
    if (ev.maps && /^https?:\/\//.test(ev.maps)) return ev.maps;
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([ev.tempat, ev.alamat].filter(Boolean).join(', ') || 'Lokasi acara');
  }

  function eventsHTML(data) {
    const list = (data.acara || []).filter(function (a) { return a && (a.tanggal || a.tempat || a.judul); });
    if (!list.length) return '';
    let h = '<section class="inv-sec inv-reveal" id="acara"><div class="inv-title"><span class="inv-title__script">Rangkaian Acara</span><h2 class="inv-title__h">Waktu &amp; Tempat</h2></div>';
    list.forEach(function (ev) {
      const jam = UI.fmtJam(ev.jam);
      const selesai = UI.fmtJam(ev.selesai);
      const waktu = jam ? (jam + (selesai ? ' – ' + selesai : '')) : '';
      h += '<div class="inv-event">' +
        '<div class="inv-event__name">' + esc(ev.judul || 'Acara') + '</div>' +
        '<div class="inv-event__sep"></div>' +
        '<div class="inv-event__date">' + esc(T.tanggalPanjang(ev.tanggal)) + '</div>' +
        (waktu ? '<div class="inv-event__time">' + esc(waktu) + '</div>' : '') +
        (ev.tempat ? '<div class="inv-event__place">' + esc(ev.tempat) + '</div>' : '') +
        (ev.alamat ? '<div class="inv-event__addr">' + esc(ev.alamat) + '</div>' : '') +
        '<div class="inv-event__btns">' +
        '<a class="btn-inv" href="' + esc(mapsUrl(ev)) + '" target="_blank" rel="noopener">' + UI.icon('pin', 14) + ' Buka Peta</a>' +
        '<a class="btn-inv btn-inv--solid" href="' + esc(gcalUrl(ev, data.judul)) + '" target="_blank" rel="noopener">' + UI.icon('cal', 14) + ' Simpan ke Kalender</a>' +
        '</div></div>';
    });
    return h + '</section>';
  }

  function storyHTML(data) {
    const list = (data.kisah || []).filter(function (k) { return k && (k.judul || k.cerita); });
    if (!list.length) return '';
    let h = '<section class="inv-sec inv-reveal" id="kisah"><div class="inv-title"><span class="inv-title__script">Cerita Kami</span><h2 class="inv-title__h">Kisah Cinta</h2></div><div class="inv-card">';
    list.forEach(function (k) {
      h += '<div class="inv-story__item">' +
        (k.tanggal ? '<div class="inv-story__date">' + esc(T.tanggalPendek(k.tanggal) || k.tanggal) + '</div>' : '') +
        '<div class="inv-story__judul">' + esc(k.judul || '') + '</div>' +
        (k.cerita ? '<div class="inv-story__cerita">' + esc(k.cerita) + '</div>' : '') +
        '</div>';
    });
    return h + '</div></section>';
  }

  function galleryHTML(data, theme) {
    const imgs = (data.galeri || []).filter(function (u) { return u && /^https?:\/\//.test(u); });
    const m = (data.mempelai || []).filter(function (x) { return x && (x.nama || x.lengkap); });
    let inner = '';
    if (imgs.length) {
      inner = imgs.map(function (u, i) {
        return '<div class="inv-gal__item"><img src="' + esc(u) + '" alt="Galeri ' + (i + 1) + '" loading="lazy"></div>';
      }).join('');
    } else {
      const ini = m.length >= 2
        ? T.namaPendek(m[0].nama || m[0].lengkap).charAt(0) + ' & ' + T.namaPendek(m[1].nama || m[1].lengkap).charAt(0)
        : initials(m[0] && (m[0].nama || m[0].lengkap));
      const tgl = ((data.acara || [])[0] || {}).tanggal ? T.tanggalNumerik(data.acara[0].tanggal) : '';
      inner = '<div class="inv-gal__item"><div class="inv-gal__ph">' + esc(ini) + '</div></div>' +
        '<div class="inv-gal__item"><div class="inv-gal__ph">' + esc(tgl || 'With Love') + '</div></div>' +
        '<div class="inv-gal__item"><div class="inv-gal__ph">' + esc(m.length >= 2 ? 'Forever' : theme.nama) + '</div></div>';
    }
    return '<section class="inv-sec inv-reveal" id="galeri"><div class="inv-title"><span class="inv-title__script">Momen</span><h2 class="inv-title__h">Galeri</h2></div>' +
      '<div class="inv-gal">' + inner + '</div></section>';
  }

  function giftHTML(data) {
    const g = data.hadiah || {};
    if (!g.norek) return '';
    return '<section class="inv-sec inv-reveal" id="hadiah"><div class="inv-title"><span class="inv-title__script">Tanda Kasih</span><h2 class="inv-title__h">Kirim Hadiah</h2></div>' +
      '<div class="inv-card inv-gift">' +
      '<p style="font-size:.86rem;color:var(--muted);line-height:1.6;margin-bottom:.9rem">Doa restu Anda adalah hadiah terindah bagi kami. Namun jika ingin memberi tanda kasih, dapat melalui:</p>' +
      '<div class="inv-gift__bank">' + esc(g.bank || 'Rekening') + '</div>' +
      '<div class="inv-gift__norek" id="norekText">' + esc(g.norek) + '</div>' +
      (g.atasNama ? '<div class="inv-gift__an">a.n. ' + esc(g.atasNama) + '</div>' : '<div class="inv-gift__an"></div>') +
      '<button type="button" class="btn-inv btn-inv--solid" id="btnCopyRek">' + UI.icon('copy', 14) + ' Salin Nomor Rekening</button>' +
      '</div></section>';
  }

  function badgeHTML(r) {
    const b = BADGE[r.kehadiran] || BADGE.ragu;
    return '<span class="inv-ucapan__badge inv-ucapan__badge--' + b[1] + '">' + b[0] + '</span>';
  }

  function ucapanItemHTML(r) {
    const jml = r.kehadiran === 'hadir' && Number(r.jumlah) > 0 ? ' · ' + Number(r.jumlah) + ' orang' : '';
    return '<div class="inv-ucapan__item">' +
      '<div class="inv-ucapan__ava">' + esc(initials(r.nama)) + '</div>' +
      '<div style="min-width:0">' +
      '<div class="inv-ucapan__head"><span class="inv-ucapan__name">' + esc(r.nama || 'Tamu') + '</span>' + badgeHTML(r) +
      '<span class="inv-ucapan__time">' + esc(UI.relativeTime(r.waktu)) + jml + '</span></div>' +
      (r.ucapan ? '<div class="inv-ucapan__text">' + esc(r.ucapan) + '</div>' : '') +
      '</div></div>';
  }

  function ucapanListHTML() {
    if (!state.ucapan.length) return '<div class="inv-ucapan__empty">Belum ada ucapan. Jadilah yang pertama memberikan doa terbaik!</div>';
    return state.ucapan.map(ucapanItemHTML).join('');
  }

  function rsvpHTML(data, jenis, kepada) {
    const first = ((data.acara || [])[0] || {}).tanggal;
    return '<section class="inv-sec inv-reveal" id="rsvp"><div class="inv-title"><span class="inv-title__script">RSVP</span><h2 class="inv-title__h">Konfirmasi &amp; Ucapan</h2></div>' +
      '<p class="inv-rsvp__note">' + (first ? 'Mohon konfirmasi kehadiran Anda sebelum ' + esc(T.tanggalPanjang(first)) + '.' : 'Mohon konfirmasi kehadiran dan titipkan doa terbaik Anda.') + '</p>' +
      '<div class="inv-card">' +
      '<form class="inv-form" id="rsvpForm" novalidate>' +
      '<div><label class="inv-lbl" for="rsvpNama">Nama</label><input class="inv-input" id="rsvpNama" name="nama" type="text" maxlength="60" placeholder="Nama Anda" autocomplete="name" value="' + esc(kepada || '') + '">' +
      '<p class="inv-err" id="errNama" hidden style="color:#b42318;font-size:.78rem;font-weight:600;margin-top:5px"></p></div>' +
      '<div><label class="inv-lbl">Kehadiran</label>' +
      '<div class="inv-attend" role="radiogroup" aria-label="Konfirmasi kehadiran">' +
      '<label><input type="radio" name="kehadiran" value="hadir"><span>Hadir</span></label>' +
      '<label><input type="radio" name="kehadiran" value="tidak"><span>Tidak Hadir</span></label>' +
      '<label><input type="radio" name="kehadiran" value="ragu"><span>Masih Ragu</span></label>' +
      '</div><p class="inv-err" id="errHadir" hidden style="color:#b42318;font-size:.78rem;font-weight:600;margin-top:5px"></p></div>' +
      '<div id="jumlahWrap" hidden><label class="inv-lbl" for="rsvpJumlah">Jumlah Orang</label>' +
      '<select class="inv-select" id="rsvpJumlah" name="jumlah">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<option value="' + n + '">' + n + ' orang</option>'; }).join('') +
      '</select></div>' +
      '<div><label class="inv-lbl" for="rsvpUcapan">Ucapan &amp; Doa</label><textarea class="inv-textarea" id="rsvpUcapan" name="ucapan" maxlength="400" placeholder="Tuliskan ucapan dan doa terbaik Anda…"></textarea></div>' +
      '<button type="submit" class="inv-submit" id="rsvpSubmit">' + UI.icon('send', 16) + ' Kirim Konfirmasi</button>' +
      '<p id="rsvpDone" hidden style="text-align:center;font-size:.86rem;font-weight:600;color:var(--accent)"></p>' +
      '</form>' +
      '<div class="inv-ucapan" id="ucapanList">' + ucapanListHTML() + '</div>' +
      '</div></section>';
  }

  /* ---------- Render halaman ---------- */
  function render() {
    const u = state.undangan;
    const data = u.data || {};
    const theme = T.byId(u.tema || data.tema);
    const jenisKey = T.JENIS[data.jenis || u.jenis] ? (data.jenis || u.jenis) : 'nikah';
    const jenis = T.JENIS[jenisKey];
    state.theme = theme; state.data = data; state.jenis = jenis;

    const vars = T.themeVars(theme);
    document.body.style.background = 'var(--bg)';
    const judul = data.judul || u.judul || 'Undangan Digital';
    document.title = judul + ' — Undangan Digital';

    const namaUntukUndangan = (data.mempelai || []).filter(function (m) { return m && (m.nama || m.lengkap); })
      .map(function (m) { return T.namaPendek(m.nama || m.lengkap); }).join(' & ');

    /* Cover */
    const coverHTML = T.coverHTML(theme, data, { kepada: state.kepada || 'Tamu Undangan' })
      .replace('class="tcover ', 'class="tcover tcover--full ');

    const tag = state.mode === 'demo'
      ? '<div class="preview-tag">Contoh tema <b>' + esc(theme.nama) + '</b> · <a href="toko.html">Pesan tema ini</a></div>'
      : state.mode === 'preview'
        ? '<div class="preview-tag"><b>Pratinjau</b> · <a href="app.html">Kembali ke aplikasi</a></div>'
        : '';

    /* Isi */
    const acara0 = (data.acara || [])[0] || {};
    const salam = jenisKey === 'ulangtahun' ? 'Selamat Datang!' : "Assalamu'alaikum Warahmatullahi Wabarakatuh";
    let mainHTML = '';

    mainHTML += '<header class="inv-hero inv-reveal">' +
      '<div class="inv-hero__salam">' + esc(salam) + '</div>' +
      '</header>';

    if (data.quote) {
      mainHTML += '<section class="inv-quote inv-reveal"><p>' + esc(data.quote) + '</p>' +
        (data.quoteSumber ? '<span>' + esc(data.quoteSumber) + '</span>' : '') + '</section>';
    }

    mainHTML += '<section class="inv-sec inv-reveal" id="countdown"><div class="inv-count" id="countGrid">' +
      '<div class="inv-count__box"><div class="inv-count__num" data-cd="d">--</div><div class="inv-count__lbl">Hari</div></div>' +
      '<div class="inv-count__box"><div class="inv-count__num" data-cd="h">--</div><div class="inv-count__lbl">Jam</div></div>' +
      '<div class="inv-count__box"><div class="inv-count__num" data-cd="m">--</div><div class="inv-count__lbl">Menit</div></div>' +
      '<div class="inv-count__box"><div class="inv-count__num" data-cd="s">--</div><div class="inv-count__lbl">Detik</div></div>' +
      '</div></section>';

    mainHTML += coupleHTML(data, jenis);
    mainHTML += eventsHTML(data);
    mainHTML += storyHTML(data);
    mainHTML += galleryHTML(data, theme);
    mainHTML += giftHTML(data);
    mainHTML += rsvpHTML(data, jenis, state.kepada);

    mainHTML += '<footer class="inv-foot">' +
      '<p class="inv-foot__kata">Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.</p>' +
      '<div class="inv-foot__salam">' + (jenisKey === 'ulangtahun' ? 'Sampai Jumpa!' : 'Wassalamu\'alaikum Warahmatullahi Wabarakatuh') + '</div>' +
      '<div class="inv-foot__names">' + esc(namaUntukUndangan || judul) + '</div>' +
      '<a class="inv-foot__credit" href="index.html" target="_blank" rel="noopener">Dibuat dengan <b>' + esc(window.CUANIN_CONFIG.BRAND) + '</b></a>' +
      '</footer>';

    root.innerHTML =
      '<div class="cover-wrap" id="coverWrap" style="' + vars + '">' +
      '<div class="cover-stage">' + coverHTML + '</div>' +
      '<div class="cover-cta">' +
      '<p class="cover-cta__note">Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara kami.</p>' +
      '<button type="button" class="cover-open" id="btnOpen">' + UI.icon('mail', 17) + ' Buka Undangan</button>' +
      '</div></div>' +
      tag +
      '<main class="inv" id="invMain" style="' + vars + '" hidden>' +
      '<div class="inv-bg-deco"></div>' + mainHTML + '</main>' +
      (data.musik && /^https?:\/\//.test(data.musik)
        ? '<button type="button" class="music-btn" id="musicBtn" hidden aria-label="Putar / hentikan musik">' +
          '<svg class="ico ico--on" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>' +
          '<svg class="ico ico--off" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 8v8l6-4-6-4Z" fill="currentColor" stroke="none"/></svg>' +
          '</button>'
        : '');

    bind();
    startCountdown(acara0);
  }

  /* ---------- Interaksi ---------- */
  function bind() {
    const coverWrap = document.getElementById('coverWrap');
    const btnOpen = document.getElementById('btnOpen');
    const invMain = document.getElementById('invMain');

    btnOpen.addEventListener('click', function () {
      const tc = coverWrap.querySelector('.tcover');
      if (tc) tc.classList.add('is-open');
      startMusic();
      setTimeout(function () {
        document.body.classList.remove('is-locked');
        invMain.hidden = false;
        window.scrollTo(0, 0);
        initReveal();
        coverWrap.classList.add('is-leaving');
        setTimeout(function () { if (coverWrap.parentNode) coverWrap.parentNode.removeChild(coverWrap); }, 950);
      }, 420);
    });

    // Simpan ke kalender & peta memakai <a target=_blank>; tidak perlu handler.

    const copyRek = document.getElementById('btnCopyRek');
    if (copyRek) {
      copyRek.addEventListener('click', function () {
        const norek = ((state.data.hadiah || {}).norek || '').toString();
        if (norek) UI.copyText(norek, 'Nomor rekening disalin');
      });
    }

    const form = document.getElementById('rsvpForm');
    if (form) {
      const radios = form.querySelectorAll('input[name="kehadiran"]');
      const jumlahWrap = document.getElementById('jumlahWrap');
      const errNama = document.getElementById('errNama');
      const errHadir = document.getElementById('errHadir');
      const namaInput = document.getElementById('rsvpNama');
      const done = document.getElementById('rsvpDone');
      const submit = document.getElementById('rsvpSubmit');

      radios.forEach(function (r) {
        r.addEventListener('change', function () {
          jumlahWrap.hidden = r.value !== 'hadir' || !r.checked;
          if (r.checked) { errHadir.hidden = true; errHadir.textContent = ''; }
        });
      });
      namaInput.addEventListener('input', function () { errNama.hidden = true; errNama.textContent = ''; });

      form.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        done.hidden = true;
        const nama = namaInput.value.trim();
        const picked = form.querySelector('input[name="kehadiran"]:checked');
        let ok = true;
        if (!nama) { errNama.textContent = 'Nama wajib diisi.'; errNama.hidden = false; ok = false; }
        if (!picked) { errHadir.textContent = 'Pilih salah satu konfirmasi kehadiran.'; errHadir.hidden = false; ok = false; }
        if (!ok) return;

        const rsvp = {
          undangan_id: state.undangan.id || state.undangan.slug,
          tamu_id: state.tamuId || '',
          nama: nama,
          kehadiran: picked.value,
          jumlah: picked.value === 'hadir' ? Number(document.getElementById('rsvpJumlah').value) : 0,
          ucapan: document.getElementById('rsvpUcapan').value.trim()
        };

        if (state.mode === 'preview') {
          UI.toast('Mode pratinjau: konfirmasi tidak disimpan');
          return;
        }

        if (state.mode === 'demo') {
          // Contoh tema: simpan lokal di browser saja
          const local = Object.assign({ id: UI.uid('r'), waktu: new Date().toISOString() }, rsvp);
          state.ucapan.unshift(local);
          document.getElementById('ucapanList').innerHTML = ucapanListHTML();
          form.reset();
          jumlahWrap.hidden = true;
          done.textContent = 'Terima kasih! Konfirmasi Anda tersimpan (contoh tema).';
          done.hidden = false;
          UI.toast('Terima kasih! Konfirmasi terkirim');
          return;
        }

        submit.disabled = true;
        const label = submit.innerHTML;
        submit.textContent = 'Mengirim…';
        try {
          const res = await Api.kirimRsvp(rsvp);
          state.ucapan = (res && res.ucapan) || state.ucapan;
          document.getElementById('ucapanList').innerHTML = ucapanListHTML();
          form.reset();
          jumlahWrap.hidden = true;
          done.textContent = 'Terima kasih! Konfirmasi & doa Anda sudah kami terima.';
          done.hidden = false;
          UI.toast('Terima kasih! Konfirmasi terkirim');
        } catch (e) {
          errNama.textContent = 'Gagal mengirim: ' + e.message + '. Coba lagi sebentar.';
          errNama.hidden = false;
        } finally {
          submit.disabled = false;
          submit.innerHTML = label;
        }
      });
    }
  }

  function initReveal() {
    const els = document.querySelectorAll('.inv-reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  function startCountdown(acara0) {
    const grid = document.getElementById('countGrid');
    if (!grid) return;
    const d = T.parseISO(acara0 && acara0.tanggal);
    let target = null;
    if (d) {
      const m = /^(\d{1,2})[:.](\d{2})/.exec(String(acara0.jam || '09:00'));
      d.setHours(m ? +m[1] : 9, m ? +m[2] : 0, 0, 0);
      target = d;
    }
    function tick() {
      if (!target) { grid.innerHTML = '<div class="inv-count__done" style="grid-column:1/-1">Segera hadir</div>'; return; }
      const diff = target.getTime() - Date.now();
      if (diff <= 0) {
        if (state.countTimer) { clearInterval(state.countTimer); state.countTimer = null; }
        grid.innerHTML = '<div class="inv-count__done" style="grid-column:1/-1">Alhamdulillah, acara telah berlangsung.</div>';
        return;
      }
      const s = Math.floor(diff / 1000);
      const vals = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
      Object.keys(vals).forEach(function (k) {
        const el = grid.querySelector('[data-cd="' + k + '"]');
        if (el) el.textContent = vals[k];
      });
    }
    tick();
    state.countTimer = setInterval(tick, 1000);
  }

  function startMusic() {
    const data = state.data || {};
    if (!data.musik || !/^https?:\/\//.test(data.musik)) return;
    const btn = document.getElementById('musicBtn');
    if (!btn) return;
    if (!state.audio) {
      state.audio = new Audio(data.musik);
      state.audio.loop = true;
      state.audio.volume = 0.7;
    }
    btn.hidden = false;
    function setPlaying(on) {
      btn.classList.toggle('is-playing', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    btn.addEventListener('click', function () {
      if (state.audio.paused) { state.audio.play().then(function () { setPlaying(true); }).catch(function () {}); }
      else { state.audio.pause(); setPlaying(false); }
    });
    state.audio.play().then(function () { setPlaying(true); }).catch(function () { setPlaying(false); });
  }

  init();
})();
