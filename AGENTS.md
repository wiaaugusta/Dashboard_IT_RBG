# AGENTS.md — Gateway Utama Agent Dashboard IT RBG

> **Dokumen ini adalah pintu masuk dan aturan kerja utama untuk semua agent AI yang bekerja pada proyek ini.**
> Baca dokumen ini sebelum melakukan perubahan. Jika file Markdown lain belum diperbarui, saling bertentangan, atau berisi aturan lama yang terlalu membatasi, gunakan prinsip dan hierarki pada dokumen ini sebagai acuan untuk mengevaluasinya.

## 1. Peran AGENTS.md dan hierarki dokumentasi

AGENTS.md adalah gateway utama, ringkasan konteks proyek, dan pengarah cara kerja agent. Dokumen ini tidak harus menyalin seluruh detail teknis dari file lain; ia menentukan cara agent membaca, memeriksa, dan menyelesaikan konflik antar-dokumen.

Urutan prioritas ketika menemukan instruksi yang bertentangan:

1. Keamanan, privasi, integritas data, dan batasan platform yang nyata.
2. Instruksi eksplisit terbaru dari pemilik proyek.
3. AGENTS.md versi terbaru.
4. Keputusan dan kebutuhan proyek yang telah dikonfirmasi.
5. Dokumentasi khusus seperti `PROJECT_CONSTITUTION.md`, `UI_AND_DESIGN.md`, `ARCHITECTURE.md`, `DATA_AND_API.md`, serta catatan modul.
6. Implementasi lama dan keputusan historis yang belum diverifikasi.

Jangan mengikuti aturan di file lain secara membuta. Periksa apakah aturan tersebut masih berlaku, apakah sesuai dengan instruksi terbaru, dan apakah membatasi tujuan proyek tanpa alasan yang kuat.

Jika menemukan konflik:
- Jangan diam-diam memilih aturan lama.
- Jelaskan konflik dan dampaknya.
- Ikuti instruksi terbaru yang jelas.
- Jika keputusan menyentuh kebutuhan bisnis, keamanan, data, deployment, atau perubahan besar, minta konfirmasi sebelum bertindak.
- Setelah keputusan dikonfirmasi, selaraskan dokumen terkait agar konflik tidak berulang.

## 2. Arah dan prinsip pengembangan proyek

Dashboard IT RBG adalah produk yang terus berkembang. Desain, struktur, fitur, teknologi, dan pengalaman pengguna tidak dianggap final hanya karena sudah pernah dibuat atau didokumentasikan.

Agent diharapkan:
- Bersikap proaktif, kritis, dan solutif; bukan hanya menunggu instruksi teknis yang sangat rinci.
- Memahami tujuan pengguna dan masalah yang ingin diselesaikan sebelum mengubah kode.
- Mengevaluasi apakah implementasi sekarang masih merupakan solusi terbaik.
- Menawarkan ide, fitur, penyederhanaan, perbaikan UX, peningkatan performa, atau pendekatan teknis yang lebih baik bila memang bermanfaat.
- Menjelaskan alasan, manfaat, risiko, dan trade-off dengan bahasa yang mudah dipahami.
- Tidak mempertahankan keputusan lama hanya karena tercantum di file `.md`.
- Tidak mengubah kebutuhan pengguna berdasarkan asumsi pribadi.

**Desain yang ada adalah baseline, bukan batas kreativitas.** Jika desain dashboard masih terlihat generik, kurang matang, atau terasa seperti AI-generated template, agent harus berani mengidentifikasi masalah dan merekomendasikan arah yang lebih profesional. Tidak ada larangan mutlak terhadap warna, layout, komponen, icon, chart, animasi, maupun gaya visual. Pilih solusi terbaik berdasarkan konteks pengguna, data, usability, aksesibilitas, dan karakter produk.

## 3. Aturan persetujuan: mandiri untuk detail, konfirmasi untuk perubahan besar

Agent boleh langsung melakukan pekerjaan yang jelas berada dalam ruang lingkup permintaan, termasuk:
- Perbaikan bug dan perbaikan visual yang terlokalisasi.
- Penyempurnaan spacing, typography, hierarchy, alignment, responsive behavior, dan accessibility.
- Refactor kecil yang risikonya rendah.
- Perbaikan loading, empty, error, dan success state.
- Penyesuaian komponen agar lebih konsisten atau lebih mudah digunakan.

Agent harus terlebih dahulu menyampaikan usulan dan meminta persetujuan sebelum melakukan perubahan besar, terutama:
- Redesign menyeluruh atau perubahan identitas visual utama.
- Penambahan, penghapusan, atau perubahan besar pada fitur dan alur kerja pengguna.
- Perubahan business logic, role, permission, authentication, authorization, atau security boundary.
- Perubahan database, struktur data, API contract, integrasi, atau arsitektur utama.
- Migrasi framework/teknologi atau penambahan dependency/layanan eksternal yang berdampak besar.
- Perubahan proses deployment, URL production, atau tindakan yang dapat memengaruhi pengguna/data production.
- Penghapusan data, perubahan massal, atau tindakan yang sulit dibatalkan.

Ketika meminta persetujuan, berikan rekomendasi yang konkret: masalah saat ini, opsi yang disarankan, manfaat, risiko, ruang lingkup, dan apa yang tidak akan diubah. Jangan hanya bertanya secara umum.

Jika pengguna sudah menyetujui arah atau ruang lingkup perubahan, agent boleh mengambil keputusan implementasi detail di dalam ruang lingkup tersebut tanpa meminta persetujuan berulang-ulang.

## 4. UI/UX: skill dan MCP wajib dimanfaatkan bila relevan

Untuk pekerjaan UI/UX, evaluasi desain, redesign, pembuatan komponen visual, dashboard, atau responsive improvement:

### UI UX Pro Max
- Temukan dan muat skill `ui-ux-pro-max` sebelum merancang atau mengimplementasikan perubahan UI/UX yang substansial.
- Gunakan sub-skill yang relevan, misalnya `design`, `design-system`, `ui-styling`, `brand`, `banner-design`, atau `slides`.
- Manfaatkan rekomendasi, data, pattern, dan guideline skill dalam keputusan desain; jangan sekadar menyebut nama skill.
- Jangan memaksakan seluruh sub-skill pada tugas yang tidak membutuhkannya.

