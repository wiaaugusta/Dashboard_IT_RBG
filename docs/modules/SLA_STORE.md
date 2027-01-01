# SLA AHO STORE MODULE SPECIFICATION
# IT TEAM MANAGEMENT & OPERATIONS PLATFORM

Versi: 0.2

Status:
BACKEND + DASHBOARD PARENT AHO

Priority:
P1

Module:
SLA AHO Store (Store)

---

# 1. TUJUAN MODUL

Modul SLA AHO Store memonitor pencapaian SLA tiket AHO di lingkup Store.
Menu ini baru untuk role Store (ADMIN dan IT_STORE).

Fungsi yang direncanakan:

- overview SLA AHO Store
- total ticket, open, closed, overdue
- SLA percentage
- filter, search, detail
- dashboard summary

---

# 2. SUMBER DATA

Tab `MASTER SLA STORE` berisi tiga blok tabel:

| Tabel | Range | Kolom |
| --- | --- | --- |
| SLA AHO STORE | `B2:T4000` | 19 |
| SLA AHO ALL | `W2:AP15000` | 20 |
| PENDING AHO | `AT2:BC100` | 10 |

Header berada di dalam range dan dideteksi otomatis (baris dengan sel terisi
terbanyak pada 10 baris pertama), sehingga header di baris 1 maupun 2 sama-sama
dikenali. Baris kosong setelah header dilewati.

---

# 3. KONFIGURASI

Script Properties:

| Key | Wajib | Default |
| --- | --- | --- |
| `SPREADSHEET_MANAGE_PC_ID` | ya | — |
| `SLA_STORE_SHEET_NAME` | tidak | `MASTER SLA STORE` |

---

# 4. API

| Action | Tabel |
| --- | --- |
| `getSlaAhoStore` | SLA AHO STORE (`B2:T4000`, data mentah) |
| `getSlaAhoStoreSummary` | SLA AHO STORE (`B2:T4000`, agregasi dashboard) |
| `getSlaAhoAll` | SLA AHO ALL (`W2:AP15000`) |
| `getSlaPendingAho` | PENDING AHO (`AT2:BC100`) |

- Auth: session valid, role `ADMIN` atau `IT_STORE`.
- Request: `{ action, sessionToken, refresh? }`.
- `getSlaAhoStoreSummary` menerima `year` dan `months` (array 1-12) serta
  mengembalikan `api: "sla-v2"` berisi `summary` (total problem, total waktu,
  rata-rata, `kpiPercent`, rincian) dan `previous` (tren bulan
  sebelumnya saat satu bulan dipilih). Perhitungan dilakukan backend.
  Bila lebih dari satu bulan dipilih, backend mengelompokkan per bulan
  (`groupBy: "month"`, row berlabel `Jan 2026`); selain itu per tanggal.
  Tiap row juga membawa `over30Count`/`over30Percent` (tiket > 30 menit).
- Response action lain: `api: "sla-v1"`, `module: "sla"`, `table` berisi
  `range`, `readRange`, `headerRow`, `headers`, `headerKeys`, `items`, `total`.
- Item memakai key camelCase dari header; `__row` = nomor baris spreadsheet.
- Cache server 10 menit per tabel (chunked `CacheService`); `refresh: true`
  memaksa baca ulang.

Detail kontrak lengkap ada di `docs/DATA_AND_API.md` bagian SLA AHO STORE.

---

# 5. DASHBOARD PARENT AHO

