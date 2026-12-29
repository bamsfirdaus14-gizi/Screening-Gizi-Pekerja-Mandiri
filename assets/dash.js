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
  pasangTab('.periode', 'data-p', function (v) { PERIODE = v; heroDanSkor(); flipKartu(); risiko(); jabatan(); lengkap(); });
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
    heroDanSkor(); banding(); grafik(); risiko(); treemap(); bmi(); jabatan(); lengkap(); flipKartu(); followUp();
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
      ['Obesitas (IMT > 27)', k.imt27, pct(k.imt27, k.n) + '% pekerja', 'merah', 'imt27', '#EE9F95'],
      ['Obesitas II (IMT > 30)', k.imt30, pct(k.imt30, k.n) + '% pekerja', 'merah', 'imt30', '#EE9F95'],
      ['Gizi kurang (IMT < 18,5)', k.kurus, pct(k.kurus, k.n) + '% pekerja', '', 'kurus', '#4A5864'],
      D.bmi ? ['Penerima menu BMI', D.bmi.n, (D.bmi.pctPatuh == null ? 'belum jatuh tempo lapor' : D.bmi.pctPatuh + '% patuh lapor diri') + ' · daftar aktif', 'biru', null, '#8FB4E3']
        : ['Penerima menu BMI', k.bmi, 'diisi ahli gizi di sheet Penilaian', 'biru', null, '#8FB4E3'],
      ['Perubahan positif', k.positif, k.dinilai ? pct(k.positif, k.dinilai) + '% dari yang ditimbang ulang' : 'belum ada timbang ulang', 'hijau', 'positif', '#93D0AA'],
      ['Ikut Program Fit 3 bulan', k.fit, 'dari ' + fmt(k.kandidatFit) + ' kandidat (IMT > 27)', 'k3', 'fit', '#F0CF7E'],
      ['Prioritas tinggi (P1)', k.p1, pct(k.p1, k.n) + '% pekerja', 'merah', 'p1', '#EE9F95'],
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
      g += '<rect x="' + bx + '" y="' + y(x.baru) + '" width="' + bw + '" height="' + (y(0) - y(x.baru)) + '" fill="#8FB4E3" rx="3"><title>' + lbl(x.k) + ': ' + x.baru + ' skrining baru</title></rect>';
      if (x.followUp) g += '<rect x="' + bx + '" y="' + y(x.konsultasi) + '" width="' + bw + '" height="' + (y(x.baru) - y(x.konsultasi)) + '" fill="#CADCF2" rx="3"><title>' + lbl(x.k) + ': ' + x.followUp + ' follow up</title></rect>';
      if (x.konsultasi) g += '<text x="' + (bx + bw / 2) + '" y="' + (y(x.konsultasi) - 6) + '" font-size="12.5" font-weight="700" text-anchor="middle" fill="#1E2A33">' + x.konsultasi + '</text>';
      g += '<text x="' + (bx + bw / 2) + '" y="' + (H - B + 18) + '" font-size="12" text-anchor="middle" fill="#4A5864">' + lbl(x.k) + '</text>';
    });
    g += '<polyline fill="none" stroke="#E07A6E" stroke-width="2.5" points="' + S.map(function (x, i) { return (L + i * cw + cw / 2) + ',' + y(x.imt27); }).join(' ') + '"/>';
    S.forEach(function (x, i) { g += '<circle cx="' + (L + i * cw + cw / 2) + '" cy="' + y(x.imt27) + '" r="3.5" fill="#fff" stroke="#E07A6E" stroke-width="2"><title>' + lbl(x.k) + ': ' + x.imt27 + ' obesitas</title></circle>'; });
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
  var WARNA_IMT = { 'Kurus berat': '#AE9FE0', 'Kurus ringan': '#CDC3EE', 'Normal': '#93D0AA', 'Gemuk (BB lebih)': '#F0CF7E', 'Obesitas I': '#F3B3A3', 'Obesitas II': '#E08E82', 'Belum diukur': '#76838E' };
  function skalaObes(r) { var a = [143, 180, 227], b = [238, 159, 149], t = Math.min(1, r / 0.6); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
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
  var WARNA_ST = { 'Patuh': '#93D0AA', 'Terlambat': '#F0CF7E', 'Tidak lapor': '#EE9F95', 'Belum pernah lapor': '#D3928A', 'Belum jatuh tempo': '#D3DAE0' };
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
      return '<div class="bar-baris"><span>' + esc(m[0]) + '</span><div class="trek" title="' + esc(m[2] + ' patuh dari ' + m[3] + ' jatuh tempo (' + m[1] + ' penerima)') + '"><div style="width:' + (p || 0) + '%;background:' + (p >= 80 ? '#93D0AA' : p >= 50 ? '#F0CF7E' : '#EE9F95') + '"></div></div><b>' + (p == null ? '–' : p + '%') + ' <span style="color:#76838E;font-weight:500">/' + m[1] + '</span></b></div>';
    }).join('') + '<p class="kecil" style="margin-top:8px">% patuh dari penerima yang sudah jatuh tempo; angka kecil = jumlah penerima.</p>';
    var mx = Math.max.apply(null, B.durasi.map(function (d) { return d[1]; }).concat([1]));
    $('bmiDurasi').innerHTML = B.durasi.map(function (d) { return '<div class="bar-baris"><span>' + esc(d[0]) + '</span><div class="trek"><div style="width:' + Math.round(d[1] / mx * 100) + '%;background:#8FB4E3"></div></div><b>' + d[1] + '</b></div>'; }).join('');
    $('bmiBB').innerHTML = B.dBB.n ? 'Dari <b>' + B.dBB.n + '</b> penerima yang sudah lapor ≥ 2 kali: rata-rata perubahan BB <b>' + (B.dBB.rata > 0 ? '+' : '') + String(B.dBB.rata).replace('.', ',') + ' kg</b>, ' + B.dBB.turun + ' orang BB turun.'
      : 'Perubahan BB muncul setelah penerima lapor minimal 2 kali.';
  }

  /* ---------- donut, sunburst, bubble ---------- */
  var TAU = Math.PI * 2;
  function busur(cx, cy, r0, r1, a0, a1) {
    if (a1 - a0 >= TAU - 1e-6) a1 = a0 + TAU - 1e-4;
    var p = function (r, a) { return (cx + r * Math.sin(a)).toFixed(2) + ' ' + (cy - r * Math.cos(a)).toFixed(2); }, besar = a1 - a0 > Math.PI ? 1 : 0;
    return 'M' + p(r1, a0) + 'A' + r1 + ' ' + r1 + ' 0 ' + besar + ' 1 ' + p(r1, a1) + 'L' + p(r0, a1) + 'A' + r0 + ' ' + r0 + ' 0 ' + besar + ' 0 ' + p(r0, a0) + 'Z';
  }
  function legenda(items, tot) {
    return '<div class="leg">' + items.map(function (x) { return '<span><i style="background:' + x[2] + '"></i>' + esc(x[0]) + '</span><b>' + fmt(x[1]) + '</b><span class="p">' + pct(x[1], tot) + '%</span>'; }).join('') + '</div>';
  }
  function donut(el, items, tengah, ket) {
    var tot = items.reduce(function (a, x) { return a + x[1]; }, 0);
    if (!tot) { $(el).innerHTML = '<p class="kosong">Belum ada data.</p>'; return; }
    var a = 0, g = '<svg viewBox="0 0 220 220" role="img" aria-label="' + esc(items.map(function (x) { return x[0] + ' ' + x[1]; }).join(', ')) + '">';
    items.forEach(function (x) { if (!x[1]) return; var b = a + x[1] / tot * TAU; g += '<path d="' + busur(110, 110, 64, 100, a, b) + '" fill="' + x[2] + '" stroke="#fff" stroke-width="2"><title>' + esc(x[0] + ': ' + x[1] + ' (' + pct(x[1], tot) + '%)') + '</title></path>'; a = b; });
    g += '<text x="110" y="108" text-anchor="middle" font-size="34" font-weight="800" fill="#1E2A33">' + esc(tengah) + '</text><text x="110" y="130" text-anchor="middle" font-size="12" fill="#76838E">' + esc(ket) + '</text></svg>';
    $(el).innerHTML = g + legenda(items, tot);
  }
  var KELOMPOK = [['Gizi kurang', ['Kurus berat', 'Kurus ringan'], '#BBAFE6'], ['Normal', ['Normal'], '#93D0AA'], ['Gizi lebih', ['Gemuk (BB lebih)', 'Obesitas I', 'Obesitas II'], '#EE9F95']];
  function sunburst(el, kat) {
    var m = {}; kat.forEach(function (k) { m[k[0]] = k[1]; });
    var tot = kat.reduce(function (a, k) { return a + k[1]; }, 0);
    if (!tot) { $(el).innerHTML = '<p class="kosong">Belum ada data.</p>'; return; }
    var a = 0, g = '<svg viewBox="0 0 240 240" role="img" aria-label="Sunburst status gizi">', leg = [];
    KELOMPOK.forEach(function (k) {
      var v = k[1].reduce(function (s2, c) { return s2 + (m[c] || 0); }, 0); if (!v) return;
      var b = a + v / tot * TAU;
      g += '<path d="' + busur(120, 120, 34, 72, a, b) + '" fill="' + k[2] + '" stroke="#fff" stroke-width="2"><title>' + esc(k[0] + ': ' + v + ' (' + pct(v, tot) + '%)') + '</title></path>';
      var a2 = a;
      k[1].forEach(function (c) { var w = m[c] || 0; if (!w) return; var b2 = a2 + w / tot * TAU;
        g += '<path d="' + busur(120, 120, 75, 112, a2, b2) + '" fill="' + (WARNA_IMT[c] || k[2]) + '" stroke="#fff" stroke-width="2"><title>' + esc(c + ': ' + w + ' (' + pct(w, tot) + '%)') + '</title></path>';
        leg.push([c, w, WARNA_IMT[c] || k[2]]); a2 = b2; });
      a = b;
    });
    var lebih = (m['Gemuk (BB lebih)'] || 0) + (m['Obesitas I'] || 0) + (m['Obesitas II'] || 0);
    g += '<text x="120" y="118" text-anchor="middle" font-size="20" font-weight="800" fill="#1E2A33">' + pct(lebih, tot) + '%</text><text x="120" y="134" text-anchor="middle" font-size="10" fill="#76838E">gizi lebih</text></svg>';
    $(el).innerHTML = g + legenda(leg, tot);
  }
  function risiko() {
    var L = D.lengkap && D.lengkap[PERIODE];
    $('subRisk').textContent = L ? 'Periode: ' + namaPeriode() + ' · ' + fmt(L.n) + ' pekerja.' : 'Belum ada skrining ' + namaPeriode() + '.';
    if (!L) { ['sunburst', 'donutP', 'donutPola'].forEach(function (i) { $(i).innerHTML = '<p class="kosong">Belum ada data.</p>'; }); return; }
    sunburst('sunburst', L.katIMT.concat([]));
    donut('donutP', [['P1 – Tinggi', L.p1, '#EE9F95'], ['P2 – Sedang', L.p2, '#F0CF7E'], ['P3 – Rendah', L.p3, '#93D0AA']], pct(L.p1, L.n) + '%', 'prioritas tinggi');
    donut('donutPola', [['Risiko rendah', L.pola.Rendah, '#93D0AA'], ['Risiko sedang', L.pola.Sedang, '#F0CF7E'], ['Risiko tinggi', L.pola.Tinggi, '#EE9F95']], String(L.rataPola).replace('.', ','), 'rata skor / 26');
  }
  function jabatan() {
    var L = D.lengkap && D.lengkap[PERIODE], J = L ? L.jab.filter(function (j) { return j.imt != null; }) : [];
    if (!J.length) { $('bubble').innerHTML = '<p class="kosong">Belum ada data.</p>'; $('tabJab').innerHTML = ''; return; }
    var W = 760, H = 360, Lm = 56, R = 24, T = 20, B = 46;
    var xs = J.map(function (j) { return j.imt; }), ys = J.map(function (j) { return j.pola; }), nmax = Math.max.apply(null, J.map(function (j) { return j.n; }));
    var x0 = Math.min(18, Math.floor(Math.min.apply(null, xs)) - 1), x1 = Math.max(32, Math.ceil(Math.max.apply(null, xs)) + 1), y0 = 0, y1 = Math.max(18, Math.ceil(Math.max.apply(null, ys)) + 2);
    var X = function (v) { return Lm + (v - x0) / (x1 - x0) * (W - Lm - R); }, Y = function (v) { return T + (1 - (v - y0) / (y1 - y0)) * (H - T - B); };
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Bubble chart profil jabatan">';
    [[18.5, 'IMT 18,5'], [25, 'IMT 25'], [27, 'IMT 27']].forEach(function (z) { if (z[0] > x0 && z[0] < x1) g += '<line x1="' + X(z[0]) + '" x2="' + X(z[0]) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#D9DFE4" stroke-dasharray="4 4"/><text x="' + (X(z[0]) + 4) + '" y="' + (T + 10) + '" font-size="11" fill="#76838E">' + z[1] + '</text>'; });
    [0, 9, 18, 26].forEach(function (z) { if (z <= y1) g += '<line x1="' + Lm + '" x2="' + (W - R) + '" y1="' + Y(z) + '" y2="' + Y(z) + '" stroke="#E8ECEF"/><text x="' + (Lm - 8) + '" y="' + (Y(z) + 4) + '" font-size="11" text-anchor="end" fill="#76838E">' + z + '</text>'; });
    g += '<line x1="' + Lm + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="#C3CBD2"/>';
    for (var v = Math.ceil(x0); v <= x1; v += 2) g += '<text x="' + X(v) + '" y="' + (H - B + 16) + '" font-size="11" text-anchor="middle" fill="#76838E">' + v + '</text>';
    g += '<text x="' + ((Lm + W - R) / 2) + '" y="' + (H - 6) + '" font-size="12" text-anchor="middle" fill="#4A5864">Rata-rata IMT</text><text transform="translate(14 ' + ((T + H - B) / 2) + ') rotate(-90)" font-size="12" text-anchor="middle" fill="#4A5864">Skor pola makan (0–26)</text>';
    var kotak = [], label = '';
    J.slice().sort(function (a, b) { return b.n - a.n; }).forEach(function (j) {
      var r = 10 + Math.sqrt(j.n / nmax) * 34, cx = X(j.imt), cy = Y(j.pola);
      kotak.push({ x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r, bulat: true });
      g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r.toFixed(1) + '" fill="' + skalaObes(j.obes / 100) + '" fill-opacity=".8" stroke="#fff" stroke-width="2"><title>' + esc(j.jab + ': ' + j.n + ' pekerja, IMT ' + j.imt + ', pola makan ' + j.pola + ', obesitas ' + j.obes + '%') + '</title></circle>';
      j._r = r; j._cx = cx; j._cy = cy;
    });
    // label: coba atas, bawah, kanan, kiri – pilih yang tidak bertabrakan dengan label lain
    J.slice().sort(function (a, b) { return b.n - a.n; }).forEach(function (j) {
      var t = j.jab + ' (' + j.n + ')', w = t.length * 6.6, h = 14, r = j._r, cx = j._cx, cy = j._cy;
      var calon = [[cx, cy - r - 6, 'middle'], [cx, cy + r + 15, 'middle'], [cx + r + 6, cy + 4, 'start'], [cx - r - 6, cy + 4, 'end'], [cx, cy - r - 22, 'middle'], [cx, cy + r + 31, 'middle']];
      var pilih = calon.find(function (c) {
        var x0 = c[2] === 'middle' ? c[0] - w / 2 : c[2] === 'start' ? c[0] : c[0] - w, b = { x0: x0, x1: x0 + w, y0: c[1] - h + 3, y1: c[1] + 3 };
        if (b.x0 < 2 || b.x1 > W - 2 || b.y0 < 2 || b.y1 > H - B) return false;
        return !kotak.some(function (k) { return !k.bulat && b.x0 < k.x1 && b.x1 > k.x0 && b.y0 < k.y1 && b.y1 > k.y0; });
      }) || calon[0];
      var x0 = pilih[2] === 'middle' ? pilih[0] - w / 2 : pilih[2] === 'start' ? pilih[0] : pilih[0] - w;
      kotak.push({ x0: x0, x1: x0 + w, y0: pilih[1] - h + 3, y1: pilih[1] + 3 });
      label += '<text x="' + pilih[0] + '" y="' + pilih[1] + '" font-size="12" font-weight="600" text-anchor="' + pilih[2] + '" fill="#1E2A33" paint-order="stroke" stroke="#fff" stroke-width="3">' + esc(t) + '</text>';
    });
    g += label;
    $('bubble').innerHTML = g + '</svg>';
    $('tabJab').innerHTML = '<div class="tbl-wrap"><table class="tbl"><tr><th>Kelompok</th><th class="a">n</th><th>Aktivitas</th><th class="a">IMT</th><th class="a">% IMT&gt;25</th><th class="a">% Obesitas</th><th class="a">% Obes. sentral</th><th class="a">% Stres tinggi</th><th class="a">Pola makan</th><th class="a">Pengetahuan</th></tr>' +
      L.jab.map(function (j) { return '<tr><td>' + esc(j.jab) + '</td><td class="a">' + j.n + '</td><td>' + esc(j.akt) + '</td><td class="a">' + nf(j.imt) + '</td><td class="a">' + nf(j.imt25) + '%</td><td class="a">' + nf(j.obes) + '%</td><td class="a">' + nf(j.lp) + '%</td><td class="a">' + nf(j.stres) + '%</td><td class="a">' + nf(j.pola) + '</td><td class="a">' + nf(j.tes) + '</td></tr>'; }).join('') + '</table></div>';
  }
  var nf = function (x) { return x == null ? '–' : String(x).replace('.', ','); };

  /* ---------- data lengkap ---------- */
  function hbar(lbl, v, max, warna, teks, v2, warna2) {
    return '<div class="hbar"><span>' + esc(lbl) + '</span><div class="trek">' + (v2 != null ? '<div style="width:' + Math.min(100, v2 / max * 100) + '%;background:' + warna2 + '"></div>' : '') +
      '<div style="width:' + Math.min(100, v / max * 100) + '%;background:' + warna + '"></div></div><b>' + esc(teks) + '</b></div>';
  }
  function lengkap() {
    var L = D.lengkap && D.lengkap[PERIODE];
    $('subLengkap').textContent = 'Isi yang sama dengan sheet "Dashboard" di spreadsheet. Periode: ' + namaPeriode() + '.';
    var ids = ['lkUtama', 'lkPerilaku', 'lkKlinis', 'lkTahap', 'lkStres', 'lkTes', 'lkAnemia', 'lkDept'];
    if (!L) { ids.forEach(function (i) { $(i).innerHTML = '<p class="kosong">Belum ada data ' + namaPeriode() + '.</p>'; }); return; }
    var pp = function (a, b) { return fmt(a) + ' (' + nf(b ? Math.round(a / b * 1000) / 10 : 0) + '%)'; };
    var U = [
      ['Jumlah pekerja diskrining', fmt(L.n) + ' orang', ''], ['Rata-rata IMT', nf(L.rataIMT) + ' kg/m²', 'Normal 18,5–25,0'],
      ['Gizi kurang (IMT < 18,5)', pp(L.kurus, L.n), 'kurus berat (< 17): ' + L.kurusBerat + ' orang'], ['BB lebih + obesitas (IMT > 25)', pp(L.imt25, L.n), ''],
      ['Obesitas (IMT > 27)', pp(L.imt27, L.n), 'target Program Fit: IMT < 27'], ['Obesitas II (IMT > 30)', pp(L.imt30, L.n), 'risiko tertinggi'],
      ['Obesitas sentral', pp(L.lpSentral, L.adaLP), 'dari ' + L.adaLP + ' yang mengisi LP'], ['Hipertensi (≥ 140/90)', pp(L.ht, L.adaTD), 'dari ' + L.adaTD + ' yang mengisi TD'],
      ['Prioritas tinggi (P1)', pp(L.p1, L.n), 'follow up 2 minggu'], ['Perlu rujukan dokter', fmt(L.rujuk) + ' orang', 'TD ≥ 160/100 atau GDP tinggi'],
      ['Kandidat Program Fit', fmt(L.kandidatFit) + ' orang', 'IMT > 27, atau > 25 + LP sentral'], ['Rata-rata skor pola makan', nf(L.rataPola) + ' / 26', 'rendah 0–8 · sedang 9–17 · tinggi 18–26'],
      ['Siap berubah (Persiapan–Pemeliharaan)', pp(L.siapAksi, L.n), L.rataYakin != null ? 'efikasi diri rata-rata ' + nf(L.rataYakin) + ' / 10' : ''],
      ['Rata-rata nilai pengetahuan gizi', L.rataTes == null ? '–' : nf(L.rataTes) + ' / 100', 'kurang (< 80): ' + L.tesKurang + ' orang'],
      ['Stres kerja tinggi', L.stres.n ? pp(L.stres.tinggi, L.stres.n) : '–', L.stres.rata != null ? 'rata-rata skor ' + nf(L.stres.rata) + ' / 10 (peserta Program Fit)' : 'diisi peserta Program Fit']
    ];
    $('lkUtama').innerHTML = '<div class="daftar-ind">' + U.map(function (x) { return '<div>' + esc(x[0]) + (x[2] ? '<small>' + esc(x[2]) + '</small>' : '') + '</div><div><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>';
    $('lkPerilaku').innerHTML = L.perilaku.map(function (x) { return hbar(x[0], x[1], 100, '#EE9F95', nf(x[1]) + '%', x[2], '#F9DDD8'); }).join('') + '<p class="kecil">Angka = % risiko tinggi; ' + 'arahkan kursor ke batang untuk melihat % perlu perbaikan.</p>';
    $('lkPerilaku').querySelectorAll('.hbar').forEach(function (e, i) { e.title = L.perilaku[i][0] + ': risiko tinggi ' + nf(L.perilaku[i][1]) + '%, perlu perbaikan ' + nf(L.perilaku[i][2]) + '%'; });
    $('lkKlinis').innerHTML = L.klinis.map(function (k) { var p = k[2] ? Math.round(k[1] / k[2] * 1000) / 10 : 0; return hbar(k[0], p, 100, '#8FB4E3', nf(p) + '%') .replace('</b></div>', ' <span style="color:#76838E;font-weight:500">' + k[1] + '/' + k[2] + '</span></b></div>'); }).join('');
    var tot = L.tahap.reduce(function (a, t) { return a + t[1]; }, 0);
    $('lkTahap').innerHTML = tot ? L.tahap.map(function (t) { return hbar(t[0], t[1], Math.max(1, tot), '#8FB4E3', fmt(t[1])); }).join('') + '<p class="kecil">Diisi peserta Program Fit (' + tot + ' orang).</p>' : '<p class="kosong">Belum ada peserta Program Fit yang mengisi.</p>';
    var S = L.stres;
    $('lkStres').innerHTML = S.n ? hbar('Stres tinggi', S.tinggi, S.n, '#EE9F95', fmt(S.tinggi)) + hbar('Stres sedang', S.sedang, S.n, '#F0CF7E', fmt(S.sedang)) + hbar('Stres rendah', S.n - S.tinggi - S.sedang, S.n, '#93D0AA', fmt(S.n - S.tinggi - S.sedang)) +
      S.item.map(function (i) { return hbar('Sering: ' + i[0], i[1], 100, '#4A5864', nf(i[1]) + '%'); }).join('') : '<p class="kosong">Diisi peserta Program Fit; belum ada data.</p>';
    $('lkTes').innerHTML = L.tes.length ? L.tes.map(function (t) {
      return '<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:14px;font-weight:600"><span>' + esc(t.nama) + '</span><span>' + nf(t.rata) + ' <span style="color:#76838E;font-weight:500">· n ' + t.n + '</span></span></div>' +
        '<div class="batang-tumpuk" style="height:22px;margin-top:6px">' + [[t.baik, '#93D0AA'], [t.cukup, '#F0CF7E'], [t.kurang, '#EE9F95']].filter(function (x) { return x[0]; }).map(function (x) { return '<div style="flex:' + x[0] + ';background:' + x[1] + ';font-size:12px">' + x[0] + '</div>'; }).join('') + '</div></div>';
    }).join('') + '<details class="rinci"><summary>Analisis per soal</summary><div class="tbl-wrap"><table class="tbl"><tr><th>Soal</th><th class="a">% tepat</th><th class="a">% salah</th><th class="a">Rata poin</th></tr>' +
      L.tes.map(function (t) { return t.item.map(function (i) { return '<tr><td>' + esc(i[0]) + '</td><td class="a">' + nf(i[1]) + '%</td><td class="a">' + nf(i[2]) + '%</td><td class="a">' + nf(i[3]) + '</td></tr>'; }).join(''); }).join('') + '</table></div></details>'
      : '<p class="kosong">Belum ada data tes.</p>';
    var A = L.anemia;
    var AN = [['Anemia / suspek anemia', pp(A.suspek, L.n)], ['Hb di bawah normal', pp(A.hbRendah, A.adaHb) + ' dari ' + A.adaHb + ' yang mengisi Hb'], ['– laki-laki (Hb < 13)', A.hbRendahL + ' dari ' + A.nL + ' pekerja laki-laki'],
      ['– perempuan (Hb < 12; hamil < 11)', A.hbRendahP + ' dari ' + A.nP + ' pekerja perempuan'], ['Anemia berat (Hb < 8) – dirujuk', fmt(A.berat)], ['Suspek anemia, belum cek Hb', fmt(A.cekHb)],
      ['Jarang makan lauk hewani (≤ 2×/minggu)', fmt(A.jarangHewani)], ['Sering minum teh/kopi saat makan', fmt(A.tehSering)], ['Haid > 7 hari / berlebihan', fmt(A.haidBanyak)]]
      .concat(A.gejala.map(function (g) { return ['Gejala: ' + g[0], g[1] + ' dari ' + A.isi + ' yang mengisi']; }))
      .concat([['Ibu hamil', String(A.hamil)], ['Ibu menyusui', String(A.menyusui)], ['Risiko KEK (LILA < 23,5 cm)', String(A.kek)], ['TTD tidak teratur', String(A.ttdTidak)], ['Tanda bahaya kehamilan (dirujuk)', String(A.bahayaHamil)]]);
    $('lkAnemia').innerHTML = '<div class="daftar-ind">' + AN.map(function (x) { return '<div>' + esc(x[0]) + '</div><div><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div><p class="kecil" style="margin-top:8px">Angka ibu hamil/menyusui 1–2 ditulis "&lt; 3" demi kerahasiaan.</p>';
    $('lkDept').innerHTML = '<div class="tbl-wrap"><table class="tbl"><tr><th>Departemen</th><th class="a">n</th><th class="a">% IMT &gt; 25</th><th class="a">% Obesitas sentral</th><th class="a">% P1</th><th class="a">Rata-rata IMT</th></tr>' +
      L.dept.map(function (d) { return '<tr><td>' + esc(d[0]) + '</td><td class="a">' + d[1] + '</td><td class="a">' + nf(d[2]) + '%</td><td class="a">' + nf(d[3]) + '%</td><td class="a">' + nf(d[4]) + '%</td><td class="a">' + nf(d[5]) + '</td></tr>'; }).join('') + '</table></div>';
  }

  /* ---------- flip card ---------- */
  function flipKartu() {
    var k = D[PERIODE];
    var F = [
      ['P1 · Prioritas tinggi', '#EE9F95', k.p1, pct(k.p1, k.n) + '% pekerja ' + namaPeriode(), 'Apa artinya', 'Banyak faktor risiko sekaligus (obesitas berat, tensi/gula tinggi, pola makan berisiko) atau gizi kurang berat.', 'Konsultasi tatap muka dalam 1–2 minggu, pantau tiap 2–4 minggu, tawarkan Program Fit.'],
      ['P2 · Prioritas sedang', '#F0CF7E', k.p2, pct(k.p2, k.n) + '% pekerja ' + namaPeriode(), 'Apa artinya', 'Ada beberapa faktor risiko yang perlu diperbaiki sebelum berkembang menjadi penyakit.', 'Konsultasi dalam 1 bulan, edukasi pola makan, skrining ulang 3 bulan.'],
      ['P3 · Prioritas rendah', '#93D0AA', k.p3, pct(k.p3, k.n) + '% pekerja ' + namaPeriode(), 'Apa artinya', 'Status gizi dan kebiasaan makan umumnya baik.', 'Pertahankan kebiasaan, edukasi umum, skrining ulang 6 bulan.'],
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
    var seg = [['Membaik', s.Membaik, '#93D0AA'], ['Tetap', s.Tetap, '#76838E'], ['Memburuk', s.Memburuk, '#EE9F95']];
    $('fuPanel').innerHTML = '<div><p class="sub" style="margin-bottom:8px">Status ' + fmt(tot) + ' klien yang sudah follow up (kunjungan pertama dibanding terakhir)</p><div class="batang-tumpuk" role="img" aria-label="' +
      esc(seg.map(function (x) { return x[0] + ' ' + x[1]; }).join(', ')) + '">' +
      seg.filter(function (x) { return x[1]; }).map(function (x) { return '<div style="flex:' + x[1] + ';background:' + x[2] + '">' + x[1] + '</div>'; }).join('') + '</div>' +
      '<div class="fu-ket">' + seg.map(function (x) { return '<span><span class="lg" style="background:' + x[2] + '"></span>' + x[0] + ' ' + pct(x[1], tot) + '%</span>'; }).join('') + '</div></div>' +
      '<div class="fu-angka"><div><b>' + (t.rataBB == null ? '–' : (t.rataBB > 0 ? '+' : '') + String(t.rataBB).replace('.', ',') + ' kg') + '</b><span>rata-rata perubahan BB</span></div><div><b>' + fmt(t.turunBB) + '</b><span>klien dengan BB turun</span></div></div>';
  }
})();