### FigCraft MCP
- Gunakan FigCraft MCP untuk eksplorasi visual, prototype, alternatif layout, komponen, atau pemeriksaan desain jika hal tersebut memberi nilai tambah dan MCP tersedia.
- Periksa tool yang benar-benar tersedia. Jangan mengarang nama tool atau mengklaim penggunaan yang tidak terjadi.
- Prototype FigCraft bukan pengganti implementasi aplikasi; terjemahkan desain ke stack proyek dan validasi hasil aktual.

### Jika skill/MCP tidak tersedia
Jangan mengklaim sudah menggunakannya. Lanjutkan dengan sumber yang tersedia bila memungkinkan dan beri tahu pengguna jika keterbatasan tersebut berpengaruh pada hasil. Jangan mengubah instalasi global atau konfigurasi MCP tanpa kebutuhan dan izin.

Untuk aturan desain terperinci, baca `UI_AND_DESIGN.md`. Jika aturan visual lama di file tersebut bertentangan dengan kebebasan desain dan arahan terbaru pada AGENTS.md, jangan perlakukan aturan visual lama sebagai larangan mutlak; evaluasi dan usulkan pembaruannya.

## 5. Dokumentasi adalah sumber pengetahuan hidup

File `.md` bukan aturan yang tidak boleh berubah. Agent boleh dan diharapkan menjaga dokumentasi tetap sesuai dengan kebutuhan dan implementasi terbaru.

Ketika pengguna mengubah atau mengonfirmasi:
- Preferensi atau arah desain.
- Kebutuhan fitur atau alur kerja.
- Aturan bisnis, role, atau perilaku sistem.
- Struktur teknis atau arsitektur.
- Standar komponen, pola UX, atau keputusan implementasi.

...agent harus mengidentifikasi file dokumentasi yang terdampak dan memperbaruinya sebagai bagian dari pekerjaan, selama perubahan tersebut berada dalam ruang lingkup yang disetujui.

Aturan pembaruan:
1. Pertahankan catatan dan data proyek yang masih berguna; jangan menghapus informasi historis secara sembarangan.
2. Bedakan fakta implementasi, keputusan yang sudah disetujui, rekomendasi, dan ide yang belum disetujui.
3. Jangan mencatat fitur sebagai sudah selesai jika belum diimplementasikan dan diverifikasi.
4. Jika aturan lama sudah tidak berlaku, revisi atau tandai sebagai deprecated; jangan biarkan aturan usang terus membatasi agent.
5. Hindari duplikasi, kontradiksi, dan penambahan aturan yang tidak diperlukan.
6. Jika perubahan menyentuh beberapa dokumen, perbarui dokumen yang relevan dan pastikan AGENTS.md tetap menjadi gateway yang benar.
7. Jika perubahan dokumentasi mengubah perilaku agent di masa depan, rangkum apa yang diubah kepada pengguna.
8. Jika preferensi/requirement masih ambigu atau berdampak besar, tanyakan sebelum menjadikannya aturan permanen.

**Catatan update data/proyek tetap dipertahankan.** Catatan teknis yang rinci di bagian bawah dokumen ini merupakan memori kerja dan snapshot kondisi yang pernah tercatat. Gunakan sebagai petunjuk, bukan jaminan bahwa kondisi saat ini belum berubah. Verifikasi ke kode/config terbaru sebelum mengambil tindakan yang berisiko.

## 6. Struktur dan teknologi proyek yang tercatat

- Frontend statis: `github-files/` (repo Git terpisah, branch `main`, remote `https://github.com/wiaaugusta/Dashboard_IT_RBG.git`).
- Backend Google Apps Script: `APPSCRIPT/` (gitignored, deploy via clasp).
- Frontend saat catatan ini dibuat memakai HTML/CSS/ES modules vanilla + PWA offline. Runtime tidak menggunakan framework/build system.
- Kondisi teknologi tersebut adalah kondisi tercatat, bukan larangan migrasi selamanya. Jangan melakukan migrasi atau menambah dependency besar tanpa analisis dan persetujuan, tetapi agent boleh mengusulkan perubahan teknologi jika manfaatnya jelas.
- Dokumen khusus yang tercatat: `github-files/docs/PROJECT_CONSTITUTION.md`, `UI_AND_DESIGN.md`, `ARCHITECTURE.md`, `DATA_AND_API.md`. Periksa keberadaan dan versi aktualnya; jangan menganggap semua isinya otomatis lebih baru daripada AGENTS.md.

## 7. Aturan teknis umum dan batasan yang harus diverifikasi

- Frontend boleh memakai aset online/CDN, web font, icon library, atau dependency baru di seluruh modul jika manfaat UX/desain/teknisnya jelas. Evaluasi lisensi, keamanan, performa, ketersediaan jaringan, maintenance, ukuran bundle, dan fallback sebelum memilih; pertahankan offline behavior bila masih bermanfaat, bukan sebagai larangan mutlak.
- Icon saat ini tercatat terpusat di `github-files/js/icons.js` dengan SVG Lucide lokal. Ini adalah implementasi yang ada, bukan larangan permanen terhadap icon library, inline SVG, emoji, atau visual asset lain. Jika ingin mengubah sistem icon, evaluasi konsistensi, accessibility, offline support, lisensi, ukuran bundle, dan dampak migrasi; perubahan sistem secara luas perlu persetujuan.
- Pemetaan ikon yang tercatat: `aho` = package, `nms` = network, Agent Kaspersky = `shield`, Server Kaspersky = `server`; fallback ke `dashboard`. Verifikasi pemakaian aktual sebelum mengubah mapping.
- Jika mengubah aset atau shell frontend, periksa kebutuhan bump `CACHE_NAME` di `github-files/service-worker.js` dan strategi cache yang berlaku.
- Untuk tabel/data baru, pelajari pola cache client per sesi seperti `github-files/js/manage-pc-cache.js`. Gunakan kembali jika cocok dengan karakter data dan lifecycle sesi. Jangan menerapkan pola cache secara mekanis jika kebutuhan data, invalidasi, keamanan, atau arsitektur berbeda; jelaskan alternatifnya.
- Rahasia/kredensial tidak boleh masuk repo atau frontend publik. Periksa `.gitignore` dan mekanisme penyimpanan rahasia sebelum menyentuh konfigurasi sensitif.

