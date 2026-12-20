var Q = [];
var PRESET = null;
var F = document.getElementById('form');
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function isFit(q){ return !!(q.fit || q.fitPage); }
/* judul bagian berurutan (A., B., …) → huruf dalam kotak; judul lain apa adanya */
function judulBagian(t){ var m=/^([A-Z])[.] (.*)$/.exec(t); return m ? '<h2 class="bag"><span class="huruf" aria-hidden="true">'+m[1]+'</span><span><span class="sr">Bagian '+m[1]+': </span>'+esc(m[2])+'</span></h2>' : '<h2>'+esc(t)+'</h2>'; }
function htmlDaftar(pakai){
  var card=null, html='';
  Q.forEach(function(q, i){
    if(!pakai(q)) return;
    if(q.type==='page'){ if(card!==null) html+='</div>'; html+='<div class="card" id="pg_'+i+'"'+((q.showIf||q.showFn)?' style="display:none"':'')+'>'+judulBagian(q.t)+(q.d?'<p class="desc">'+esc(q.d)+'</p>':'');
      if(q.tesPage) html+='<p id="tesInfo" class="tip">Isi berat badan dan tinggi badan di bagian B terlebih dahulu – soal akan muncul di sini.</p>';
      card=1; return; }
    if(q.sub) html+='<div class="sub">'+esc(q.sub)+(q.subD?'<span class="subD">'+esc(q.subD)+'</span>':'')+'</div>';
    html+='<div class="q'+(q.half?' half':'')+(q.inline?' inl':'')+(q.k2?' k2':'')+(q.sub?' first':'')+'" id="q_'+q.key+'"'+((q.showIf||q.showFn||q.tes)?' style="display:none"':'')+'>';
    html+='<label class="t">'+esc(q.t)+(q.req?' <span class="req">*</span>':(q.reqIf?' <span class="h" style="font-weight:normal">(wajib bila memilih "'+esc(String(q.reqIf[1]))+'")</span>':''))+'</label>'+(q.h?'<div class="h">'+esc(q.h)+'</div>':'');
    if(q.type==='mc'||q.type==='check'){
      var tp=q.type==='mc'?'radio':'checkbox'; if(q.k2) html+='<div class="opts2">';
      q.opts.forEach(function(o){ var lb=q.pendek && o.indexOf(' – ')>0 ? o.split(' – ').slice(1).join(' – ') : o; lb=lb.charAt(0).toUpperCase()+lb.slice(1);
        html+='<label class="opt"><input type="'+tp+'" name="'+q.key+'" value="'+esc(o)+'"><span>'+esc(lb)+'</span></label>'; });
      if(q.k2) html+='</div>';
    } else if(q.type==='list'){
      html+='<select name="'+q.key+'"><option value="">'+(q.dep?'– pilih departemen dulu –':'– pilih –')+'</option>'+q.opts.map(function(o){return '<option>'+esc(o)+'</option>';}).join('')+'</select>';
    } else if(q.type==='num'){
      html+='<input type="number" inputmode="decimal" step="any" name="'+q.key+'" min="'+q.min+'" max="'+q.max+'">';
    } else if(q.type==='scale'){
      html+='<div class="scale">'; for(var i=q.min;i<=q.max;i++) html+='<label><input type="radio" name="'+q.key+'" value="'+i+'"><span>'+i+'</span></label>'; html+='</div>';
    } else if(q.type==='para'){ html+='<textarea rows="3" name="'+q.key+'"></textarea>'; }
    else { html+='<input type="text" name="'+q.key+'">'; }
    html+='<div class="msg"></div></div>';
  });
  return html+(card!==null?'</div>':'');
}
var FU=null;   // data klien follow up (setelah NRP + 4 digit HP cocok)
function kartuJenis(){
  return '<div class="card" id="jenisIsi"><h2>Jenis Pengisian</h2><p class="desc">Sudah pernah mengisi? Pilih <b>Follow up</b> untuk mengisi data terbaru dan melihat tren, atau <b>Tambah Program Fit</b> untuk membuka hasil Anda dan menyusun program 3 bulan tanpa mengisi ulang.</p>'
   +'<div class="pilJenis"><label class="jn"><input type="radio" name="_jenis" value="baru" checked onchange="gantiJenis()"><span>Skrining pertama<br><small>isi lengkap ± 10 menit</small></span></label>'
   +'<label class="jn"><input type="radio" name="_jenis" value="fu" onchange="gantiJenis()"><span>Follow up<br><small>update BB, lab & pola makan</small></span></label>'
   +'<label class="jn"><input type="radio" name="_jenis" value="fit" onchange="gantiJenis()"><span>Tambah Program Fit<br><small>sudah pernah mengisi</small></span></label></div>'
   +'<div id="cariFU" style="display:none"><div class="fuRow"><div><label class="t">NRP / ID karyawan</label><input type="text" id="fuNrp"></div>'
   +'<div><label class="t">4 digit terakhir nomor HP</label><input type="text" id="fuHp" inputmode="numeric" maxlength="4"></div></div>'
   +'<button type="button" class="b-cari" onclick="cariFU()">Cari data saya</button><div id="fuMsg" class="msg"></div></div>'
   +'<div id="fuInfo" class="tip" style="display:none"></div></div>';
}
function gantiJenis(){
  var jn=document.querySelector('input[name=_jenis]:checked').value, fu=jn==='fu';
  document.getElementById('cariFU').style.display=(jn!=='baru')?'':'none';
  document.querySelector('#cariFU .b-cari').textContent = jn==='fit' ? 'Buka hasil saya & isi Program Fit' : 'Cari data saya';
  document.getElementById('fuMsg').textContent='';
  if(jn==='fit'){ FU=null; document.getElementById('fuInfo').style.display='none'; aturLalu({}); document.getElementById('kirim').style.display='none';
    [].forEach.call(document.querySelectorAll('#form > .card'), function(c){ if(c.id!=='jenisIsi') c.style.display='none'; }); return; }
  [].forEach.call(document.querySelectorAll('#form > .card'), function(c){ c.style.display=''; });
  if(!fu){ FU=null; document.getElementById('fuInfo').style.display='none'; aturLalu({}); }
  document.getElementById('kirim').style.display=(fu&&!FU)?'none':'';
  kondisi();
}
function cariFU(){
  var n=document.getElementById('fuNrp').value.trim(), hp=document.getElementById('fuHp').value.replace(/[^0-9]/g,''), m=document.getElementById('fuMsg');
  if(!n||hp.length!==4){ m.textContent='Isi NRP dan 4 digit terakhir nomor HP.'; return; }
  m.textContent='Mencari data…';
  if(document.querySelector('input[name=_jenis]:checked').value==='fit'){
    google.script.run.withSuccessHandler(function(r){
      if(!r){ m.textContent='Data tidak ditemukan. Periksa NRP dan 4 digit HP. Bila Anda mengisi sebelum ada isian 4 digit HP, buka lewat link hasil pribadi Anda atau isi Skrining pertama.'; return; }
      m.textContent=''; hasil(r); setTimeout(function(){ if(!r.fitTerisi) bukaFit(); else { var pf=document.getElementById('programFit'); if(pf) pf.scrollIntoView({block:'start'}); } }, 50);
    }).withFailureHandler(function(e){ m.textContent=e.message; }).bukaHasilKlien(n, hp);
    return;
  }
  google.script.run.withSuccessHandler(function(r){
    if(!r.ok){ m.textContent=r.pesan; return; }
    m.textContent=''; FU={nrp:n, hp4:hp, info:r};
    document.getElementById('cariFU').style.display='none';
    var i=document.getElementById('fuInfo'); i.style.display='';
    i.innerHTML='Halo <b>'+esc(r.nama)+'</b> Ini <b>follow up ke-'+(r.kunjungan-1)+'</b> (kunjungan ke-'+r.kunjungan+'; skrining terakhir '+esc(r.terakhir)+'). Isi berat badan, lingkar perut, hasil tensi/lab terbaru dan kebiasaan makan 7 hari terakhir. Data lain memakai isian sebelumnya. <a href="#" onclick="batalFU();return false">Bukan Anda?</a>';
    aturLalu(r.lalu||{});
    document.getElementById('kirim').style.display='';
    kondisi();
  }).withFailureHandler(function(e){ m.textContent='Gagal mencari data: '+e.message; }).cekFollowUp(n, hp);
}
function batalFU(){ FU=null; document.getElementById('fuInfo').style.display='none'; document.getElementById('cariFU').style.display=''; document.getElementById('kirim').style.display='none'; aturLalu({}); kondisi(); }
function aturLalu(lalu){ ['bb','lp','sis','dia','gdp','kol','tg','au','hb'].forEach(function(k){ var e=document.getElementsByName(k)[0]; if(e) e.placeholder = lalu[k]!=null ? 'Sebelumnya: '+String(lalu[k]).replace('.',',') : ''; }); }
function terapkanFU(){
  var pakai=document.querySelector('input[name=_jenis]:checked'), jn=pakai?pakai.value:'baru', fu=jn==='fu';
  var pg=null, adaFU={};
  Q.forEach(function(q,i){ if(q.type==='page'){ pg=i; return; } if(q.fu && pg!==null) adaFU[pg]=true; });
  Q.forEach(function(q,i){
    var el=document.getElementById(q.type==='page' ? 'pg_'+i : 'q_'+q.key); if(!el || !F.contains(el)) return;
    if(fu){ if(q.type==='page') el.style.display = (FU && adaFU[i]) ? '' : 'none'; else if(!q.fu) el.style.display='none'; }
    else if(jn==='fit'){ if(q.type==='page') el.style.display='none'; }
    else if(!q.showIf && !q.showFn && !q.tes) el.style.display='';   // kembali ke Skrining pertama: tampilkan lagi yang disembunyikan mode lain
  });
  var tes=document.getElementById('tesInfo'); if(tes && fu) tes.style.display='none'; else if(tes) tes.style.display='';
}
function build(){
  F.innerHTML=kartuJenis()+htmlDaftar(function(q){return !isFit(q);})+'<button id="kirim" onclick="kirim()">Kirim & Lihat Hasil Saya</button>';
  F.addEventListener('change', eksklusif); F.addEventListener('change', kondisi); F.addEventListener('input', kondisi);
}
function nilai(q){
  var els=document.getElementsByName(q.key);
  if(q.type==='mc'||q.type==='scale'){ for(var i=0;i<els.length;i++) if(els[i].checked) return els[i].value; return ''; }
  if(q.type==='check'){ var a=[]; for(var j=0;j<els.length;j++) if(els[j].checked) a.push(els[j].value); return a; }
  return els[0]?els[0].value.trim():'';
}
function tampil(q){ var el=document.getElementById('q_'+q.key); return el && el.style.display!=='none'; }
function qDef(k){ return Q.filter(function(x){return x.key===k;})[0] || {key:k}; }
function val(k){ return nilai(qDef(k)); }
function cocok(v, w){ return Array.isArray(w) ? w.indexOf(v)>=0 : v===w; }
function angkaVal(k){ var x=parseFloat(String(val(k)).replace(',','.')); return isNaN(x)?null:x; }
function statusIbu(){
  if(val('jk')!=='Perempuan' || !tampil(qDef('hamil'))) return '';
  var h=val('hamil'); return h==='Sedang hamil'?'hamil':h==='Sedang menyusui'?'menyusui':'';
}
/* Indikasi skrining anemia: Hb rendah, hamil/menyusui, atau riwayat anemia (sama dengan indikasiAnemia_ di server) */
function anemiaIndikasi(){
  var si=statusIbu(), jk=val('jk'), hb=angkaVal('hb');
  var batas=si==='hamil'?11:(jk==='Laki-laki'?13:12);
  return (hb!=null && hb<batas) || !!si || (val('penyakit')||[]).indexOf('Anemia (kurang darah)')>=0;
}
var FUNGSI_TAMPIL={ anemia: anemiaIndikasi, adaAgama: function(){ return !!document.getElementsByName('agama').length && val('agama')!==''; } };
/* pilihan jawaban yang menyesuaikan jawaban lain (mis. puasa sesuai agama) */
function aturOpsi(){
  Q.forEach(function(q){ if(!q.optsBy) return; var els=document.getElementsByName(q.key); if(!els.length) return;
    var v=val(q.optsBy.key), boleh=null, buang=[];
    if(q.optsBy.pilih) boleh=q.optsBy.pilih[v] || q.optsBy.pilih['*'];
    if(q.optsBy.kecuali) buang=q.optsBy.kecuali[v] || [];
    [].forEach.call(els, function(e){ var ok=(!boleh || boleh.indexOf(e.value)>=0) && buang.indexOf(e.value)<0;
      e.parentNode.style.display=ok?'':'none'; if(!ok) e.checked=false; });
  });
}
/* Logika sama dengan skriningAnemia_ di server */
function anemiaFlag(){
  var si=statusIbu(), jk=val('jk'), hb=angkaVal('hb');
  var gej=tampil(qDef('gejalaAnemia')) ? (val('gejalaAnemia')||[]).filter(function(x){return x!=='Tidak ada';}).length : 0;
  var haid=tampil(qDef('haid'))?val('haid'):'';
  var f=(/Lebih dari 7/.test(haid)?1:0)+(/^≤ 2/.test(val('hewani'))?1:0)+(val('tehMakan')==='Sering'?1:0)+(si?1:0);
  var batas=si==='hamil'?11:(jk==='Laki-laki'?13:12);
  var dx=(val('penyakit')||[]).indexOf('Anemia (kurang darah)')>=0;
  var rendah=hb!=null && hb<batas;
  return rendah || dx || (hb==null && (gej>=3 || (gej>=2 && f>=1)));
}
function setUtama(){
  var si=statusIbu(); if(si) return si;
  var bb=angkaVal('bb'), tb=angkaVal('tb');
  if(!(bb>=30&&bb<=250&&tb>=130&&tb<=210)) return '';
  return bb/Math.pow(tb/100,2) < 18.5 ? 'kurang' : 'lebih';
}
var NAMA_SET={lebih:'menjaga berat badan ideal & mencegah obesitas', kurang:'menaikkan berat badan dengan sehat', hamil:'gizi ibu hamil', menyusui:'gizi ibu menyusui', anemia:'anemia (kurang darah)',
  hipertensi:'hipertensi', diabetes:'diabetes', lipid:'kolesterol & trigliserida', asamurat:'asam urat', cerna:'kesehatan pencernaan'};
