# Skrining Gizi Mandiri Pekerja

Halaman web skrining gizi untuk pekerja Site PT BUMA Adaro – Mess Laburan (PT Patra Supplies & Services).

Alamat: https://bamsfirdaus14-gizi.github.io/Screening-Gizi-Pekerja-Mandiri/

## Cara kerja

- **Halaman web** (repo ini, GitHub Pages): form skrining, hasil pribadi, lembar konsultasi, Program Fit, dan cetak PDF.
- **Google Apps Script**: menghitung hasil dan menyimpan data ke Google Sheets. Alamatnya ada di `assets/app.js` (`API_URL`).
- **Google Sheets**: database, dashboard, rekap, dan tren follow up.

Repo ini tidak menyimpan data pekerja apa pun.

## Isi

| File | Fungsi |
|---|---|
| `index.html` | Halaman utama |
| `assets/app.css` | Tampilan (warna, huruf, tata letak, format cetak A4) |
| `assets/app.js` | Logika form dan penghubung ke Apps Script |
| `assets/fonts/` | Huruf Plus Jakarta Sans (SIL Open Font License) |

File di `assets/` dibuat otomatis dari kode Apps Script. Ubah form lewat kode Apps Script, lalu bangun ulang halaman ini.