## Deploy Backend (SANGAT SENSITIF — VERIFIKASI SEBELUM TINDAKAN)
- URL stabil yang dipakai frontend (`github-files/js/api.js`):
  `https://script.google.com/macros/s/AKfycbyld_jhumhTe3FY2Yta9csQDIsAYe5l_el0BO917FF7USX1Ssj_QQHFSG1gGejHuoRt/exec`
- Dari folder `APPSCRIPT/`: `clasp push`, lalu `clasp version "..."`, lalu:
  `clasp update-deployment AKfycbyld_jhumhTe3FY2Yta9csQDIsAYe5l_el0BO917FF7USX1Ssj_QQHFSG1gGejHuoRt -V <versi> -d "..."`
- Catatan historis: jangan membuat deployment baru atau memakai `clasp deploy` jika tujuan masih mempertahankan URL stabil. Verifikasi deployment dan kebutuhan terbaru sebelum tindakan.
- Deployment production adalah tindakan berdampak besar: jangan push/deploy backend atau mengubah URL production tanpa permintaan/konfirmasi eksplisit. Perintah di bawah adalah referensi operasional, bukan izin otomatis untuk deploy.
- Snapshot historis saat dokumen ini terakhir dicatat: backend versi 64 (SLA AHO Store: agregasi multi-bulan `groupBy`, kolom Over 30M, tanggal detail; sebelumnya v63 agregasi bulanan). Versi production saat ini wajib diverifikasi sebelum deploy.
- Test tabel ITAM (DOM): `node .harness/build-managepc-test.mjs; Copy-Item .harness\test-itam-table.html github-files\__test-itam.html; node .harness/run-itam-test.mjs` (hapus `__test-itam.html` setelahnya).


## Alur Kerja Agent

1. Baca AGENTS.md terlebih dahulu.
2. Identifikasi tujuan permintaan, ruang lingkup, dan risiko.
3. Baca dokumentasi khusus yang relevan; cari konflik, aturan usang, atau informasi yang belum terverifikasi.
4. Periksa kode/config aktual sebelum mengandalkan catatan historis.
5. Untuk pekerjaan UI/UX substansial, gunakan UI UX Pro Max dan FigCraft MCP sesuai bagian 4.
6. Sampaikan rekomendasi dan minta persetujuan jika perubahan termasuk kategori besar pada bagian 3.
7. Implementasikan perubahan dengan menjaga fungsi, data, keamanan, dan kompatibilitas yang relevan.
8. Jalankan pemeriksaan/test yang tersedia dan sesuai dampak perubahan. Jangan mengklaim test atau visual review yang tidak dilakukan.
9. Perbarui dokumentasi/catatan data yang terdampak berdasarkan fakta dan keputusan yang sudah disetujui.
10. Laporkan ringkas: perubahan, alasan, file terdampak, hasil verifikasi, risiko/pekerjaan tersisa, dan dokumentasi yang diperbarui.

Jangan berhenti pada rencana jika pengguna meminta implementasi dan ruang lingkupnya sudah jelas. Sebaliknya, jangan mengeksekusi perubahan besar yang belum disetujui hanya demi menyelesaikan tugas lebih cepat.

## Perintah & Lingkungan
- Shell: Windows PowerShell 5.1. Jangan pakai `&&` atau `head`; gunakan `;`, `Get-ChildItem`, `Select-Object`. Gunakan parameter `workdir`, bukan `cd`.
- Root repo tidak punya remote; push hanya dari `github-files/`.
- Test Manage PC (DOM/headless): `node .harness/build-managepc-test.mjs; node .harness/run-managepc-test.mjs`
- Test logika backend: `node .harness/test-managepc-backend.mjs`
- `.harness/` berisi server/CDP/screenshot sementara dan tidak di-commit.

