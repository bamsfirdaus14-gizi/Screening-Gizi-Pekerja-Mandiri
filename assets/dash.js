/* Dashboard Gizi Pekerja – data gabungan dari Apps Script (tanpa nama) */
(function () {
  'use strict';
  var API_URL = 'https://script.google.com/macros/s/AKfycbyqjwWjWSvtlDCHV05YqInkmX9FfmJ-7g8diJoW3PB1fhT0Jhu0Dk9RdVJElMpB_YFx/exec';
  var D = null, PERIODE = 'semua', GRAFIK = 'mingguan', PETA = 'imt';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var fmt = function (n) { return n == null ? '–' : Number(n).toLocaleString('id-ID'); };
  var pct = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var labelMinggu = function (k) { var p = k.split('-'); return Number(p[2]) + ' ' + BULAN[Number(p[1]) - 1]; };
  var labelBulan = function (k) { var p = k.split('-'); return BULAN[Number(p[1]) - 1] + ' ' + p[0].slice(2); };
  var simpan = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} } };

  /* ---------- masuk ---------- */
  function ambil(pin) {
    var b = $('tombolPin'), m = $('pesanPin');
    b.disabled = true; b.textContent = 'Memuat data…'; m.textContent = '';
    fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'dashWeb', args: [pin] }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var d = j && j.ok ? j.data : { ok: false, error: (j && j.error) || 'Server tidak menjawab.' };
        if (!d || !d.ok) throw new Error(d && d.error || 'Data tidak tersedia.');
        simpan.set('dashPin', pin); D = d; tampil();
      })
      .catch(function (e) {
        simpan.del('dashPin');
        $('gerbang').hidden = false; $('dash').hidden = true;
        m.textContent = e.message === 'Failed to fetch' ? 'Koneksi ke server gagal. Periksa sinyal lalu coba lagi.' : e.message;
      })
      .then(function () { b.disabled = false; b.textContent = 'Buka dashboard'; });
  }
  $('formPin').addEventListener('submit', function (e) { e.preventDefault(); ambil($('pin').value.trim()); });
  $('keluar').addEventListener('click', function () { simpan.del('dashPin'); location.reload(); });
  var pinLama = simpan.get('dashPin');
  if (pinLama) ambil(pinLama);

  /* ---------- tombol pilihan ---------- */
  function pasangTab(sel, attr, fn) {
    document.querySelectorAll(sel + ' button').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll(sel + ' button').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
        fn(b.getAttribute(attr));
      });
    });
  }
  pasangTab('.periode', 'data-p', function (v) { PERIODE = v; heroDanSkor(); flipKartu(); });
  pasangTab('#hTren + .tukar', 'data-g', function (v) { GRAFIK = v; grafik(); });
  pasangTab('#hPeta + .tukar', 'data-t', function (v) { PETA = v; treemap(); });

  function tampil() {
    $('gerbang').hidden = true; $('dash').hidden = false;
    $('heroSite').textContent = D.instansi + ' · ' + D.site;
    $('kakiWaktu').textContent = 'Data diperbarui ' + D.dibuat + ' WITA. Total ' + fmt(D.konsultasi.total) + ' kunjungan konsultasi (' + fmt(D.konsultasi.followUp) + ' follow up).';
    var L = D.link || {}, a = function (u, t) { return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(t) + '</a>' : ''; };
    $('kakiLink').innerHTML = [a(L.dataWeb, 'Semua angka dashboard ini di spreadsheet'), a(L.kepatuhan, 'Kepatuhan BMI per orang'), a(L.spreadsheet, 'Buka spreadsheet')].filter(Boolean).join(' · ') +
      (L.spreadsheet ? ' <span>(hanya untuk yang diberi akses spreadsheet)</span>' : '');
    $('linkBmi').innerHTML = L.kepatuhan ? 'Daftar nama, tanggal lapor terakhir, dan status tiap penerima: ' + a(L.kepatuhan, 'sheet Kepatuhan BMI') + (L.penerima ? ' · daftar penerima: ' + a(L.penerima, 'sheet Penerima Menu BMI') : '') : '';
    heroDanSkor(); banding(); grafik(); treemap(); bmi(); flipKartu(); followUp();
  }

  var namaPeriode = function () { return { semua: 'sejak awal', bulan: 'bulan ini', minggu: 'minggu ini' }[PERIODE]; };

  /* ---------- hero + oversized typography ---------- */
  function hitungNaik(el, akhir) {
    var mulai = 0, t0 = null, dur = 700;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(akhir); return; }
    function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur); el.textContent = fmt(Math.round(mulai + (akhir - mulai) * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  function heroDanSkor() {
    var k = D[PERIODE];
    hitungNaik($('heroN'), k.n);
    $('heroKalimat').innerHTML = k.n
      ? '<b>' + pct(k.imt27, k.n) + '%</b> mengalami obesitas (IMT &gt; 27), ' + (k.kurus ? '<b>' + fmt(k.kurus) + '</b> orang gizi kurang' : 'tidak ada yang gizi kurang') + ' – ' + namaPeriode() + '.'
      : 'Belum ada skrining ' + namaPeriode() + '.';
    $('heroTiga').innerHTML = [
      ['Obesitas berat (IMT > 30)', k.imt30, pct(k.imt30, k.n) + '%'],
      ['Perubahan positif', k.positif, k.dinilai ? 'dari ' + fmt(k.dinilai) + ' ditimbang ulang' : 'belum ada timbang ulang'],
      ['Ikut Program Fit', k.fit, 'dari ' + fmt(k.kandidatFit) + ' kandidat']
    ].map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + fmt(x[1]) + '<small>' + esc(x[2]) + '</small></dd></div>'; }).join('');
    $('heroCatatan').textContent = 'Satu pekerja dihitung sekali (skrining pertama). Follow up dihitung terpisah sebagai kunjungan konsultasi.';
    skorKartu(k);
  }

  /* ---------- score card ---------- */
  function spark(seri, key, warna) {
    var v = seri.map(function (x) { return x[key] || 0; }), mx = Math.max.apply(null, v.concat([1])), w = 160, h = 30, n = v.length;
    var pts = v.map(function (y, i) { return (i * w / (n - 1)).toFixed(1) + ',' + (h - 2 - y / mx * (h - 6)).toFixed(1); }).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="' + warna + '" stroke-width="2" points="' + pts + '" vector-effect="non-scaling-stroke"/></svg>';
  }
  function skorKartu(k) {
    $('subSkor').textContent = 'Periode: ' + namaPeriode() + ' · dari ' + fmt(k.n) + ' pekerja. Garis kecil = 12 bulan terakhir.';
    var K = [
      ['Obesitas (IMT > 27)', k.imt27, pct(k.imt27, k.n) + '% pekerja', 'merah', 'imt27', '#B9372C'],
      ['Obesitas II (IMT > 30)', k.imt30, pct(k.imt30, k.n) + '% pekerja', 'merah', 'imt30', '#B9372C'],
      ['Gizi kurang (IMT < 18,5)', k.kurus, pct(k.kurus, k.n) + '% pekerja', '', 'kurus', '#4A5864'],
      D.bmi ? ['Penerima menu BMI', D.bmi.n, (D.bmi.pctPatuh == null ? 'belum jatuh tempo lapor' : D.bmi.pctPatuh + '% patuh lapor diri') + ' · daftar aktif', 'biru', null, '#1D5FAD']
        : ['Penerima menu BMI', k.bmi, 'diisi ahli gizi di sheet Penilaian', 'biru', null, '#1D5FAD'],
      ['Perubahan positif', k.positif, k.dinilai ? pct(k.positif, k.dinilai) + '% dari yang ditimbang ulang' : 'belum ada timbang ulang', 'hijau', 'positif', '#2B7A4B'],
      ['Ikut Program Fit 3 bulan', k.fit, 'dari ' + fmt(k.kandidatFit) + ' kandidat (IMT > 27)', 'k3', 'fit', '#9A6B00'],
      ['Prioritas tinggi (P1)', k.p1, pct(k.p1, k.n) + '% pekerja', 'merah', 'p1', '#B9372C'],
      ['Perlu rujukan dokter', k.rujuk, 'tensi ≥ 160/100 atau gula tinggi', '', 'rujuk', '#4A5864']
    ];
    $('skor').innerHTML = K.map(function (x) {
      return '<article class="kartu ' + x[3] + '"><span class="lbl">' + esc(x[0]) + '</span><span class="nilai">' + fmt(x[1]) + '</span><span class="pct">' + esc(x[2]) + '</span>' +
        (x[4] ? spark(D.bulanan, x[4], x[5]) : '') + '</article>';
    }).join('');
  }

  /* ---------- comparison card ---------- */
  function banding() {
    var M = [['konsultasi', 'Kunjungan konsultasi', 'baik'], ['baru', 'Skrining baru', 'baik'], ['followUp', 'Follow up', 'baik'], ['imt27', 'Obesitas (IMT > 27)', 'netral'], ['p1', 'Prioritas tinggi (P1)', 'netral'], ['positif', 'Perubahan positif', 'baik']];
    function kartu(judul, s, lbl) {
      var a = s[s.length - 1] || {}, b = s[s.length - 2] || {};
      var baris = M.map(function (m) {
        var x = a[m[0]] || 0, y = b[m[0]] || 0, d = x - y, kls = d === 0 ? 'sama' : m[2] === 'netral' ? 'sama' : (d > 0 ? 'naik-baik' : 'turun-buruk');
        var teks = d === 0 ? 'sama' : (d > 0 ? '▲ ' : '▼ ') + Math.abs(d) + (y ? ' (' + (d > 0 ? '+' : '−') + Math.round(Math.abs(d) / y * 100) + '%)' : '');
        return '<tr><td>' + esc(m[1]) + '</td><td class="n">' + fmt(x) + '</td><td class="n lalu">' + fmt(y) + '</td><td class="d ' + kls + '">' + teks + '</td></tr>';
      }).join('');
      return '<article class="bd"><div class="bd-kepala"><div><b>' + esc(judul[0]) + '</b><span>' + esc(lbl(a.k || '')) + '</span></div><div><b>' + esc(judul[1]) + '</b><span>' + esc(lbl(b.k || '')) + '</span></div></div><table>' + baris + '</table></article>';
    }
    $('banding').innerHTML = kartu(['Minggu ini', 'Minggu lalu'], D.mingguan, function (k) { return k ? 'mulai ' + labelMinggu(k) : ''; }) +
      kartu(['Bulan ini', 'Bulan lalu'], D.bulanan, function (k) { return k ? labelBulan(k) : ''; });
  }

  /* ---------- grafik batang + garis ---------- */
  function grafik() {
    var S = D[GRAFIK], lbl = GRAFIK === 'mingguan' ? labelMinggu : labelBulan;
    var W = 1000, H = 300, L = 40, R = 16, T = 18, B = 44, n = S.length, cw = (W - L - R) / n;
    var mx = Math.max.apply(null, S.map(function (x) { return Math.max(x.konsultasi, x.imt27); }).concat([4]));
    var langkah = Math.ceil(mx / 4); mx = langkah * 4;
    var y = function (v) { return T + (H - T - B) * (1 - v / mx); };
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Jumlah konsultasi ' + (GRAFIK === 'mingguan' ? 'per minggu' : 'per bulan') + '">';
    for (var i = 0; i <= 4; i++) { var v = langkah * i; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#E8ECEF"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" font-size="12" text-anchor="end" fill="#76838E">' + v + '</text>'; }
    S.forEach(function (x, i) {
      var bx = L + i * cw + cw * 0.18, bw = cw * 0.64;
      g += '<rect x="' + bx + '" y="' + y(x.baru) + '" width="' + bw + '" height="' + (y(0) - y(x.baru)) + '" fill="#1D5FAD" rx="3"><title>' + lbl(x.k) + ': ' + x.baru + ' skrining baru</title></rect>';
      if (x.followUp) g += '<rect x="' + bx + '" y="' + y(x.konsultasi) + '" width="' + bw + '" height="' + (y(x.baru) - y(x.konsultasi)) + '" fill="#9DB9DF" rx="3"><title>' + lbl(x.k) + ': ' + x.followUp + ' follow up</title></rect>';
      if (x.konsultasi) g += '<text x="' + (bx + bw / 2) + '" y="' + (y(x.konsultasi) - 6) + '" font-size="12.5" font-weight="700" text-anchor="middle" fill="#1E2A33">' + x.konsultasi + '</text>';
      g += '<text x="' + (bx + bw / 2) + '" y="' + (H - B + 18) + '" font-size="12" text-anchor="middle" fill="#4A5864">' + lbl(x.k) + '</text>';
    });
    g += '<polyline fill="none" stroke="#B9372C" stroke-width="2.5" points="' + S.map(function (x, i) { return (L + i * cw + cw / 2) + ',' + y(x.imt27); }).join(' ') + '"/>';
    S.forEach(function (x, i) { g += '<circle cx="' + (L + i * cw + cw / 2) + '" cy="' + y(x.imt27) + '" r="3.5" fill="#fff" stroke="#B9372C" stroke-width="2"><title>' + lbl(x.k) + ': ' + x.imt27 + ' obesitas</title></circle>'; });
    $('grafik').innerHTML = g + '</svg>';
  }

  /* ---------- treemap (squarified) ---------- */
  function squarify(items, x, y, w, h) {
    var out = [], tot = items.reduce(function (a, b) { return a + b.v; }, 0); if (!tot) return out;
    var sisa = items.slice().sort(function (a, b) { return b.v - a.v; }).map(function (d) { return { d: d, a: d.v / tot * w * h }; });
    function worst(row, s) { var sum = 0, mx = 0, mn = Infinity; row.forEach(function (r) { sum += r.a; mx = Math.max(mx, r.a); mn = Math.min(mn, r.a); }); return Math.max(s * s * mx / (sum * sum), sum * sum / (s * s * mn)); }
    while (sisa.length) {
      var s = Math.min(w, h), row = [sisa[0]], i = 1;
      while (i < sisa.length && worst(row.concat([sisa[i]]), s) <= worst(row, s)) { row.push(sisa[i]); i++; }
      sisa = sisa.slice(i);
      var sum = row.reduce(function (a, r) { return a + r.a; }, 0);
      if (w >= h) { var cw = sum / h, cy = y; row.forEach(function (r) { var rh = r.a / cw; out.push({ d: r.d, x: x, y: cy, w: cw, h: rh }); cy += rh; }); x += cw; w -= cw; }
      else { var ch = sum / w, cx = x; row.forEach(function (r) { var rw = r.a / ch; out.push({ d: r.d, x: cx, y: y, w: rw, h: ch }); cx += rw; }); y += ch; h -= ch; }
    }
    return out;
  }
  var WARNA_IMT = { 'Kurus berat': '#4B3A8F', 'Kurus ringan': '#7A68C4', 'Normal': '#2B7A4B', 'Gemuk (BB lebih)': '#9A6B00', 'Obesitas I': '#C4503C', 'Obesitas II': '#8E2A22', 'Belum diukur': '#76838E' };
  function skalaObes(r) { var a = [29, 95, 173], b = [185, 55, 44], t = Math.min(1, r / 0.6); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  function treemap() {
    var el = $('treemap'), W = el.clientWidth, H = el.clientHeight, items;
    if (PETA === 'imt') {
      items = D.katIMT.map(function (x) { return { v: x[1], judul: x[0], ket: pct(x[1], D.semua.n) + '% pekerja', warna: WARNA_IMT[x[0]] || '#4A5864' }; });
      $('subPeta').textContent = 'Luas kotak = jumlah pekerja per kategori IMT (skrining pertama, semua periode).';
    } else {
      var src = PETA === 'dept' ? D.dept : D.mess;
      items = src.map(function (x) { return { v: x[1], judul: x[0].replace(/ \(.*\)$/, ''), ket: pct(x[2], x[1]) + '% obesitas', warna: skalaObes(x[2] / x[1]) }; });
      $('subPeta').textContent = PETA === 'dept' ? 'Luas kotak = jumlah pekerja per departemen; makin merah = makin banyak obesitas (IMT > 27).'
        : 'Hanya pekerja yang mengisi Program Fit (data mess). Luas = jumlah pekerja; makin merah = makin banyak obesitas.';
    }
    if (!items.length) { el.innerHTML = '<p class="kosong">Belum ada data untuk ditampilkan.</p>'; return; }
    el.innerHTML = squarify(items, 0, 0, W, H).map(function (r) {
      var kecil = r.w < 120 || r.h < 80;
      return '<div class="tm' + (kecil ? ' kecil' : '') + '" style="left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;background:' + r.d.warna + '" title="' + esc(r.d.judul + ': ' + r.d.v + ' (' + r.d.ket + ')') + '">' +
        '<span>' + esc(r.d.judul) + '</span>' + (r.w > 60 && r.h > 50 ? '<div><b>' + fmt(r.d.v) + '</b>' + (kecil ? '' : '<br><small>' + esc(r.d.ket) + '</small>') + '</div>' : '') + '</div>';
    }).join('');
  }
  var ukuranLama = 0;
  window.addEventListener('resize', function () { if (D && Math.abs(window.innerWidth - ukuranLama) > 40) { ukuranLama = window.innerWidth; treemap(); } });

  /* ---------- penerima menu BMI & kepatuhan ---------- */
  var WARNA_ST = { 'Patuh': '#2B7A4B', 'Terlambat': '#9A6B00', 'Tidak lapor': '#B9372C', 'Belum pernah lapor': '#7A1F18', 'Belum jatuh tempo': '#9AA5AE' };
  function bmi() {
    var B = D.bmi; $('secBmi').hidden = !B; if (!B) return;
    $('subBmi').textContent = B.n + ' penerima aktif (rata-rata ' + fmt(B.rataDurasi) + ' hari). Aturan lapor: isi skrining paling lambat ' + B.aturan.pertama + ' hari setelah mulai, lalu Follow up setiap ' + B.aturan.berkala + ' hari. Dicocokkan lewat NRP, tanpa menampilkan nama.';
    $('bmiPct').textContent = B.pctPatuh == null ? '–' : B.pctPatuh + '%';
    $('bmiPctKet').textContent = 'patuh lapor (' + B.patuh + ' dari ' + B.jatuhTempo + ' yang sudah jatuh tempo)';
    $('bmiStatus').innerHTML = '<div class="batang-tumpuk" role="img" aria-label="' + esc(B.status.map(function (x) { return x[0] + ' ' + x[1]; }).join(', ')) + '">' +
      B.status.filter(function (x) { return x[1]; }).map(function (x) { return '<div style="flex:' + x[1] + ';background:' + WARNA_ST[x[0]] + '">' + x[1] + '</div>'; }).join('') + '</div>' +
      '<div style="margin-top:10px">' + B.status.map(function (x) { return '<div class="st-baris"><span><i style="background:' + WARNA_ST[x[0]] + '"></i>' + esc(x[0]) + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>';
    $('bmiMess').innerHTML = B.mess.map(function (m) {
      var p = m[3] ? Math.round(m[2] / m[3] * 100) : null;
      return '<div class="bar-baris"><span>' + esc(m[0]) + '</span><div class="trek" title="' + esc(m[2] + ' patuh dari ' + m[3] + ' jatuh tempo (' + m[1] + ' penerima)') + '"><div style="width:' + (p || 0) + '%;background:' + (p >= 80 ? '#2B7A4B' : p >= 50 ? '#9A6B00' : '#B9372C') + '"></div></div><b>' + (p == null ? '–' : p + '%') + ' <span style="color:#76838E;font-weight:500">/' + m[1] + '</span></b></div>';
    }).join('') + '<p class="kecil" style="margin-top:8px">% patuh dari penerima yang sudah jatuh tempo; angka kecil = jumlah penerima.</p>';
    var mx = Math.max.apply(null, B.durasi.map(function (d) { return d[1]; }).concat([1]));
    $('bmiDurasi').innerHTML = B.durasi.map(function (d) { return '<div class="bar-baris"><span>' + esc(d[0]) + '</span><div class="trek"><div style="width:' + Math.round(d[1] / mx * 100) + '%;background:#1D5FAD"></div></div><b>' + d[1] + '</b></div>'; }).join('');
    $('bmiBB').innerHTML = B.dBB.n ? 'Dari <b>' + B.dBB.n + '</b> penerima yang sudah lapor ≥ 2 kali: rata-rata perubahan BB <b>' + (B.dBB.rata > 0 ? '+' : '') + String(B.dBB.rata).replace('.', ',') + ' kg</b>, ' + B.dBB.turun + ' orang BB turun.'
      : 'Perubahan BB muncul setelah penerima lapor minimal 2 kali.';
  }

  /* ---------- flip card ---------- */
  function flipKartu() {
    var k = D[PERIODE];
    var F = [
      ['P1 · Prioritas tinggi', '#B9372C', k.p1, pct(k.p1, k.n) + '% pekerja ' + namaPeriode(), 'Apa artinya', 'Banyak faktor risiko sekaligus (obesitas berat, tensi/gula tinggi, pola makan berisiko) atau gizi kurang berat.', 'Konsultasi tatap muka dalam 1–2 minggu, pantau tiap 2–4 minggu, tawarkan Program Fit.'],
      ['P2 · Prioritas sedang', '#9A6B00', k.p2, pct(k.p2, k.n) + '% pekerja ' + namaPeriode(), 'Apa artinya', 'Ada beberapa faktor risiko yang perlu diperbaiki sebelum berkembang menjadi penyakit.', 'Konsultasi dalam 1 bulan, edukasi pola makan, skrining ulang 3 bulan.'],
      ['P3 · Prioritas rendah', '#2B7A4B', k.p3, pct(k.p3, k.n) + '% pekerja ' + namaPeriode(), 'Apa artinya', 'Status gizi dan kebiasaan makan umumnya baik.', 'Pertahankan kebiasaan, edukasi umum, skrining ulang 6 bulan.'],
      ['Rujukan dokter', '#1E2A33', k.rujuk, 'perlu ke klinik site ' + namaPeriode(), 'Kapan dirujuk', 'Tensi ≥ 160/100, gula darah puasa ≥ 200 (atau ≥ 126 tanpa diagnosis diabetes), atau gizi kurang berat.', 'Ahli gizi mengarahkan ke dokter/klinik site; konseling gizi berjalan setelah ada arahan dokter.']
    ];
    $('flip').innerHTML = F.map(function (x, i) {
      return '<button class="fc" type="button" aria-pressed="false" aria-label="' + esc(x[0] + ': ' + x[2] + '. Ketuk untuk penjelasan') + '"><div class="fc-isi">' +
        '<div class="fc-muka"><span class="tag" style="background:' + x[1] + '">' + esc(x[0]) + '</span><span class="nilai">' + fmt(x[2]) + '</span><span class="ket">' + esc(x[3]) + '</span><span class="putar">Ketuk untuk penjelasan</span></div>' +
        '<div class="fc-belakang"><b>' + esc(x[4]) + '</b><p>' + esc(x[5]) + '</p><b>Tindakan</b><p>' + esc(x[6]) + '</p></div></div></button>';
    }).join('');
    document.querySelectorAll('.fc').forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); }); });
  }

  /* ---------- follow up ---------- */
  function followUp() {
    var t = D.tren, s = t.status, tot = t.klien;
    if (!tot) { $('fuPanel').innerHTML = '<p class="kosong">Belum ada klien yang melakukan follow up. Tren muncul setelah klien mengisi skrining kedua.</p>'; return; }
    var seg = [['Membaik', s.Membaik, '#2B7A4B'], ['Tetap', s.Tetap, '#76838E'], ['Memburuk', s.Memburuk, '#B9372C']];
    $('fuPanel').innerHTML = '<div><p class="sub" style="margin-bottom:8px">Status ' + fmt(tot) + ' klien yang sudah follow up (kunjungan pertama dibanding terakhir)</p><div class="batang-tumpuk" role="img" aria-label="' +
      esc(seg.map(function (x) { return x[0] + ' ' + x[1]; }).join(', ')) + '">' +
      seg.filter(function (x) { return x[1]; }).map(function (x) { return '<div style="flex:' + x[1] + ';background:' + x[2] + '">' + x[1] + '</div>'; }).join('') + '</div>' +
      '<div class="fu-ket">' + seg.map(function (x) { return '<span><span class="lg" style="background:' + x[2] + '"></span>' + x[0] + ' ' + pct(x[1], tot) + '%</span>'; }).join('') + '</div></div>' +
      '<div class="fu-angka"><div><b>' + (t.rataBB == null ? '–' : (t.rataBB > 0 ? '+' : '') + String(t.rataBB).replace('.', ',') + ' kg') + '</b><span>rata-rata perubahan BB</span></div><div><b>' + fmt(t.turunBB) + '</b><span>klien dengan BB turun</span></div></div>';
  }
})();