/* Kondisi khusus → set soal tambahan (urutan prioritas). Total soal maksimal 15: 10 soal utama + ≤ 5 soal tambahan. */
function adaPenyakit(re){ return (val('penyakit')||[]).some(function(x){ return re.test(x); }); }
function setTambahanAktif(){
  var jk=val('jk'), a=[];
  var sis=angkaVal('sis'), dia=angkaVal('dia'), gdp=angkaVal('gdp'), kol=angkaVal('kol'), tg=angkaVal('tg'), au=angkaVal('au');
  if(anemiaFlag()) a.push('anemia');
  if(adaPenyakit(/^Hipertensi/) || (sis!=null&&sis>=140) || (dia!=null&&dia>=90)) a.push('hipertensi');
  if(adaPenyakit(/^Diabetes/) || (gdp!=null&&gdp>=100)) a.push('diabetes');
  if(adaPenyakit(/^Dislipidemia/) || (kol!=null&&kol>=200) || (tg!=null&&tg>=150)) a.push('lipid');
  if(adaPenyakit(/^Hiperurisemia/) || (au!=null && au>(jk==='Laki-laki'?7:6))) a.push('asamurat');
  if((val('cerna')||[]).some(function(x){return x!=='Tidak ada keluhan';}) || adaPenyakit(/^(Maag|Diare|Konstipasi|Wasir)/)) a.push('cerna');
  return a;
}
/* Ambil soal tambahan bergiliran dari setiap kondisi aktif sampai sisa kuota (15 − soal utama) */
function soalTambahan(sets, kuota){
  var antre=sets.map(function(st){ return Q.filter(function(q){ return q.tes===st; }).map(function(q){ return q.key; }); }), pilih=[], i=0;
  while(pilih.length<kuota && antre.some(function(x){return x.length;})){ var x=antre[i%antre.length]; if(x.length) pilih.push(x.shift()); i++; }
  return pilih;
}
var depAkhir={};
function isiDependen(){
  Q.forEach(function(q){ if(!q.dep) return;
    var induk=nilai({key:q.dep, type:'list'}); if(depAkhir[q.key]===induk) return; depAkhir[q.key]=induk;
    var sel=document.getElementsByName(q.key)[0], list=(q.depOpts||{})[induk]||[];
    sel.innerHTML='<option value="">'+(induk?'– pilih jabatan –':'– pilih departemen dulu –')+'</option>'+list.map(function(o){return '<option>'+esc(o)+'</option>';}).join('');
  });
}
/* pilihan "Tidak ada…/Belum terbiasa…" tidak bisa dicentang bersama pilihan lain */
function eksklusif(ev){
  var e=ev.target; if(!e || e.type!=='checkbox' || !e.checked) return;
  var re=/^(Tidak ada|Belum terbiasa)/, semua=document.getElementsByName(e.name);
  [].forEach.call(semua, function(x){ if(x!==e && (re.test(e.value) || re.test(x.value))) x.checked=false; });
}
function kondisi(){
  isiDependen(); aturOpsi();
  // tampil/sembunyi pertanyaan & halaman bersyarat (berurutan, induk selalu lebih dulu)
  Q.forEach(function(q, i){ if(!q.showIf && !q.showFn) return;
    var ok=true;
    if(q.showFn) ok=FUNGSI_TAMPIL[q.showFn]();
    if(ok && q.showIf){ var src=qDef(q.showIf[0]); ok=tampil(src) && cocok(nilai(src), q.showIf[1]); }
    var el=document.getElementById(q.type==='page' ? 'pg_'+i : 'q_'+q.key); if(el) el.style.display = ok ? '' : 'none'; });
  var utama=setUtama(), info=document.getElementById('tesInfo');
  var nUtama=utama ? Q.filter(function(q){return q.tes===utama;}).length : 0;
  var tambah=utama ? setTambahanAktif() : [], pilih=soalTambahan(tambah, Math.max(0, 15-nUtama));
  var setDipakai=tambah.filter(function(st){ return pilih.some(function(k){ return qDef(k).tes===st; }); });
  Q.forEach(function(q){ var el=q.tes && document.getElementById('q_'+q.key); if(el) el.style.display = (q.tes===utama || pilih.indexOf(q.key)>=0) ? '' : 'none'; });
  if(info){ var nama=[utama].concat(setDipakai).filter(Boolean).map(function(a){return NAMA_SET[a];});
    info.textContent = !utama ? 'Isi berat badan dan tinggi badan di bagian B terlebih dahulu – soal akan muncul di sini.'
    : 'Soal untuk Anda (' + (nUtama+pilih.length) + ' soal): studi kasus seputar ' + (nama.length>1 ? nama.slice(0,-1).join(', ')+' dan '+nama[nama.length-1] : nama[0]) + '.'; }
  terapkanFU();
}
function kumpul(pakai){
  var data={}, salah=null;
  Q.forEach(function(q){
    if(!q.key || !pakai(q)) return;
    var box=document.getElementById('q_'+q.key), msg=box.querySelector('.msg');
    box.classList.remove('err'); msg.textContent='';
    if(!tampil(q)) return;
    var v=nilai(q), kosong=(v===''||(Array.isArray(v)&&!v.length)), e='';
    if((q.req || (q.reqIf && cocok(val(q.reqIf[0]), q.reqIf[1]))) && kosong) e='Wajib diisi';
    else if(q.type==='num' && !kosong){ var x=parseFloat(String(v).replace(',','.')); if(isNaN(x)||x<q.min||x>q.max) e='Isi angka antara '+q.min+'–'+q.max; else v=x; }
    if(q.pola==='hp4' && !kosong && !/^[0-9]{4}$/.test(String(v))) e='Isi tepat 4 angka terakhir nomor HP';
    if(q.key==='dia' && !kosong && nilai(Q.filter(function(z){return z.key==='sis';})[0])==='') e='Isi juga angka atas (sistolik)';
    if(e){ box.classList.add('err'); msg.textContent=e; if(!salah) salah=box; }
    data[q.key]=v;
  });
  if(salah) salah.scrollIntoView({behavior:'smooth',block:'center'});
  return salah ? null : data;
}
function kirim(){
  var data=kumpul(function(q){return !isFit(q);}); if(!data) return;
  var b=document.getElementById('kirim'); b.disabled=true; b.textContent='Menghitung kebutuhan gizi Anda…';
  var run=google.script.run.withSuccessHandler(hasil).withFailureHandler(function(err){
    b.disabled=false; b.textContent='Kirim & Lihat Hasil Saya'; alert('Gagal mengirim, coba lagi. ('+err.message+')');
  });
  if(FU) run.simpanFollowUp(FU.nrp, FU.hp4, data); else run.simpanRespons(data);
}
function tabel2(rows){ // ringkasan per kelompok; 2 pasang per baris bila pendek, urutan tetap
  var out='<table class="ring">', buf=null;
  function sel(r){ return '<td class="lb">'+esc(r[0])+'</td><td>'+esc(r[1])+'</td>'; }
  function flush(){ if(buf){ out+='<tr>'+sel(buf)+'<td></td><td></td></tr>'; buf=null; } }
  rows.forEach(function(r){
    if(r[0]==='#'){ flush(); out+='<tr><td colspan="4" class="grp">'+esc(r[1])+'</td></tr>'; return; }
    if(buf){ var pjg2=String(r[1]).length>30 && buf[2]!=='pasang'; if(!pjg2 && r[2]!=='penuh'){ out+='<tr>'+sel(buf)+sel(r)+'</tr>'; buf=null; return; } flush(); }
    if(r[2]==='penuh' || (String(r[1]).length>30 && r[2]!=='pasang')) out+='<tr><td class="lb">'+esc(r[0])+'</td><td colspan="3">'+esc(r[1])+'</td></tr>';
    else buf=r; });
  flush();
  return out+'</table>'; }