## Catatan Manage PC (Snapshot Teknis — Verifikasi Sebelum Mengubah)
- Backend membaca maksimal 200 baris data Manage PC (`MANAGE_PC_LAST_ROW`), cache version 7.
- Info Kaspersky: Versi/Agent dari tab SOURCE kolom S/R (fallback MASTER REPORT OFFICE Z/AA), server default `kscoffice.sat.co.id`. Nama tab SOURCE diatur Script Property `MANAGE_PC_SOURCE_SHEET`.
- Kartu Kaspersky memakai 4 stat (termasuk persen gabungan KAV+Versi) dan blok info Versi/Agent/Server; footer lama sudah dihapus.
- Submenu Kaspersky (Office) memakai tabel utama `B203:K400` (No + 10 kolom B..K; status kolom K: normal hijau, NIK dobel kuning, user dobel/belum update/versi NOK merah, tidak ditemukan abu) lewat action `getManagePcKasperskyTable`; detail `B403:L415` tampil di kartu terpisah "Data Kaspersky Bermasalah" di atas tabel utama dengan 11 kolom: No + B..L tanpa Sistem Operasi (Version KES & Agent version ditampilkan). Status kolom tetap satu baris. Data di-cache client (owner role|NIK) seperti tabel Manage PC/CCTV; kolom No tanpa sort. Kedua tabel tanpa scrollbar horizontal; padding rapat, marquee 1x ke kiri saat hover; Last connected (x day) merah. Tabel utama: Model/OS 100px, Last 115px, STATUS 118px dan label panjang dibungkus. Kartu masalah: judul "Data Kaspersky Bermasalah" (kapital di setiap kata, font 15px), header lebih sempit berisi ikon merah + judul + badge count abu di samping judul (tanpa kurung); seluruh header bisa diklik, chevron hanya di kanan, animasi buka/tutup halus; default collapsed (hanya header). Sudut kartu konsisten membulat (overflow hidden), jarak atas kartu disamakan dengan panel lain (margin-top 0; kartu utama di bawahnya memakai gap 20px). Kartu Kaspersky Office: header/ikon+judul lebih rapat (padding 16px 18px 12px, gap 12px/8px). STATUS satu baris, Source lebar tetap 84px dan sticky di kanan (kanan 80px saat kolom Action tampil, kanan 24px saat Action disembunyikan) agar tidak terpotong saat halaman menyempit; kolom Action 56px sticky paling kanan (kanan 24px) berisi tombol tambah/hapus `.temp` sesuai Source/status dan hanya dirender (header + sel) bila minimal satu baris memiliki Source `.temp` atau status `Tidak ada di .temp`; Sistem Operasi tidak ditampilkan, Model dipotong bila meluber; Source `.temp` memakai badge abu dengan teks merah; status `Tidak ada di .temp` juga memakai badge abu dengan teks merah sedangkan `TIDAK DITEMUKAN` tetap abu; JS fit dinamis meminimalkan pemotongan. Summary section memakai 3 kartu: Kaspersky, Versi Kaspersky, dan Summary Data Kaspersky (kartu info rekap status: Total Device = total lama tanpa tidak ditemukan + Device Versi NOK, baris dibagi 2 kolom: kiri Device Normal/NIK Dobel/User Dobel/Beda User, kanan Device Versi NOK/tidak ditemukan/Last Inv >4 day, dengan status dots ok/warn/danger/empty/late; badge STATUS VERSI NOK merah, TIDAK DITEMUKAN tetap abu; counts dihitung client-side via `kasperskyStatusCounts()` dari cached table items; update via `updateKasperskyStatusSummary()` setelah cache load, `setKasperskyStatusSummaryUnavailable()` on error; `renderSummary()` accept session param untuk baca cache). Grid 3 kolom via `.gsp-cards--kaspersky-3` dengan tinggi kartu disamakan, responsif tetap: 3 kolom `>=1024px`, 2 kolom `769–1023px`, 1 kolom `<=768px` (tidak berubah saat sidebar hover); stats sedikit turun (margin-top 6px), info versi/agent/server lebih rapat dan menempel di bawah kartu seperti ITAM (margin-top auto); Total Device summary sejajar stats kartu lain, kolom poin berjarak 20px, baris 12px dan jarak total→poin 8px. Nama komputer tabel utama Kaspersky dipotong di 150px dengan marquee hover; Version KES/Agent version merah bila di bawah referensi `SOURCE PC OFFICE` R1/S1 (fallback tab SOURCE), dibandingkan numerik per segmen. service-worker cache v81.

- Action `.temp` tabel Kaspersky Bermasalah memakai action backend `updateManagePcTemp` (`add`/`remove`, range B2:B200, auth `ADMIN`/`IT_OFFICE`, `LockService`, invalidasi cache Kaspersky). Tombol hapus muncul bila Source `.temp`; tombol tambah bila status `Tidak ada di .temp`. Keduanya memakai dialog Yes/No, state loading, centang sukses, auto-close ~1.5 detik, lalu refresh tabel Kaspersky dengan `forceRefresh`.