Parent `/aho` menampilkan SLA AHO Store dari action
`getSlaAhoStoreSummary`. Dashboard menyediakan satu period picker untuk tahun
dan bulan multi-bulan dengan model klik satu bulan atau tahan-geser/shift-klik
untuk rentang (tanpa tombol "Pilih semua"), dan panel otomatis tertutup setelah
pilihan; format label mengikuti submenu Eskalasi Aho Office (`— <Tahun>`,
`<Bulan> <Tahun>`, `Semua bulan · <Tahun>`, `<N> bulan · <Tahun>`). Tipografi
(label 13px / 11px layar kecil, nilai `clamp(19px, 1.5vw, 25px)` weight 750)
dan ikon kartu Total Problem (`file-warning`, ukuran tetap 22px) mengikuti
submenu Eskalasi Aho Office, sementara warna dan format kartu lain tetap. Menu AHO menyediakan dua tab
(`STORE` dan `OFFICE`) yang dapat dilihat seluruh role; default saat menu AHO
dibuka adalah `STORE`, tab aktif disimpan di hash query `?tab=store|office`
sehingga hard refresh mempertahankan tab dan memuat ulang data. Kedua panel
dipertahankan dalam satu halaman (panel Office di-mount sekali), sehingga
berpindah tab tidak memuat ulang data maupun mereset state/accordion terbuka.
Tab `OFFICE` meniru tampilan Store secara penuh (period picker, tiga kartu KPI,
sparkline, tabel harian/bulanan, pagination, dan detail accordion) tetapi
bersumber dari `getSlaAhoOfficeSummary`/`getSlaAhoOfficeDetails`
(`MASTER AHO OFFICE`) dengan modul `js/pages/aho-office-tab.js`; KPI Office
memakai `(averageMinutes / 60) × 30%`. Detail per tanggal menampilkan delapan
kolom (No, No. Problem, Problem Time, Sub module dengan tooltip `Information`,
User Name, Dept, PIC Problem, SLA AHO); detail multi-bulan menampilkan tujuh
kolom agregat per PIC + Sub module + User Name (No Urut, Total Problem,
Sub module tunggal tanpa tooltip, User Name tunggal, Dept, PIC Problem,
Avg SLA AHO) dari field `picGroups` backend tanpa Problem Time maupun
No. Problem. Tiga kartu KPI
menampilkan tren terhadap bulan sebelumnya saat satu bulan dipilih. Kartu
keempat `KPI SLA Store & Office` (urutan judul mengikuti tab aktif) menjumlahkan
persentase Store dan Office pada periode aktif lewat `js/aho-kpi.js`, dengan
ikon `kpi-growth` satu warna mengikuti aksen kartu, baris komponen persentase, `Target 80%`, dan badge
`Poin n/5` (`<80%`:5, `80%–<100%`:4, tepat `100%`:3, `>100%–<=120%`:2, `>120%`:1; tanpa poin 0);
data lintas tab diambil dari cache summary modul yang sudah ada dan dilindungi
dari respons lama saat periode berganti. Cache
detail membedakan mode tanggal dan bulan
lewat `monthKey`. Kedua tab dapat dibaca oleh `ADMIN`, `IT_STORE`, dan
`IT_OFFICE`.
KPI mengikuti periode terpilih, sedangkan tabel
merinci tanggal dengan problem berdasarkan `Tanggal Problem` (atau kolom
Bulan/Tahun untuk pengelompokan bulanan). Saat lebih dari satu
bulan dipilih, tabel berubah menjadi rincian per bulan (kolom "Bulan", mis.
`Jan 2026`) dengan kolom "Over 30M" berisi jumlah dan persentase tiket
> 30 menit; persentase memakai badge dengan warna bertahap (hijau <=40%,
kuning >40-60%, merah >60%) dan nilai 0 diganti ikon centang hijau. Tabel
detail menampilkan kolom Tanggal Problem pada mode harian maupun bulanan.
Agregasi total
problem, total waktu, rata-rata, persentase KPI, dan tren bulan sebelumnya
dikerjakan backend per filter. Total waktu bersumber dari kolom `SLA AHO`
yang sudah dalam satuan menit (bukan lagi `Waktu Penyelesaian` pecahan hari);
total dan rata-rata dihitung dari nilai durasi valid. Filter Faktor Problem
"Hardware": tahun 2026 bulan Jan-Jul dikecualikan seluruhnya; tahun 2026
Agu-Des dan tahun lain (mis. 2027) hanya diambil bila SLA AHO <= 2660 menit.
Daftar 24 No. Problem tertentu (`SLA_AHO_EXCLUDE_NO_PROBLEM`) dikecualikan
dari pembacaan dan seluruh perhitungan.
Tanggal tanpa problem
tidak ditampilkan. Kartu rata-rata per problem
menampilkan durasi dan persentase KPI dengan pemisah vertikal; persentase
memakai rumus backend `(averageMinutes / 120) * 0.7 * 100` (Store 70%, basis
120 menit).

Jika total problem pada tanggal lebih dari satu, tanggal dapat dibuka untuk
menampilkan No urut, No. Problem, Tanggal Problem (lengkap dengan jam:menit),
kode toko, nama toko, nama penanggung, masalah, Faktor Problem, dan SLA AHO
(menit); kolom Tanggal Solve tidak lagi ditampilkan. Target Hari dan
Ach SLA tidak lagi ditampilkan. Field detail dicocokkan dari header data;
header yang tidak tersedia ditunjukkan secara eksplisit di area detail.

Frontend cache menyimpan hasil agregasi per `role|NIK` dan filter
(tahun+bulan) di memori dan `sessionStorage`; request simultan dideduplikasi
dan cache dibersihkan saat owner berganti. Prefix cache ber-versi
(`aho-sla-summary:v5:`) dan entri lama dibersihkan agar payload
`groupBy` lama tidak dipakai setelah aturan agregasi berubah. Akses tetap
dibatasi backend ke
`ADMIN` dan `IT_STORE`. Submenu AHO lain dan action
`getSlaAhoAll`/`getSlaPendingAho` tidak berubah.

---

# 6. STATUS

- [x] Backend pembacaan AHO Store, AHO All, dan Pending AHO + cache + auth
- [x] Dashboard parent AHO: filter tahun/bulan, KPI, dan rincian harian
- [x] Detail tiket inline pada tanggal dengan lebih dari satu problem
- [ ] Detail tiket/search/sort pada submenu (di luar cakupan dashboard parent)