function tabel(rows, h){ return '<table>'+(h?'<tr><th>'+h.join('</th><th>')+'</th></tr>':'')+rows.map(function(r){return '<tr><td>'+r.map(esc).join('</td><td>')+'</td></tr>';}).join('')+'</table>'; }
function salin(){ var i=document.getElementById('lnk'); i.select(); i.setSelectionRange(0,9999);
  try{ if(navigator.clipboard) navigator.clipboard.writeText(i.value); else document.execCommand('copy'); }catch(e){ document.execCommand('copy'); }
  alert('Link disalin. Tempel di WhatsApp atau catatan Anda.'); }
/* Nama file PDF mengikuti judul dokumen saat dicetak: "<Jenis> - <Nama klien> - <tanggal>" */
function namaFile(jenis){ var n=(HASIL&&HASIL.nama||'Klien').replace(/[\/:*?"<>|]/g,'').trim(), t=(HASIL&&HASIL.tanggal||'').replace(/[\/:*?"<>|,]/g,'').trim();
  return jenis+' - '+n+(t?' - '+t:''); }
function cetak(kelas, jenis){ var judulLama=document.title; document.title=namaFile(jenis); if(kelas) document.body.classList.add(kelas);
  window.print(); setTimeout(function(){ if(kelas) document.body.classList.remove(kelas); document.title=judulLama; }, 1000); }