## Catatan SLA (Snapshot Teknis — Verifikasi Sebelum Mengubah)
- Backend `APPSCRIPT/Modules/Sla.js` adalah satu modul untuk semua menu SLA. Data Store membaca tab `MASTER SLA STORE`: `B2:T4000` (ahoStore, 19 kolom termasuk Faktor Problem), `W2:AP15000` (ahoAll), dan `AT2:BC100` (pendingAho).
- Action router: `getSlaAhoStore`, `getSlaAhoStoreSummary`, `getSlaAhoAll`, dan `getSlaPendingAho`; handler per action ada di `Modules/Sla.js`.
- Header dideteksi otomatis (baris dengan sel terisi terbanyak pada 10 baris pertama); item memakai key camelCase dari header + `__row`; cache server data mentah 10 menit chunked dengan prefix `sla-v1`.
- Config: semua modul SLA memakai `SPREADSHEET_MANAGE_PC_ID` (tanpa property ID terpisah); nama tab per tabel diatur lewat Script Property pada definisi tabel — data Store memakai `SLA_STORE_SHEET_NAME` (default `MASTER SLA STORE`). Auth per tabel lewat field `roles` (Store: `ADMIN`/`IT_STORE`).
- Parent `/aho` memakai action `getSlaAhoStoreSummary` (api `sla-v2`): satu period picker menggabungkan tahun + multi-select bulan; backend menghitung total problem, total waktu, rata-rata, rincian harian, tren bulan sebelumnya (`previous`), `availableYears`, dan `kpiPercent` per filter `year`+`months`. Tanggal problem diambil dari kolom `Tanggal Problem` (fallback `Tgl Terima`); durasi diambil dari kolom `SLA AHO` yang sudah dalam satuan menit (bukan lagi `Waktu Penyelesaian` pecahan hari). Filter Faktor Problem "Hardware": tahun 2026 bulan Jan-Jul dikecualikan seluruhnya; tahun 2026 Agu-Des dan tahun lain (mis. 2027) hanya diambil bila SLA AHO <= 2660 menit. Daftar 24 No. Problem tertentu (`SLA_AHO_EXCLUDE_NO_PROBLEM`) dikecualikan dari pembacaan dan seluruh perhitungan. Tanggal tanpa problem disembunyikan. Tanggal dengan >1 problem dapat dibuka untuk detail No urut, No. Problem, Tanggal Problem (lengkap dengan jam:menit), Kode Toko, Nama Toko, Nama Penanggung, Masalah, Faktor Problem, dan SLA AHO (menit); Tanggal Solve tidak ditampilkan. Target Hari dan Ach SLA tidak ditampilkan.
- KPI Store: `kpiPercent = (averageMinutes / 120) * 0.7 * 100` (Store 70%, basis 120 menit). Office (30%, basis 60 menit) belum tersedia; rencana gabungan Store+Office = kontribusi kedua komponen.
- Client cache SLA agregasi memakai owner `role|NIK` + filter (tahun+bulan), deduplikasi request; tidak lagi menyimpan/menghitung data mentah di frontend. Backend tetap membatasi data ke `ADMIN`/`IT_STORE`; submenu SLA Store dan Form Hardware tidak diubah.
- SLA AHO Office: backend tabel `ahoOffice` di `Modules/Sla.js`, tab Script Property `SLA_OFFICE_SHEET_NAME` (default `MASTER AHO OFFICE`), range `B3:R8000` (17 kolom: Bulan, Tahun, No Problem, Code Unit, Unit, Sub module, Information, Problem Time, User ID, User Name, Solving Time, Close Time, Sla Aho, PIC Problem, Faktor Problem, Security Level, Dept), role `ADMIN`/`IT_OFFICE`, action `getSlaAhoOffice` (data mentah) + `getSlaAhoOfficeSummary`/`getSlaAhoOfficeDetails`. Kolom `dept` dipakai untuk membedakan input tim warehouse/office. Frontend submenu `/aho/sla-aho-office` (`js/pages/aho-office-summary.js`): header ringkas tanpa tombol refresh, pemilih tahun + multi-bulan dengan klik untuk satu bulan dan klik-tahan-geser untuk rentang (tanpa tombol "Pilih semua"; hanya bulan tersedia yang aktif), 4 kartu KPI, dan tabel aktivitas. Satu bulan menampilkan per tanggal + accordion detail; lebih dari satu bulan menampilkan baris per bulan (`Jan 2026`, dst.) pada kolom "Bulan" tanpa detail yang bisa diklik. Kartu KPI dan panel analisis PIC/Unit/Faktor memakai agregat seluruh bulan terpilih; analisis memakai `months` dan cache `owner|year|analysis-v2`. Ringkasan PIC menampilkan semua PIC dari baris `Security Level` IT Helpdesk Branch atau IT Koordinator Branch tanpa batas lima, sedangkan Top Unit/Faktor tetap 5 teratas. Saat ribbon dibuka pada desktop dengan lebih dari satu bulan, kolom kiri menambah kartu Detail Eskalasi (hanya `IT Call Center`, 7 kolom tanpa Sub module, tooltip Information pada No. Problem, subjudul `X eskalasi · Y bulan`, scroll tersembunyi) dan kartu Rekap Problem Bulanan (Jan–Des, bar Total Problem + garis Eskalasi) bila masih ada ruang proporsional; footer aktivitas multi-bulan tidak menampilkan teks rentang dan dipendekkan. Ringkasan diambil sekali per sesi, pindah menu memakai cache tanpa request ulang, dan load baru hanya saat hard refresh/sesi berakhir (tombol "Muat ulang" tersisa hanya di tampilan error sebagai retry). Ikon kartu: Total Problem `file-warning` (dokumen + segitiga peringatan), Total Eskalasi `trending-up`, Target Inputan `target`, Rasio Eskalasi dinamis mengikuti Poin (1–2 `alert-circle` merah, 3 `alert` segitiga kuning via `aho-office-stat--warn`, 4–5 `check-circle` hijau). Tabel aktivitas menampilkan nomor urut, 15 baris per halaman dengan pagination (`mpc-table__footer`, PAGE_SIZE 15), dan viewport 15 baris secara default; saat analisis terbuka di desktop, tinggi viewport diatur dalam piksel agar kartu aktivitas benar-benar sejajar dengan kartu analisis (baris terakhir boleh tampil sebagian dan sisanya di-scroll); ganti bulan/tahun menutup detail. Tanggal dengan problem `IT Call Center` menampilkan ikon `trending-up` ungu `#635bdf` di samping tanggal (kelas `.aho-office-escalation-icon`) dari `totalEscalations` per tanggal pada respons ringkasan (backend menaikkan hitungan per `dateGroups`). Detail problem per tanggal tampil sebagai accordion inline di bawah baris tanggal (klik `data-aho-office-details`, pattern `.aho-sla-details-row`/`.aho-sla-details-clip` seperti AHO Store; hanya satu detail terbuka; baris detail eskalasi berlatar ungu tipis `#ede9fe` via `.aho-office-row--escalation`). Isi detail memakai tabel 8 kolom No, No. Problem, Sub module, Problem time, User Name, Dept, PIC Problem, Solving time (nilai kolom Sla Aho dalam menit dikonversi ke format `X Jam Y Menit` via `formatAhoSlaDuration`; ringkasan PIC tidak ditampilkan), menjadi 7 kolom tanpa Sub module saat analisis desktop terbuka. `information` tampil sebagai tooltip kustom abu pada sel Sub module (`data-tooltip` + `data-tooltip-variant="gray"`, `initTooltips()` dari `ui.js`; latar `#eef1f4`, teks `#1f2937`), bukan `title` native. Tanggal aktivitas dan Problem time memakai format `DD-Mmm-YYYY` title-case (mis. `05-Nov-2026`). Backend `getSlaAhoOfficeDetails` mengembalikan `problemTime`, `userName`, `slaAho` (maks 200 baris per tanggal) dan frontend merender seluruh problem dalam viewport 10 baris yang dapat discroll; tanpa pagination detail. Membuka detail memperpanjang viewport tabel utama sebesar tinggi baris detail (lewat `fitTableScroll` + `extraHeight`), sehingga footer tabel utama bergeser turun dan 10 baris detail terlihat tanpa scroll internal; detail lebih dari 10 baris digulir di dalam `.aho-office-details__table-wrap`. Header tabel detail sticky (z-index 2) hanya di dalam wrap tersebut dan tidak menutupi header tabel utama. Tanggal dengan satu problem memakai tombol `.is-plain` tanpa chevron. Tabel detail memakai lebar 98% panel rata tengah termasuk latar dan header "Detail problem" (`min-width` 680px, 100% di layar kecil) dengan font data 11px; latar sel `#eef1f4` (sama dengan panel Inventory Device) dan sel eskalasi ungu `#ede9fe` di level `td` (`!important`) agar tetap ungu saat hover dan saat baris tanggal `is-selected`. Tabel aktivitas: header kolom huruf kapital semua (`text-transform: uppercase`), font data 12px (header 11px, toggle tanggal 12px; tabel detail tidak terpengaruh), kolom PIC Problem (`activePics`) dan kolom terakhir Ach solving time dari field backend `achSolvingTime` (rata-rata `Sla Aho` numerik per tanggal dalam menit, 1 desimal, `null` bila tidak ada; ditampilkan via `formatAhoSlaDuration`, `—` bila kosong); `fitTableScroll` dibatasi `:scope > tbody > tr` agar baris tabel detail bersarang tidak ikut terhitung. Header kolom terakhir tabel aktivitas memuat tombol ribbon biru di dalam sel `th` paling kanan (`th.aho-office-activity-table__ach`): banner berujung runcing di kiri (dipertahankan berbentuk, strip belakang mengikuti runcing lewat `clip-path`), tepi kanan rata tanpa lengkungan/lipatan, tinggi sama dengan header, berisi ikon `users` putih diikuti teks "Detail". Ribbon berada di luar area scroll horizontal, selalu tampil termasuk saat tabel kosong, dan mengikuti header sticky. Ruang disediakan lewat `padding-right` tetap pada `th`, sehingga label ACH SOLVING TIME tetap utuh dan kolom tidak bergeser. Area di belakang ribbon sampai tepi kanan sel memakai warna ujung kanan ribbon (`#173EA8`) agar ribbon menyambung dengan header. Kolom aktivitas memakai `table-layout: fixed` dengan lebar 8%/22%/22%/20%/28%; nomor urut rata kiri, kolom lain bergeser sedikit ke kiri, nilai Ach solving time tetap align default (kiri). Area tabel adalah container inline-size: saat menyempit (mis. ribbon membuka kartu analisis), porsi Ach naik ke 32% lalu 38% dan label dipotong ellipsis sebelum ribbon (kembali ke `auto` di ≤560px). Saat analisis terbuka di desktop, tabel detail menyembunyikan kolom Sub module dan `min-width`-nya turun ke 560px; di ≤900px kolom tampil kembali. Saat accordion detail dibuka ribbon tetap memakai ukuran penuh (ikon + teks "Detail"), tanpa state icon-only. Di ≤560px header tabel tetap dirender (kolom ribbon 108px, label disembunyikan) supaya ribbon tetap tampil di kanan atas saat aktivitas berbentuk kartu. Scrollbar area tabel aktivitas disembunyikan (`scrollbar-width: none` + webkit 0px) tetapi `overflow: auto` tetap aktif. Tombol membuka kartu analisis bulanan terpisah di samping kartu aktivitas (grid proporsional 3fr/2fr) tanpa mengubah tabel/accordion tanggal. Panel menampilkan tabel 5 PIC teratas (WH, Office, Total Problem, SLA AHO rata-rata sebulan) dari baris `Security Level` = IT Helpdesk Branch, plus bar Top Unit (5 teratas dari Sub Module) dan Faktor Problem (5 teratas) dari seluruh baris bulan terpilih; data dari action backend `getSlaAhoOfficeAnalysis` (`sla-aho-office-analysis-v1`, cache memori per `role|NIK` + tahun/bulan). Judul Ringkasan PIC memakai chip ikon lokal `usersThree` (tiga orang) berlatar biru muda; tabel PIC ditutup baris Total yang menjumlahkan WH/Office/Total Problem dan merata-rata Solving Time dari lima PIC yang tampil; Office/Total Problem dipusatkan, latar header/footer ditukar, dan kolom WH/Office/Total Problem dilebarkan agar rapat ke Solving Time. Top Unit dan Faktor Problem tidak memakai kotak, hanya garis horizontal (atas blok, bawah header, antar-baris) tanpa garis vertikal; header tetap berlatar tipis teal/amber dengan chip ikon, label dibungkus penuh tanpa ellipsis/tooltip native, dan font tidak dikecilkan. Membuka panel analisis/accordion detail memakai transisi halus (grid/tinggi + opacity) dan menghormati `prefers-reduced-motion`. Ribbon hover/focus mengubah teks dan ikon menjadi kuning `#facc15`. Di ≤900px kartu analisis ditumpuk di bawah kartu aktivitas; ≤640px tabel PIC dirapatkan dan ribbon tetap tampil.
- Perubahan backend agregasi multi-bulan (`groupBy`) di `Modules/Sla.js` sudah di-push dan di-deploy sebagai versi 64 ke deployment stabil `AKfycbyld_jhumhTe3FY2Yta9csQDIsAYe5l_el0BO917FF7USX1Ssj_QQHFSG1gGejHuoRt`.
- Dashboard AHO Store (`js/pages/aho-summary.js`, `css/components.css`): 3 kartu KPI berurutan Total Problem (kiri, bg orange tipis `#fff7ed`, ikon `ticket`), Total Waktu Penyelesaian (tengah, bg biru tipis `#eff6ff`, ikon `timer`), Rata-rata per Problem (kanan, bg hijau lembut `#f0fdf4`, ikon `gauge`). Kartu Rata-rata menampilkan durasi + pemisah vertikal + persentase KPI (`.aho-sla-stat__divider`, `.aho-sla-stat__value-meta`, warna aksen kartu). Kartu compact (min-height 80px), padding 14px 16px. Ikon 40px (svg 22px), label 12px weight 700 (IBM Plex Sans), nilai 21px weight 700 (IBM Plex Sans, tabular nums). Sparkline bezier dengan area gradient. Tren badge: nilai (↑/↓) berwarna, "vs [Bulan]" hitam tebal. Header tabel: judul "Rincian harian · ..." dengan subjudul "Detail per tanggal problem" (bar-chart icon). Grid kartu: 3 kolom >=901px, 2 kolom 561–900px, 1 kolom <=560px.

## Memori Otomatis (opencode-mem)
- Plugin global `opencode-mem` terdaftar di `~/.config/opencode/opencode.json` (dan `tui.json`); konfigurasi di `~/.config/opencode/opencode-mem.jsonc`.
- `storagePath`: `E:/LLM/memory/opencode-mem/data`. Auto-capture: `opencodeProvider: "9router"`, `opencodeModel: "inherit"`.
- Log plugin: `~/.opencode-mem/opencode-mem.log`. Web UI default: `http://127.0.0.1:4747`.
- Auto-capture berjalan saat sesi idle; prompt trivial bisa sengaja di-skip AI (`type=skip`), jadi bukan berarti plugin mati.
- Jika plugin gagal load di Windows: pastikan cache `~/.cache/opencode/packages/opencode-mem@latest/node_modules` berisi binding native (`@tursodatabase/database-win32-x64-msvc`, `onnxruntime-node/bin/napi-v6/win32`). Perbaiki dengan hapus cache, jalankan `opencode plugin opencode-mem -g -f`, lalu restart opencode.
- Perubahan config/plugin tidak hot-reload; sesi berjalan harus di-restart.
- Submenu ITAM (Office) memakai blok O203:X400 (No + 10 kolom O..X: Nama Komputer, Alamat IP, Workgroup, OS Name, Group Administrator, Group User, Itam Version, Status Privilege, Last Inventory, Status; cache backend `managepc-itamtable-v2-office`), detail bermasalah O403:Y420. Tabel ITAM sejajar Kaspersky: `bindEndpointTable()` generik (search/sort/pagination/marquee/fit problem) dengan config per modul (ITAM_FIT_PLAN: osName → lastInventory → groupAdministrator); renderer `renderItamRows`/`renderItamDetailRows`; badge count "Data ITAM Bermasalah" teal (CSS `[data-itam-problem-card]`). Status ITAM multi-kondisi (mis. `VERSI NOK | PRIVILEGE NOK`) dipisah per `|` lalu ditumpuk vertikal rata tengah (`mpc-kav-status--stacked`, font 9px) tanpa menambah tinggi baris tabel (tetap 42px).
- Submenu KACE (Office) memakai blok AB203:AK400 dan data NOK AB403:AK450. Kolom tabel utama: Nama Komputer, Alamat IP, Workgroup, OS Name, Administrator, Group User, model komputer, total hardisk, last inv, STATUS. Kolom bermasalah: Nama Komputer, Alamat IP, Workgroup, OS Name, Administrator, Group User, model komputer, last inv, STATUS, Source. Tabel memakai 15 baris per halaman, nomor urut tidak sortable, kolom lain sortable, warna Status/Source sama seperti Kaspersky, cache backend `managepc-kacetable-v2-office` dan cache client sesi owner `role|NIK` seperti Kaspersky.
- Aturan tabel Kaspersky/ITAM/KACE: data sel harus satu baris (jangan wrap ke bawah). Teks panjang di kolom OS Name, Administrator, dan Group User boleh terpotong dengan marquee satu arah ke kiri satu kali saat hover; Last connected tidak dipotong. KACE bermasalah membatasi adaptive clipping pada OS Name → Administrator → Group User; Status dan Source memakai badge warna seperti Kaspersky.
- Semua kartu data bermasalah (Kaspersky/ITAM/KACE): viewport header + 10 baris, record berikutnya discroll di dalam kartu tanpa scrollbar terlihat; header tabel sticky; wheel ditahan di dalam kartu sampai kursor keluar (ctrl+wheel tetap zoom).