function cetakHasil(){ cetak('hanyaHasil','Hasil Skrining Gizi'); }
/* Satu PDF: Lembar Konsultasi di halaman pertama, lalu hasil skrining sebagai lampiran */
function cetakGabung(){
  var H=document.getElementById('hasil'), L=H.querySelector('.lembar'); if(!L){ cetakHasil(); return; }
  var asal=L.nextSibling, tanda=document.createElement('div');
  tanda.className='lampiran'; tanda.innerHTML='<h2>Lampiran – Hasil Skrining Gizi</h2>';
  H.insertBefore(L, H.firstChild); H.insertBefore(tanda, L.nextSibling);
  var judulLama=document.title; document.title=namaFile('Lembar Konsultasi & Hasil Skrining Gizi');
  document.body.classList.add('cetakGabung'); window.print();
  setTimeout(function(){ document.body.classList.remove('cetakGabung'); document.title=judulLama;
    if(tanda.parentNode) tanda.parentNode.removeChild(tanda); H.insertBefore(L, asal); }, 1000);
}
function cetakLembar(){ cetak('hanyaLembar','Lembar Konsultasi Gizi'); }
function cetakDok(){ cetak('hanyaDok','Program Fit 3 Bulan'); }
/* isi ulang jawaban Program Fit yang sudah tersimpan (agar cukup mengubah yang perlu) */
function isiAwal(d, wadah){
  Object.keys(d).forEach(function(k){ var els=wadah.querySelectorAll('[name="'+k+'"]'), v=String(d[k]);
    [].forEach.call(els, function(e){ if(e.type==='radio') e.checked=(e.value===v); else if(e.type==='checkbox') e.checked=(', '+v+', ').indexOf(', '+e.value+', ')>=0; else e.value=v; }); });
}
function keFit(){ var t=document.getElementById('tawarFit'); if(t){ bukaFit(); } }
function daftar(arr, cls){ return arr.map(function(t){return '<div class="'+(cls||'tip')+'">'+esc(t)+'</div>';}).join(''); }
var HASIL=null;
var LENGKAPI=[];
function pakaiFit(q){ return isFit(q) || (q.key && LENGKAPI.indexOf(q.key)>=0); }
function bukaFit(){
  var c=document.getElementById('tawarFit');
  LENGKAPI=(HASIL && HASIL.lengkapi) || [];
  if(LENGKAPI.length) F.innerHTML='';   // hindari nama isian ganda dengan form utama yang sudah tidak dipakai
  var tambahan = LENGKAPI.length ? '<div class="card lengkapi"><h2>Lengkapi Data yang Terlewat</h2><p class="desc">Beberapa data di skrining Anda masih kosong. Lengkapi bila ada agar program lebih tepat. Nilai lab/tensi boleh dikosongkan bila belum diperiksa.</p>'
      + htmlDaftar(function(q){ return q.key && LENGKAPI.indexOf(q.key)>=0; }, true) + '</div>' : '';
  c.innerHTML=tambahan+htmlDaftar(isFit)+'<button id="kirimFit" class="b-fit" onclick="kirimFit()">Buat Program Saya</button>';
  if(!c._dengar){ c.addEventListener('change', eksklusif); c.addEventListener('change', kondisi); c.addEventListener('input', kondisi); c._dengar=1; }
  if(HASIL && HASIL.dataFit) isiAwal(HASIL.dataFit, c);
  kondisi();
  c.scrollIntoView({behavior:'smooth',block:'start'});
}
function kirimFit(){
  var data=kumpul(pakaiFit); if(!data) return;
  var b=document.getElementById('kirimFit'); b.disabled=true; b.textContent='Menyusun Program Fit 3 bulan Anda…';
  google.script.run.withSuccessHandler(function(res){ hasil(res); var p=document.getElementById('programFit'); if(p) p.scrollIntoView({block:'start'}); })
    .withFailureHandler(function(err){ b.disabled=false; b.textContent='Buat Program Saya'; alert('Gagal menyimpan, coba lagi. ('+err.message+')'); })
    .simpanFit(HASIL.idRespons, HASIL.tokenAkses, data);
}
function angkaID(x,d){ return x==null ? '–' : Number(x).toFixed(d||0).replace('.',','); }
function grafikTren(K, key, label, sat, dd){
  var p=K.filter(function(k){return k[key]!=null;}); if(p.length<2) return '';
  var W=560,H=150,L=44,Rt=34,T=18,B=34, v=p.map(function(k){return k[key];});
  var mn=Math.min.apply(null,v), mx=Math.max.apply(null,v); if(mx-mn<1){ mx+=1; mn-=1; } var pad=(mx-mn)*0.15; mn-=pad; mx+=pad;
  var X=function(i){ return L+(p.length===1?0:i*(W-L-Rt)/(p.length-1)); }, Y=function(y){ return T+(mx-y)*(H-T-B)/(mx-mn); };
  var g='<svg viewBox="0 0 '+W+' '+H+'" width="100%" style="max-width:560px;display:block;margin:6px 0 2px" role="img" aria-label="Grafik tren '+esc(label)+'">';
  [mn+pad, (mn+mx)/2, mx-pad].forEach(function(y){ g+='<line x1="'+L+'" x2="'+(W-Rt)+'" y1="'+Y(y)+'" y2="'+Y(y)+'" stroke="#E5E8E8"/><text x="'+(L-6)+'" y="'+(Y(y)+4)+'" font-size="11" text-anchor="end" fill="#7B7D7D">'+angkaID(y,dd)+'</text>'; });
  g+='<polyline fill="none" stroke="#117A65" stroke-width="2.5" points="'+p.map(function(k,i){return X(i)+','+Y(k[key]);}).join(' ')+'"/>';
  p.forEach(function(k,i){ g+='<circle cx="'+X(i)+'" cy="'+Y(k[key])+'" r="4.5" fill="#fff" stroke="#117A65" stroke-width="2"/>'
    +'<text x="'+X(i)+'" y="'+(Y(k[key])-9)+'" font-size="12" font-weight="bold" text-anchor="middle" fill="#0B5345">'+angkaID(k[key],dd)+'</text>'
    +'<text x="'+X(i)+'" y="'+(H-14)+'" font-size="11" text-anchor="middle" fill="#566573">Ke-'+k.ke+'</text>'
    +'<text x="'+X(i)+'" y="'+(H-2)+'" font-size="10" text-anchor="middle" fill="#99A3A4">'+esc(k.tgl.replace(/^([0-9]+ [A-Za-z]{3})[A-Za-z]* .*$/,'$1'))+'</text>'; });
  return '<p class="small" style="margin:10px 0 0"><b>'+esc(label)+'</b> ('+esc(sat)+')</p>'+g+'</svg>';
}
function kartuTren(t){
  var warnaS={Membaik:'#1DB171',Tetap:'#7B7D7D',Memburuk:'#E5484D'}[t.status];
  var h='<div class="card k-teal tren"><h2>Tren Follow Up – Kunjungan ke-'+t.n+'</h2>';
  h+='<p class="small">Dibandingkan dengan skrining awal '+esc(t.tglAwal)+'. Status keseluruhan: <span class="status-tren" style="background:'+warnaS+'">'+esc(t.status)+'</span> ('+t.baik+' membaik, '+t.buruk+' memburuk)</p>';
  h+='<table><tr><th>Indikator</th><th>Awal</th><th>Sekarang</th><th>Perubahan</th></tr>'+t.ringkas.map(function(x){
    var tanda=x.selisih==null?'':(x.selisih>0?'▲ ':x.selisih<0?'▼ ':'= ');
    var ket={baik:'membaik',buruk:'perlu perhatian',tetap:'stabil'}[x.arah]||'';
    return '<tr><td>'+esc(x.label)+'</td><td>'+angkaID(x.awal,x.d)+'</td><td>'+angkaID(x.akhir,x.d)+'</td><td class="'+esc(x.arah)+'">'+(x.selisih==null?'–':tanda+angkaID(Math.abs(x.selisih),x.d)+' '+esc(x.satuan))+(ket?'<br><span class="small">'+ket+'</span>':'')+'</td></tr>';
  }).join('')+'</table>';
  h+=grafikTren(t.kunjungan,'bb','Berat badan','kg',1)+grafikTren(t.kunjungan,'lp','Lingkar perut','cm',0)+grafikTren(t.kunjungan,'skorPola','Skor pola makan (makin kecil makin baik)','0–26',0);
  return h+'<p class="small">Lab yang tidak diperiksa ulang memakai nilai terakhir yang tersedia.</p></div>';
}
function hasil(r){
  HASIL=r;
  var h='<div class="cetakinfo">Hasil skrining: <b>'+esc(r.nama)+'</b> · ID '+esc(r.idRespons||'-')+' · '+esc(r.tanggal)+'</div>';
  h+='<div class="card k-hero"><h2>Hasil Skrining Gizi – '+esc(r.nama)+'</h2><p class="small">'+esc(r.tanggal)+'</p>';
  h+='<p style="margin:10px 0 2px">'+esc(r.labelIMT)+'</p><div class="big">'+esc(r.imt)+' <span class="pill" style="background:'+r.warna+'">'+esc(r.katIMT)+'</span></div>';
  h+='<p>Berat badan normal untuk tinggi Anda: <b>'+esc(r.bbNormal)+'</b><br>Lingkar perut: <b>'+esc(r.lp)+'</b></p>';
  if(r.targetBB.length) h+='<p style="margin-bottom:4px"><b>Target berat badan Anda</b></p>'+daftar(r.targetBB);
  h+='</div>';
  if(r.tren) h+=kartuTren(r.tren);
  if(r.peringatan.length){ h+='<div class="card k-pink"><h2>Perlu Diperhatikan</h2>'+daftar(r.peringatan,'warn')+'</div>'; }
  if(r.ibu){ h+='<div class="card k-lav"><h2>Panduan '+esc(r.ibu.judul)+'</h2>'+r.ibu.saran.map(function(t){return '<div class="'+(/^PENTING|SEGERA/.test(t)?'warn':'tip')+'">'+esc(t)+'</div>';}).join('')+'</div>'; }
  h+='<div class="card k-peach"><h2>Kebutuhan Gizi Harian Anda</h2>';
  h+='<p style="margin:0">Target energi</p><div class="big">'+esc(r.energi)+' <span style="font-size:16px">kkal/hari</span></div>';
  h+='<p class="small">'+esc(r.jenisDiet)+' · kebutuhan dasar ± '+esc(r.tdee)+' kkal</p>';
  h+='<div class="grid3"><div><b>'+r.protein+' g</b>Protein</div><div><b>'+r.lemak+' g</b>Lemak</div><div><b>'+r.kh+' g</b>Karbohidrat</div></div>';
  if(r.khusus) h+='<p class="small">Perkiraan untuk ibu hamil/menyusui; akan disesuaikan oleh ahli gizi/bidan saat konsultasi.</p>';
  h+='</div>';
  if(r.makanSiang.length){
    h+='<div class="card k-sky"><h2>Pembagian Kalori per Waktu Makan</h2>';
    h+=(r.makanMalam.length?'<p class="desc"><b>Saat day shift / hari biasa</b></p>':'')+tabel(r.makanSiang);
    if(r.makanMalam.length) h+='<p class="desc" style="margin-top:12px"><b>Saat night shift</b></p>'+tabel(r.makanMalam);
    h+='</div>';
  }
  if(r.porsiAwam){ var pa=r.porsiAwam;
    h+='<div class="card k-lemon"><h2>Porsi Makan Sehari</h2><p class="desc">Takaran untuk 1 hari (± '+pa.kkal+' kkal) memakai ukuran sehari-hari: centong, potong, mangkuk.</p>';
    h+='<div class="piring"><svg viewBox="0 0 120 120" width="112" height="112" role="img" aria-label="Isi Piringku"><circle cx="60" cy="60" r="56" fill="#fff" stroke="#D5DBDB" stroke-width="3"/>'
      +'<path d="M60 60 L60 6 A54 54 0 0 0 60 114 Z" fill="#82C99A"/><path d="M60 60 L60 6 A54 54 0 0 1 114 60 Z" fill="#F7DC6F"/><path d="M60 60 L114 60 A54 54 0 0 1 60 114 Z" fill="#F0A472"/>'
      +'<text x="33" y="58" font-size="9" text-anchor="middle" font-weight="bold" fill="#1D5E35">Sayur</text><text x="33" y="69" font-size="9" text-anchor="middle" font-weight="bold" fill="#1D5E35">& buah</text>'
      +'<text x="83" y="42" font-size="9" text-anchor="middle" font-weight="bold" fill="#7D6608">Nasi</text><text x="83" y="86" font-size="9" text-anchor="middle" font-weight="bold" fill="#873600">Lauk</text></svg>'
      +'<div><b>Isi Piringku setiap makan:</b><br>½ piring sayur & buah · ¼ piring nasi · ¼ piring lauk (hewani + tahu/tempe). Minum air putih, bukan minuman manis.</div></div>';
    h+=tabel(pa.list,['Makanan','Sehari','Takaran mudahnya']);
    if(pa.menu&&pa.menu.waktu){ h+='<h3 class="sub3">Contoh menu 1 hari</h3>'+pa.menu.waktu.map(function(w){ return '<div class="menuW"><b>'+esc(w.judul)+'</b><ul>'+w.isi.map(function(t){return '<li>'+esc(t)+'</li>';}).join('')+'</ul></div>'; }).join('');
      h+='<p class="small">Menu bisa ditukar dengan lauk/sayur lain di mess yang setara. Pilih yang direbus, dikukus, atau dibakar.</p>'; }
    h+='</div>';
  }
  if(r.anjuran&&(r.anjuran.anjur.length||r.anjuran.hindari.length)){ var an=r.anjuran;
    h+='<div class="card k-mint"><h2>Makanan Dianjurkan & Dihindari</h2><p class="desc">Disesuaikan dengan hasil skrining dan riwayat kesehatan Anda.</p><div class="dua">';
    h+='<div class="kol ok"><h3>Dianjurkan</h3>'+an.anjur.map(function(x){return '<div class="mk"><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></div>';}).join('')+'</div>';
    h+='<div class="kol no"><h3>Batasi / hindari</h3>'+an.hindari.map(function(x){return '<div class="mk"><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></div>';}).join('')+'</div></div>';
    if(an.catatan.length) h+='<p style="margin:10px 0 4px"><b>Catatan khusus</b></p>'+daftar(an.catatan,'warn');
    h+='</div>';
  }
  if(r.puasa){ h+='<div class="card k-teal"><h2>Panduan Saat Berpuasa</h2>'+daftar(r.puasa)+'</div>'; }
  if(r.materi&&r.materi.length){ h+='<div class="card k-sky noprint"><h2>Lembar Balik untuk Anda (PDF)</h2><p class="small">Materi dipilih sesuai hasil Anda – buka, unduh, atau cetak sendiri.</p>'+r.materi.map(function(m){
      return '<div class="materi"><div><b>'+esc(m.judul)+'</b><br><span class="small">'+esc(m.alasan)+'</span></div><a class="noprint" href="'+esc(m.url)+'" target="_blank" rel="noopener"><button class="b-materi">Buka PDF</button></a><span class="hanyacetak small">'+esc(m.url)+'</span></div>'; }).join('')+'</div>'; }
  if(r.cerna&&r.cerna.length){ h+='<div class="card k-peach"><h2>Keluhan Pencernaan</h2>'+daftar(r.cerna)+'</div>'; }
  if(r.anemia){ h+='<div class="card k-rose"><h2>Skrining Anemia</h2><p><b>'+esc(r.anemia.status)+'</b></p>'+daftar(r.anemia.saran)+'</div>'; }
  if(r.aktivitas.length){ h+='<div class="card k-mint"><h2>Rencana Aktivitas Fisik</h2>'+daftar(r.aktivitas)+'</div>'; }
  if(r.program.length){ h+='<div class="card k-lilac"><h2>Tips Program Penurunan Berat Badan</h2>'+r.program.map(function(p){return '<div class="tip"><b>'+esc(p.judul)+'</b><br>'+esc(p.isi)+'</div>';}).join('')+'</div>'; }
  if(r.langkah.length){ h+='<div class="card k-lemon"><h2>Langkah Kecil yang Konsisten</h2>'+daftar(r.langkah)+'</div>'; }
  h+='<div class="card k-peach"><h2>Kebiasaan yang Perlu Diperbaiki</h2>';
  h+= r.kebiasaan.length ? r.kebiasaan.map(function(k){return '<div class="tip"><b>'+esc(k.label)+'</b><br>'+esc(k.tip)+'</div>';}).join('') : '<p>Kebiasaan makan Anda sudah baik. Pertahankan!</p>';
  h+='</div>';
  if(r.stres){
    var ws=r.stres.kategori==='Tinggi'?'#F8C4C4':r.stres.kategori==='Sedang'?'#FDDDB5':'#C8EBD3';
    h+='<div class="card k-sky"><h2>Stres & Kelelahan Kerja</h2><div class="big">'+r.stres.skor+' <span style="font-size:16px">/ 10</span> <span class="pill" style="background:'+ws+'">'+esc(r.stres.kategori)+'</span></div>';
    h+='<p>'+esc(r.stres.pesan)+'</p><p class="small">Rendah 0–3 | Sedang 4–6 | Tinggi 7–10 · skrining singkat, bukan diagnosis.</p></div>';
  }
  var ulasHtml=function(t){ if(!t.ulas.length) return '<p>Luar biasa, semua jawaban Anda paling tepat!</p>';
    return '<p style="margin-top:10px"><b>Pembahasan soal yang belum tepat:</b></p>'+t.ulas.map(function(u){ return '<div class="tip"><b>'+esc(u.soal)+'</b><br><span class="small">Jawaban Anda ('+u.poin+' poin): '+esc(u.jawabanAnda)+'</span><br>✔ Paling tepat: <b>'+esc(u.terbaik)+'</b><br><span class="small">'+esc(u.jelas)+'</span></div>'; }).join(''); };
  var warnaTes=function(k){ return k==='Baik'?'#C8EBD3':k==='Cukup'?'#FDDDB5':'#F8C4C4'; };
  var tesAll=r.tes||[], tesUtama=tesAll[0], tesTambah=tesAll.slice(1);
  if(tesUtama){
    h+='<div class="card k-lilac"><h2>Nilai Pengetahuan – '+esc(tesUtama.set)+'</h2>';
    h+='<div class="big">'+tesUtama.nilai+' <span style="font-size:16px">/ 100</span> <span class="pill" style="background:'+warnaTes(tesUtama.kategori)+'">'+esc(tesUtama.kategori)+'</span></div>';
    h+='<p class="small">Skor '+tesUtama.skor+' dari '+(tesUtama.jumlahSoal*2)+' · Baik = 100 (semua tepat) | Cukup 80–99 | Kurang &lt; 80</p>'+ulasHtml(tesUtama)+'</div>';
  }
  if(tesTambah.length){
    h+='<div class="card k-lilac"><h2>Soal Tambahan Sesuai Kondisi Anda</h2><table><tr><th>Topik</th><th>Soal</th><th>Nilai</th></tr>';
    tesTambah.forEach(function(t){ h+='<tr><td>'+esc(t.set)+'</td><td>'+t.jumlahSoal+'</td><td><b>'+t.nilai+'</b> <span class="pill" style="background:'+warnaTes(t.kategori)+'">'+esc(t.kategori)+'</span></td></tr>'; });
    h+='</table>';
    var semuaUlas={set:'',ulas:[]}; tesTambah.forEach(function(t){ semuaUlas.ulas=semuaUlas.ulas.concat(t.ulas); });
    h+=ulasHtml(semuaUlas)+'</div>';
  }
  var ks=r.konsul||{};
  h+='<div class="card k-mint langkah"><h2>Langkah Selanjutnya</h2>'+(ks.nama?'':'<p>'+esc(r.pesanPrioritas)+'</p>');
  if(ks.nama){
    h+='<div class="ajak"><b>Hasil ini baru langkah awal.</b> '+esc(ks.ajakan)+' Tanpa diet ekstrem, tetap makan di mess, dan disesuaikan dengan jadwal shift Anda. <b>Gratis untuk seluruh karyawan.</b></div>';
    h+='<div class="kontakNut"><div class="ikonNut"></div><div><div class="nmNut">'+esc(ks.nama)+'</div><div class="small">'+esc(ks.peran)+'</div>'
      +'<div class="hpNut">'+esc(ks.hp)+' <span class="small">(telepon / WhatsApp)</span></div>'+(ks.std?'<div class="small" style="margin-top:2px">STD: <b>'+esc(ks.std)+'</b></div>':'')+'</div></div>';
    h+='<p style="margin:10px 0 4px"><b>Jadwal konsultasi gizi</b> – datang ke mess sesuai hari, atau hubungi untuk atur waktu lain:</p>';
    h+='<table class="jadwalK"><tr>'+ks.jadwal.map(function(j){return '<th'+(ks.mess&&j[1]===ks.mess?' class="kamu"':'')+'>'+esc(j[0])+'</th>';}).join('')+'</tr><tr>'
      +ks.jadwal.map(function(j){return '<td'+(ks.mess&&j[1]===ks.mess?' class="kamu"':'')+'>'+esc(j[1])+(ks.mess&&j[1]===ks.mess?'<br><span class="small">mess Anda</span>':'')+'</td>';}).join('')+'</tr></table>';
    h+='<p class="small" style="margin:4px 0 8px">'+ks.jam.map(esc).join(' · ')+'</p>';
    h+='<div class="tip">Bawa hasil ini (cetak atau di HP) saat konsultasi.'+(ks.bawaRujukan?' <b>Untuk follow up MCU, bawa juga surat rujukan (012) dan Summary Discharge (sumdis) dari dokter site.</b>':'')+'</div>';
    h+='<a class="noprint" href="'+esc(ks.wa)+'" target="_blank" rel="noopener"><button class="b-wa">Atur Jadwal via WhatsApp</button></a>';
  } else h+='<p class="small">Hubungi: '+esc(r.kontak)+'</p>';
  h+='<p class="small">Hasil ini adalah skrining awal berdasarkan data yang Anda isi sendiri, bukan diagnosis medis. Angka kebutuhan gizi akan disesuaikan kembali saat konsultasi dengan ahli gizi.</p>';
  if(r.linkHasil){
    h+='<div class="noprint" style="margin-top:12px"><p style="margin-bottom:6px"><b>Link hasil pribadi Anda</b> – simpan atau kirim ke WhatsApp Anda sendiri, dan tunjukkan saat konsultasi:</p>';
    h+='<div class="linkbox"><input id="lnk" readonly value="'+esc(r.linkHasil)+'"><button onclick="salin()">Salin</button></div>';
    h+='<p class="small">Link ini hanya untuk Anda – jangan dibagikan ke orang lain. ID: '+esc(r.idRespons)+'</p>';
    if(r.linkLain && (r.fitTerisi || r.mode==='fit')) h+='<p class="small"><a href="'+esc(r.linkLain)+'">'+(r.mode==='fit'?'Lihat versi hasil sederhana':'Lihat versi lengkap + Program Fit 3 bulan')+' →</a></p>';
    h+='</div>';
  }
  h+='<div class="aksi noprint"><button onclick="cetakGabung()">Simpan Lembar Konsultasi + Hasil (PDF)</button>';
  if(r.fit) h+='<button class="b-fit" onclick="cetakDok()">Simpan Program Fit (PDF)</button>';
  else if(r.fitTerisi && r.linkLain) h+='<a href="'+esc(r.linkLain)+'"><button class="b-fit">Lihat Program Fit Saya</button></a>';
  else h+='<button class="b-fit" onclick="keFit()">Sesuaikan untuk Program Fit</button>';
  if(!PRESET) h+='<button class="b-ulang" onclick="location.reload()">Isi Form Baru</button>';
  h+='</div></div>';
  // Lembar konsultasi (ikut tercetak, halaman baru)
  var WP={P1:'#E5484D',P2:'#F2A100',P3:'#1DB171'}, wp=WP[r.prioritas]||'#7B7D7D';
  h+='<div class="card lembar" style="border-top:8px solid '+wp+'"><div class="kepalaL"><h2>Lembar Konsultasi Gizi</h2><span class="tandaP" style="background:'+wp+'">'+esc(r.labelPrioritas||r.prioritas||'')+(r.rujuk?' · RUJUK':'')+'</span></div><p class="small">ID '+esc(r.idRespons)+' · '+esc(r.tanggal)+' · Bawa lembar ini saat konsultasi.</p>';
  h+='<p class="sub-l"><b>A. Ringkasan data skrining</b></p>'+tabel2(r.ringkasan);
  if(r.pes&&r.pes.length){
    h+='<div class="blokPES"><table class="pes"><thead><tr><th colspan="4" class="judulPES"><b>B. Diagnosis gizi – format PES (eNCPT)</b> <span class="small">draf otomatis dari data skrining; dikonfirmasi/direvisi ahli gizi</span></th></tr><tr><th style="width:27%">Problem (kode eNCPT)</th><th style="width:31%">Etiologi (berkaitan dengan)</th><th>Signs/Symptoms (ditandai dengan)</th><th style="width:12%">Ceklis</th></tr></thead>';
    r.pes.forEach(function(d,i){ h+='<tr><td><b>'+(i+1)+'. '+esc(d.problem)+'</b><br><span class="small">'+esc(d.istilah)+' · <b>'+esc(d.kode)+'</b></span></td><td>'+esc(d.etiologi||'-')+'</td><td>'+esc(d.tanda)+'</td><td class="small" style="white-space:nowrap">☐ Sesuai<br>☐ Revisi</td></tr>'; });
    h+='</table>'+(r.ringkasan.filter(function(x){return x[0]!=='#';}).length>=24?'<p class="small" style="margin:3px 0 0">Revisi/diagnosis tambahan: ..........................................................................................</p>':'<p class="small" style="margin:3px 0 0">Kalimat PES: <i>[Problem]</i> berkaitan dengan <i>[Etiologi]</i> ditandai dengan <i>[Signs/Symptoms]</i>. Revisi/diagnosis tambahan:</p><div class="garis"></div>')+'</div>';
  }
  if(r.diskusi.length) h+='<p class="sub-l"><b>C. Bahan tanya jawab</b> <span class="small">panduan ahli gizi</span></p><ol class="dis">'+r.diskusi.map(function(t){return '<li>'+esc(t)+'</li>';}).join('')+'</ol>';
  h+='<p class="sub-l"><b>D. Intervensi gizi & target yang disepakati (SMART)</b></p>'+'<div class="garis"></div>'.repeat(r.ringkasan.filter(function(x){return x[0]!=='#';}).length>=24?2:3);
  h+='<p class="sub-l"><b>E. Monitoring & evaluasi / jadwal konsultasi berikutnya</b></p>'+'<div class="garis"></div>'.repeat(r.ringkasan.filter(function(x){return x[0]!=='#';}).length>=24?1:2);
  h+='<div class="ttd"><div>Klien<div class="ruang"></div>( '+esc(r.nama)+' )</div><div>Ahli Gizi<div class="ruang"></div>( ............................ )</div></div></div>';
  // Program Fit paling bawah: dokumen (bila sudah diisi) atau tawaran untuk mengisinya
  if(r.fit){ var D=r.fit;
    var md=function(t){ return esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>'); };
    var tb=function(t){ var x='<table class="dt"><tr>'+t.head.map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr>';
      t.rows.forEach(function(rw){ x+='<tr>'+rw.map(function(c,i){ return '<td'+((t.kosong&&i>0)||(t.isiKosong&&t.isiKosong.indexOf(i)>=0)?' class="isi"':'')+'>'+md(c)+'</td>'; }).join('')+'</tr>'; });
      return x+'</table>'; };
    var blk=function(b){
      if(b.p) return '<p>'+md(b.p)+'</p>';
      if(b.rumus) return '<p class="rumus">'+esc(b.rumus)+'</p>';
      if(b.h) return '<h4>'+esc(b.h)+'</h4>';
      if(b.ul) return '<ul>'+b.ul.map(function(t){return '<li>'+md(t)+'</li>';}).join('')+'</ul>';
      if(b.tabel) return tb(b.tabel);
      if(b.menu) return b.menu.map(function(w){ return '<p style="margin:6px 0 2px"><b>'+esc(w.judul)+'</b></p><ul>'+w.isi.map(function(t){return '<li>'+esc(t)+'</li>';}).join('')+'</ul>'; }).join('');
      return ''; };
    var d='<div class="dok" id="programFit">';
    d+='<h1>'+esc(D.judul)+'</h1><p class="dsub">'+esc(D.sub)+'</p>';
    d+='<table class="dt kontrol"><tr>'+D.kontrol.map(function(k){return '<th>'+esc(k[0])+'</th>';}).join('')+'</tr><tr>'+D.kontrol.map(function(k){return '<td>'+esc(k[1])+'</td>';}).join('')+'</tr></table>';
    d+='<h3>Data klien</h3><table class="dt klien">';
    for(var i=0;i<D.klien.length;i+=2){ var a=D.klien[i], b=D.klien[i+1]||['',''];
      d+='<tr><th>'+esc(a[0])+'</th><td>'+esc(a[1])+'</td><th>'+esc(b[0])+'</th><td>'+esc(b[1])+'</td></tr>'; }
    d+='</table>';
    D.bab.forEach(function(bb){ d+='<h2 class="dh">'+esc(bb.judul)+'</h2>'+bb.isi.map(blk).join(''); });
    d+='<div class="catatanp"><b>Catatan penggunaan.</b> '+esc(D.catatanPenggunaan)+'</div>';
    d+='<table class="dt ttdt"><tr>'+D.ttd.map(function(t){return '<th>'+esc(t[0])+'</th>';}).join('')+'</tr><tr>'+D.ttd.map(function(){return '<td class="ruangttd">(tanda tangan)</td>';}).join('')+'</tr><tr>'+D.ttd.map(function(t){return '<td>'+esc(t[1])+'</td>';}).join('')+'</tr></table>';
    d+='<h2 class="dh">Referensi acuan</h2><ol class="ref">'+D.referensi.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ol>';
    d+='<button class="noprint b-fit" onclick="cetakDok()">Simpan Program Fit (PDF)</button></div>';
    h+=d;
  }
  if(!r.fitTerisi){
    h+='<div id="tawarFit" class="noprint fitarea"><div class="card k-hero" style="border:2px dashed #FFCA00;background:#FFF8D6"><h2>Ingin Program Fit 3 Bulan?</h2>';
    h+='<p>Dapatkan program 12 minggu yang disesuaikan untuk Anda: target berat badan mingguan, 1 kebiasaan baru setiap 2 minggu, jadwal olahraga bertahap, ceklis yang bisa dicetak, dan contoh menu sesuai agama & pantangan makanan Anda.</p>';
    h+='<p class="small">Cukup menjawab beberapa pertanyaan singkat (± 2–3 menit). Belum sempat sekarang? Simpan link hasil Anda, atau nanti pilih <b>Tambah Program Fit</b> di awal form dengan NRP + 4 digit HP.</p><button class="b-fit" onclick="bukaFit()">Buat Program Fit 3 Bulan Saya</button></div></div>';
  } else if(r.mode!=='fit' && r.linkLain){
    h+='<div class="card k-hero noprint fitarea"><h2>Program Fit 3 Bulan Anda</h2><p>Anda sudah mengisi data Program Fit.</p><a href="'+esc(r.linkLain)+'"><button class="b-fit">Lihat Program Fit 3 Bulan Saya</button></a></div>';
  } else {
    h+='<div id="tawarFit" class="noprint fitarea"><div class="card" style="border:2px dashed #FFCA00;background:#FFF8D6"><h2>Ada yang berubah?</h2><p class="small">Pindah mess, ganti jadwal olahraga, atau pantangan berubah? Perbarui data Program Fit – jawaban sebelumnya sudah terisi, cukup ubah yang perlu.</p><button class="b-fit" onclick="bukaFit()">Perbarui Data Program Fit</button></div></div>';
  }
  F.classList.add('hide'); var H=document.getElementById('hasil'); H.innerHTML=h; H.classList.remove('hide'); window.scrollTo(0,0);
  if(r.mode==='fit' && PRESET){ var pf=document.getElementById('programFit'); if(pf) pf.scrollIntoView({block:'start'}); }
}
function mulai(){
if (PRESET) {
  if (PRESET.tidakDitemukan) document.getElementById('form').innerHTML = '<div class="card"><h2>Hasil tidak ditemukan</h2><p>Link tidak valid atau data sudah dihapus. Hubungi ahli gizi.</p></div>';
  else hasil(PRESET);
} else build();

}

/* ===== Penghubung ke Apps Script (pengganti google.script.run) ===== */
var API_URL = "https://script.google.com/macros/s/AKfycbyqjwWjWSvtlDCHV05YqInkmX9FfmJ-7g8diJoW3PB1fhT0Jhu0Dk9RdVJElMpB_YFx/exec";
function panggilApi(fn, args, ok, gagal){
  fetch(API_URL, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({fn:fn, args:args}) })
    .then(function(r){ return r.json(); })
    .then(function(j){ if(j.ok){ if(ok) ok(j.data); } else { (gagal||function(e){ alert(e.message); })({message:j.error}); } })
    .catch(function(e){ (gagal||function(x){ alert(x.message); })({message:'Koneksi ke server gagal. Periksa sinyal lalu coba lagi.'}); });
}
function buatRun(ok, gagal){
  return new Proxy({}, { get: function(_, nama){
    if(nama==='withSuccessHandler') return function(f){ return buatRun(f, gagal); };
    if(nama==='withFailureHandler') return function(f){ return buatRun(ok, f); };
    return function(){ panggilApi(nama, [].slice.call(arguments), ok, gagal); };
  }});
}
var google = { script: {} };
Object.defineProperty(google.script, 'run', { get: function(){ return buatRun(null, null); } });
(function muat(){
  var p = new URLSearchParams(location.search), qs = '?api=config';
  ['hasil','k','mode'].forEach(function(k){ if(p.get(k)) qs += '&' + k + '=' + encodeURIComponent(p.get(k)); });
  fetch(API_URL + qs).then(function(r){ return r.json(); }).then(function(c){
    if(!c.ok) throw new Error(c.error || 'gagal');
    Q = c.Q; PRESET = c.preset;
    if(PRESET && !PRESET.tidakDitemukan) document.title = 'Hasil Skrining Gizi – ' + (PRESET.nama || '');
    mulai();
  }).catch(function(e){
    F.innerHTML = '<div class="card"><h2>Formulir belum bisa dimuat</h2><p>Periksa koneksi internet, lalu muat ulang halaman. Bila tetap gagal, hubungi ahli gizi di 0822 9381 5954.</p><button onclick="location.reload()">Muat ulang</button></div>';
  });
})();