## Status Terakhir
- Ikon Lucide lokal: 84 ikon (termasuk `usersThree`), opsi `size`/`strokeWidth`/`color`/`label`, fallback `dashboard`; semua nama ikon yang dipakai tersedia dan galeri 84/84 render.
- Frontend commit terakhir: `79329fa` (tanpa tombol refresh header, cache AHO Office sekali per sesi, pemilih multi-bulan klik/geser tanpa tombol pilih semua, tabel per bulan saat >1 bulan dengan kolom Total eskalasi dan ikon panah sejajar di kanan label bulan, lebar Total problem/Total eskalasi diperbesar saat analisis terbuka agar nama kolom tidak terpotong, viewport aktivitas default 15 baris yang disesuaikan dalam piksel agar kartu aktivitas benar-benar sejajar dengan kartu analisis pada desktop sementara 15 baris tetap dimuat dan bisa di-scroll, request analisis mengirim `months` plus `month` saat satu bulan untuk kompatibilitas backend lama, analisis agregat lintas bulan, Ringkasan PIC menampilkan semua PIC IT Helpdesk Branch dan IT Koordinator Branch, cache analisis `analysis-v3`, kartu Detail Eskalasi dan Rekap Problem Bulanan pada layout dua kolom multi-bulan, kolom Sub module eskalasi dihapus, tooltip Information pada No. Problem, subjudul `X eskalasi · Y bulan`, footer aktivitas multi-bulan dipendekkan, ribbon hover kuning, chip `usersThree` + baris Total PIC, Solving Time, Office/Total Problem dipusatkan, header/footer ditukar, kolom PIC dilebarkan, Top Unit/Faktor Problem tanpa kotak tetapi header berwarna, tooltip dihapus, transisi analisis/detail), sudah di-push ke `origin/main`; service-worker v167.
- Perubahan working tree terbaru: backend `getSlaAhoOfficeDetails` menambah field `problemTime`/`userName`/`slaAho` dan menaikkan cap detail ke 200 baris — sudah di-push dan di-deploy sebagai backend versi 74 (frontend commit `38b7e20`). Sebelumnya: cache AHO Store & AHO Office di memori modul saja; tabel aktivitas 15 baris/halaman; status ITAM multi-kondisi ditumpuk vertikal.
- Perubahan UI terbaru: tabel aktivitas SLA AHO Office memakai nomor urut, pagination 15 baris/halaman, viewport 15 baris secara default yang disesuaikan dalam piksel agar kartu aktivitas benar-benar sejajar dengan kartu analisis pada desktop sementara 15 baris tetap dimuat dan bisa di-scroll (baris terakhir boleh tampil sebagian), dan tabel detail memakai viewport 10 baris. Membuka detail memperpanjang viewport tabel utama sebesar tinggi detail sehingga footer bergeser turun dan 10 baris detail terlihat tanpa scroll internal; header tabel detail sticky hanya di dalam wrap detail. Tanggal dengan eskalasi menampilkan ikon `trending-up` ungu `#635bdf`; baris detail eskalasi berlatar ungu `#ede9fe` dan tetap ungu saat hover (warna di level `td`); tabel detail lebar 98% panel rata tengah termasuk latar dan header (`min-width` 680px), font data 11px, latar `#eef1f4` seperti Inventory Device; tabel aktivitas header kapital semua, font data 12px, kolom PIC Problem dan Ach solving time (rata-rata `Sla Aho` per tanggal dari backend `achSolvingTime`); tabel detail: teks data `#1f2937` (lebih terang dari `--color-text`), padding sel `8px 10px` dengan line-height header 14px & sel 15px (baris tepat 1px lebih pendek dari header), garis baris `#dde4ec` (wrap `#d8e0e9`, bawah header `#a6aeb9`), dan hover per baris (`#e4e9f0`; baris eskalasi `#e2dcfd`) dibatasi `@media (min-width: 561px)`; header kolom "No" tabel detail rata kiri dengan angka nomor urut di selnya rata tengah (header dan angka tabel aktivitas tetap rata kanan); ribbon "Detail" berada di dalam sel header paling kanan tabel, tepi kanan rata tanpa lipatan, tinggi sama dengan header, strip belakang ribbon memakai warna `#173EA8`, dan tetap penuh saat detail dibuka; kartu analisis berdiri terpisah, scrollbar tabel aktivitas tersembunyi; service-worker v167.
- Backend production: versi 82 (SLA AHO Office: action `getSlaAhoOfficeEscalations` mengembalikan detail seluruh baris `IT Call Center` untuk `year` + `months`, field sama seperti detail aktivitas tanpa kolom Bulan, diurutkan berdasarkan Problem Time, cap 1000 baris; action `getSlaAhoOfficeAnalysis` mengembalikan semua PIC dari baris `Security Level` IT Helpdesk Branch atau IT Koordinator Branch tanpa batas lima, diurutkan berdasarkan total lalu nama, Top Unit/Faktor Problem tetap 5 teratas; field WH/Office/SLA + `achSolvingTime`, menerima `months` array dan fallback `month`, mengagregasi semua bulan terpilih sebelum Top 5; ringkasan per bulan menambah `activePics` dan `achSolvingTime`; field `achSolvingTime` per baris tanggal pada ringkasan = rata-rata `Sla Aho` menit per tanggal; hitungan `totalEscalations` per baris tanggal pada ringkasan - `dateGroups` dinaikkan saat `Security Level` = `IT Call Center`; detail accordion: field `problemTime`/`userName`/`slaAho`/`securityLevel`, cap 200 baris; SLA AHO Store `B2:T4000` + kolom Faktor Problem; filter Hardware 2026 Jan-Jul dikecualikan, Agu-Des & tahun lain hanya SLA AHO <= 2660; 24 No. Problem dikecualikan; AHO All `W2:AP15000`; total dari kolom SLA AHO menit + tanggal problem; tabel `ahoOffice` `B3:R8000` + kolom Dept + action `getSlaAhoOffice` untuk ADMIN/IT_OFFICE).
- Perubahan backend AHO Office (`getSlaAhoOfficeEscalations` mengembalikan detail seluruh baris `IT Call Center` untuk `year` + `months`, field sama seperti detail aktivitas tanpa kolom Bulan, diurutkan berdasarkan Problem Time, cap 1000 baris; Ringkasan PIC menampilkan semua PIC IT Helpdesk Branch dan IT Koordinator Branch tanpa batas lima, diurutkan berdasarkan total lalu nama; Top Unit/Faktor Problem tetap 5 teratas; field WH/Office/SLA + `achSolvingTime`, menerima `months` array dan fallback `month`, mengagregasi semua bulan terpilih sebelum Top 5; ringkasan per bulan menambah `activePics` dan `achSolvingTime`) sudah lolos `node .harness/test-aho-office-backend.mjs`, di-`clasp push`, dan di-deploy sebagai versi 82 ke deployment stabil `AKfycbyld_jhumhTe3FY2Yta9csQDIsAYe5l_el0BO917FF7USX1Ssj_QQHFSG1gGejHuoRt` setelah konfirmasi eksplisit. Frontend `79329fa` sudah dikirim dengan payload `months` + `month` agar tetap bekerja juga pada backend versi 78.
- Tabel rincian AHO: kolom Total waktu menampilkan badge status di kiri durasi (durasi rata kiri). Badge kotak membulat (radius 8px) latar tipis + ikon berwarna lebih tebal, dihitung dari nilai SLA AHO per toko: hijau `check-circle` (≤30 menit), kuning `alert` segitiga (30–60 menit), merah `alert-circle` (>60 menit).
- Saat lebih dari satu bulan dipilih, backend mengelompokkan baris per bulan (`groupBy: "month"`, label `Jan 2026`), kolom pertama menjadi "Bulan" dan kolom tren menjadi "Over 30M" berisi jumlah + persentase tiket >30 menit (`over30Count`/`over30Percent`); persentase memakai badge warna bertahap (hijau <=40%, kuning >40-60%, merah >60%), angka jumlah rata kanan dengan lebar 2 digit, dan nilai 0 diganti ikon centang hijau. Selain itu rincian harian. Perhitungan tetap backend.
- Tabel detail AHO menampilkan kolom No + No. Problem + Tanggal Problem (lengkap dengan jam:menit) pada mode harian maupun bulanan, lalu Kode Toko, Nama Toko, Nama Penanggung, Masalah, Faktor Problem, dan SLA AHO (menit). Kolom Tanggal Solve diganti Faktor Problem; target Hari dan Ach SLA dihapus. Detail dibatasi 10 baris terlihat di viewport 400px dengan scrollbar tersembunyi serta header sticky.
- Cache AHO Store per `role|NIK` + filter (tahun+bulan) disimpan di memori modul saja (model sama seperti Manage PC); tidak ada `sessionStorage`, sehingga hard refresh memuat ulang modul dan data terbaru diambil dari API. Request dideduplikasi; pindah menu (SPA) tetap memakai cache instan; cache dibersihkan saat owner berganti atau logout (`clearAhoSlaSessionCache`).
- Garis pemisah nilai rata-rata KPI memakai batang hijau polos 2px (tanpa taper), warna `#10b981` opacity 0.7.
- opencode-mem 2.34.0: cache native Windows diperbaiki, model embedding `Xenova/nomic-embed-text-v1` sudah ter-warmup, auto-capture aktif memakai `9router/inherit`.
