# DATA AND API
# ARSITEKTUR DATA DAN API IT TEAM MANAGEMENT & OPERATIONS PLATFORM

Dokumen ini menjelaskan prinsip pengelolaan data, sumber data, struktur data, proses pengolahan, database, API, serta hubungan data dengan frontend.

Dokumen ini menjadi acuan ketika membuat modul baru atau menghubungkan aplikasi dengan sumber data.


---

# 1. TUJUAN

Tujuan arsitektur data adalah memastikan data:

- terstruktur
- mudah dipahami
- mudah diolah
- mudah diaudit
- mudah dikembangkan
- tidak bergantung langsung pada tampilan frontend
- dapat digunakan oleh lebih dari satu modul jika diperlukan

Frontend tidak boleh menjadi tempat utama untuk melakukan pengolahan data kompleks.

Pengolahan data utama dilakukan pada backend atau data processing layer.


---

# 2. PRINSIP UTAMA DATA

Gunakan prinsip:

SOURCE
↓
RAW
↓
PROCESSING
↓
MASTER
↓
SUMMARY
↓
API
↓
FRONTEND

Tidak semua modul wajib menggunakan seluruh layer.

Gunakan hanya layer yang memang dibutuhkan.


---

# 3. SOURCE DATA

SOURCE adalah sumber data asli sebelum diproses.

Sumber data dapat berasal dari:

- Google Spreadsheet
- sistem internal
- dashboard
- API
- Oracle
- database
- file
- hasil automation
- input user

SOURCE tidak selalu berarti database aplikasi.

SOURCE merupakan tempat data pertama kali diperoleh.


---

# 4. RAW DATA

RAW digunakan untuk menyimpan data mentah yang berasal dari SOURCE jika diperlukan.

Tujuan RAW:

- mempertahankan data asli
- mempermudah audit
- mempermudah troubleshooting
- memungkinkan proses ulang
- membandingkan hasil pengolahan

RAW sebaiknya tidak dimodifikasi secara sembarangan.


---

# 5. PROCESSING

PROCESSING adalah proses untuk mengubah data mentah menjadi data yang lebih terstruktur.

Contoh proses:

- filtering
- mapping
- cleaning
- normalisasi
- deduplikasi
- validasi
- transformasi
- perhitungan
- penggabungan data
- pemisahan data
- kalkulasi SLA
- kalkulasi KPI

Processing dapat dilakukan menggunakan:

- Google Apps Script
- Python
- SQL
- formula Google Spreadsheet
- backend service
- automation lainnya

Pemilihan teknologi berdasarkan kebutuhan.


---

# 6. MASTER DATA

MASTER adalah data yang telah siap digunakan oleh aplikasi.

MASTER dapat berasal dari:

RAW
↓
PROCESSING
↓
MASTER

atau:

SOURCE
↓
MASTER

untuk data yang sederhana.


MASTER harus memiliki struktur yang relatif stabil.

Frontend tidak sebaiknya bergantung langsung pada struktur SOURCE apabila SOURCE dapat berubah.


---

# 7. SUMMARY DATA

SUMMARY digunakan untuk kebutuhan agregasi dan dashboard.

Contoh:

- total
- jumlah selesai
- jumlah belum selesai
- overdue
- progress
- SLA
- achievement
- percentage
- trend

Contoh:

Data detail:

1000 ticket

SUMMARY:

Total = 1000
Open = 120
Closed = 850
Overdue = 30
SLA = 96.5%


Dashboard sebaiknya menggunakan SUMMARY apabila tidak membutuhkan data detail.


---

# 8. DATABASE

Database utama pada tahap awal adalah:

Google Spreadsheet.

Namun Google Spreadsheet dapat digunakan dalam beberapa bentuk:

### Spreadsheet sebagai SOURCE

Berisi data dari sistem lain.

### Spreadsheet sebagai RAW

Berisi salinan data mentah.

### Spreadsheet sebagai MASTER

Berisi data yang telah diolah.

### Spreadsheet sebagai SUMMARY

Berisi data agregasi.

### Spreadsheet sebagai APPLICATION DATABASE

Berisi data yang diubah langsung oleh aplikasi.


Satu spreadsheet dapat memiliki beberapa fungsi jika sederhana.

Untuk modul kompleks, fungsi tersebut dapat dipisahkan.


---

# 9. PEMISAHAN DATABASE

Tidak semua modul harus menggunakan satu Google Spreadsheet.

Contoh:

CCTV
→ GSheet CCTV

AHO
→ GSheet AHO

KPI
→ GSheet KPI

Project
→ GSheet Project


Modul sederhana dapat menggunakan spreadsheet yang sama apabila memang lebih efisien.

Keputusan pemisahan berdasarkan:

- kompleksitas
- volume
- keamanan
- hubungan data
- kebutuhan user
- maintenance
- performa


---

# 10. CCTV DATABASE

CCTV menggunakan spreadsheet khusus.

Struktur data CCTV dapat memiliki informasi seperti:

- store
- store_id
- nama_store
- url
- username
- password
- status
- timestamp update
- updated_by

Struktur aktual harus mengikuti spreadsheet CCTV yang digunakan.

Jangan mengubah struktur existing tanpa memeriksa dampaknya terhadap sistem yang sudah berjalan.


---

# 11. DATA MASTER DAN DATA TRANSAKSI

Jika diperlukan, bedakan:

### Master Data

Data yang relatif stabil.

Contoh:

- store
- user
- lokasi
- asset
- device
- kategori

### Transaction Data

Data yang terus berubah.

Contoh:

- ticket
- update CCTV
- checklist
- project task
- aktivitas
- history


Pemisahan dilakukan jika memang membantu struktur dan maintenance.


---

# 12. DATA ID

Data penting sebaiknya memiliki identifier yang jelas.

Contoh:

- store_id
- ticket_id
- asset_id
- project_id
- user_id
- record_id

Jangan menggunakan nama sebagai identifier utama jika terdapat kemungkinan nama berubah atau tidak unik.


---

# 13. TIMESTAMP

Data yang memiliki perubahan atau transaksi sebaiknya memiliki timestamp.

Gunakan informasi seperti:

- created_at
- updated_at

Untuk audit dapat digunakan:

- action_at


Format timestamp harus konsisten.


---

# 14. USER INFORMATION

Data aktivitas user dapat menggunakan:

- user_id
- NIK
- role
- name jika diperlukan

Jangan menyimpan password pada data transaksi atau audit.


---

# 15. DATA NORMALIZATION

Data yang digunakan lintas modul harus memiliki standar.

Contoh:

Store ID harus memiliki format yang konsisten.

Jangan sampai satu sumber menggunakan:

2AZ1

dan sumber lain:

2az1

atau:

STORE-2AZ1

tanpa proses mapping.


---

# 16. MASTER MAPPING

Jika terdapat perbedaan format antar sumber, gunakan mapping.

Contoh:

SOURCE A:
store = 2AZ1

SOURCE B:
branch = 2AZ1

MASTER:
store_id = 2AZ1


Mapping dilakukan pada processing layer.


---

# 17. DATA VALIDATION

Data yang masuk harus divalidasi jika diperlukan.

Contoh:

- field wajib
- format tanggal
- format ID
- nilai numerik
- status
- duplicate
- referensi master

Validasi dilakukan sebelum data digunakan oleh proses berikutnya.


---

# 18. DUPLICATE DATA

Data duplicate harus ditangani dengan jelas.

Jika data memang boleh duplicate, jangan menghapusnya secara otomatis.

Jika data seharusnya unik, gunakan identifier atau aturan deduplikasi.

Jangan melakukan deduplikasi tanpa mengetahui aturan bisnisnya.


---

# 19. DATA HISTORY

Untuk data penting yang sering berubah, pertimbangkan penyimpanan history.

Contoh perubahan CCTV:

User:
15033901

Timestamp:
2026-08-25 10:30

Store:
2AZ1

Field:
password

Old Value:
*****

New Value:
*****

Action:
UPDATE


Password asli tidak boleh ditampilkan atau disimpan pada history jika tidak diperlukan.


---

# 20. DATA SECURITY

Data harus dikategorikan berdasarkan sensitivitas.

Contoh data sensitif:

- password
- credential
- token
- API key
- secret

Data tersebut tidak boleh dikirim ke frontend jika frontend tidak membutuhkannya.

Prinsip:

**Frontend hanya menerima data yang diperlukan untuk menampilkan atau menjalankan fungsi.**


---

# 21. PASSWORD DAN CREDENTIAL

Password yang digunakan untuk authentication aplikasi atau credential sistem tidak boleh disimpan pada frontend.

Untuk credential backend tahap awal dapat menggunakan:

Google Apps Script Script Properties.


Untuk data seperti password CCTV yang memang harus dikelola oleh aplikasi, aksesnya harus dibatasi berdasarkan authorization.

Password tidak boleh muncul pada:

- console log
- error message
- GitHub
- source code frontend
- URL
- query parameter


---

# 22. API LAYER

Frontend berkomunikasi dengan backend melalui API.

Pola:

FRONTEND
↓
API
↓
BACKEND
↓
DATABASE


API menjadi abstraction layer antara frontend dan database.


---

# 23. API RESPONSIBILITY

API bertanggung jawab untuk:

- menerima request
- validasi request
- authentication
- authorization
- mengambil data
- mengolah data jika diperlukan
- menyimpan data
- mengembalikan response


Frontend tidak boleh menentukan aturan bisnis utama.


---

# 24. API ACTION

API dapat memiliki action berdasarkan kebutuhan.

Contoh:

LOGIN

GET_CCTV

GET_CCTV_DETAIL

UPDATE_CCTV

GET_DASHBOARD

GET_KPI

GET_AHO

GET_KASPERSKY

GET_NMS

GET_ITAM

GET_CHECKLIST


Nama action dapat berubah sesuai implementasi.

Yang penting struktur dan penamaannya konsisten.


---

# 25. API REQUEST

Request harus memiliki struktur yang jelas.

Contoh:

{
  "action": "getCCTV",
  "store_id": "2AZ1"
}


Untuk update:

{
  "action": "updateCCTV",
  "store_id": "2AZ1",
  "data": {
    "url": "https://example.com"
  }
}


Struktur aktual dapat disesuaikan dengan kebutuhan backend.


---

# 26. API RESPONSE

Response berhasil:

{
  "success": true,
  "message": "Data berhasil diambil",
  "data": {}
}


Response gagal:

{
  "success": false,
  "message": "Data gagal diambil",
  "data": null
}


Response dapat ditambahkan:

- error_code
- pagination
- metadata
- timestamp

jika dibutuhkan.


---

# 27. API ERROR

Error API harus memiliki pesan yang aman dan mudah dipahami.

Contoh:

{
  "success": false,
  "message": "Anda tidak memiliki akses",
  "data": null
}


Jangan mengirim detail internal seperti:

- password
- stack trace
- database credential
- spreadsheet ID jika tidak diperlukan
- struktur internal server


---

# 28. AUTHENTICATION API

Login menggunakan:

NIK
+
Password


Alur:

Frontend
↓
LOGIN API
↓
Backend
↓
Validasi credential
↓
Session
↓
Frontend


Password dikirim melalui koneksi HTTPS.


---

# 29. AUTHORIZATION API

Setiap API yang membutuhkan akses khusus harus memeriksa authorization.

Contoh:

UPDATE_CCTV

Backend memeriksa:

- apakah user sudah login?
- siapa user?
- role user?
- apakah user memiliki hak update?
- apakah request valid?


Jangan hanya mengandalkan frontend.


---

# 30. API MODULAR

API harus mengikuti modul.

Contoh:

CCTV API

- getCCTV
- getCCTVDetail
- updateCCTV


AHO API

- getAHO
- getAHODetail


KPI API

- getKPI
- getKPIDetail


Hal ini membuat backend lebih mudah dikembangkan.


---

# 31. SHARED API SERVICE

Frontend sebaiknya memiliki satu API client atau service yang menangani komunikasi dengan backend.

Contoh:

api.js

Tanggung jawab:

- request
- HTTP method
- headers
- session
- error handling
- parsing response


Modul tidak perlu membuat mekanisme request sendiri-sendiri jika menggunakan backend yang sama.


---

# 32. CACHE

Caching dapat digunakan jika membantu performance.

Contoh data yang cocok:

- master store
- konfigurasi
- menu
- data yang jarang berubah


Data yang sensitif atau sering berubah tidak boleh di-cache sembarangan.


---

# 33. PAGINATION

Jika data cukup besar, gunakan pagination.

Contoh:

CCTV:
1000 store

Jangan selalu mengirim 1000 record sekaligus jika user hanya membutuhkan sebagian.

Gunakan:

page
limit
offset

atau mekanisme pagination lain yang sesuai.


---

# 34. FILTERING

Filtering sebaiknya dilakukan pada backend jika dataset besar.

Contoh:

Store
Region
Status
Date
PIC


Frontend mengirim filter:

{
  "action": "getData",
  "filter": {
    "store": "2AZ1",
    "status": "OPEN"
  }
}


Backend melakukan filtering sebelum mengembalikan data.


---

# 35. SORTING

Sorting dapat dilakukan pada backend jika data besar.

Contoh:

sort_by = updated_at

sort_order = desc


Jangan memindahkan seluruh dataset ke frontend hanya untuk melakukan sorting jika sebenarnya dapat dilakukan pada backend.


---

# 36. DATA AGGREGATION

Perhitungan dashboard sebaiknya dilakukan di backend atau summary layer.

Contoh:

Daripada frontend menghitung:

1000 record
→ filter
→ grouping
→ count
→ percentage


Lebih baik:

Backend
→ menghasilkan summary


Frontend hanya menampilkan.


---

# 37. DASHBOARD DATA

Dashboard harus menerima data yang sudah siap ditampilkan.

Contoh:

{
  "total": 1000,
  "completed": 850,
  "pending": 120,
  "overdue": 30,
  "percentage": 96.5
}


Frontend tidak perlu mengetahui bagaimana angka tersebut dihitung.


---

# 38. DATA REFRESH

Setiap modul harus memiliki strategi refresh.

Pilihan:

- manual refresh
- refresh saat membuka halaman
- periodic refresh
- realtime jika benar-benar diperlukan

Jangan menggunakan periodic refresh jika tidak diperlukan karena dapat membebani backend.


---

# 39. GOOGLE APPS SCRIPT

Google Apps Script berfungsi sebagai backend/API layer.

Apps Script bertanggung jawab terhadap:

- menerima request
- authentication
- authorization
- business logic
- membaca spreadsheet
- menulis spreadsheet
- logging
- response API


Apps Script tidak boleh mencampurkan seluruh logic semua modul tanpa struktur.


---

# 40. STRUKTUR BACKEND

Struktur backend harus dipisahkan berdasarkan tanggung jawab.

Contoh:

backend/
└── apps-script/

    auth.gs
    api.gs
    config.gs
    utils.gs

    modules/
        cctv.gs
        aho.gs
        kpi.gs


Struktur aktual dapat disesuaikan dengan kebutuhan deployment.


---

# 41. GOOGLE SHEETS ACCESS

Akses spreadsheet harus dilakukan melalui backend.

Contoh:

Frontend
↓
CCTV API
↓
Apps Script
↓
Spreadsheet CCTV


Spreadsheet ID tidak perlu diketahui frontend jika tidak diperlukan.


---

# 42. SPREADSHEET CONFIGURATION

ID Spreadsheet dan konfigurasi backend dapat disimpan menggunakan:

Google Apps Script Script Properties


Contoh konfigurasi:

SPREADSHEET_CCTV_ID

SPREADSHEET_AHO_ID

SPREADSHEET_KPI_ID


Dengan demikian ID tidak perlu ditanam langsung di banyak file.


---

# 43. KONFIGURASI

Configuration harus dipisahkan dari business logic jika memungkinkan.

Contoh:

- Spreadsheet ID
- Sheet name
- API configuration
- environment
- feature flag

Jangan menyebarkan konfigurasi yang sama di banyak tempat.


---

# 44. FEATURE FLAG

Jika diperlukan, fitur dapat dikontrol menggunakan feature flag.

Contoh:

CCTV_ENABLED = true

KPI_ENABLED = false

AHO_ENABLED = false


Hal ini memungkinkan menu tersedia tetapi fungsi belum diaktifkan.


---

# 45. AUDIT API

API yang melakukan perubahan data harus dapat dicatat.

Contoh:

UPDATE_CCTV

→ user
→ timestamp
→ store
→ field
→ result


API GET tidak selalu membutuhkan audit detail.


---

# 46. IDEMPOTENCY

Operasi yang dapat menyebabkan duplicate update harus dipertimbangkan.

Contoh:

User menekan tombol Save dua kali.

Backend harus mencegah terjadinya data duplicate jika operasi tersebut seharusnya hanya dilakukan satu kali.


---

# 47. TRANSACTIONAL THINKING

Google Spreadsheet bukan database transactional penuh.

Karena itu, proses yang melakukan beberapa perubahan sekaligus harus dirancang hati-hati.

Contoh:

Update data
+
Update audit log

Jika salah satu gagal, backend harus memberikan status yang jelas.


---

# 48. CONTOH ALUR CCTV

User membuka CCTV:

Frontend
↓
GET_CCTV
↓
CCTV Apps Script
↓
Google Sheet
↓
MASTER CCTV
↓
API Response
↓
Frontend
↓
CCTV List


Ketika user melakukan update:

User
↓
Form Update
↓
Frontend Validation
↓
UPDATE_CCTV
↓
Authentication
↓
Authorization
↓
Backend Validation
↓
Google Sheet Update
↓
Audit Log
↓
API Response
↓
Notification


---

# 49. DATA FLOW UNTUK MODUL KOMPLEKS

Untuk modul seperti AHO, KPI, NMS, atau ITAM, data dapat berasal dari sistem lain.

Contoh:

Sistem Sumber
↓
RAW
↓
Processing
↓
MASTER
↓
SUMMARY
↓
API
↓
Dashboard


Frontend tidak perlu mengetahui kompleksitas sumber data.


---

# 50. SINGLE SOURCE OF TRUTH

Untuk setiap informasi penting harus ditentukan sumber kebenarannya.

Contoh:

Store Master
→ sumber master store

CCTV
→ sumber data CCTV

KPI
→ sumber KPI

Asset
→ sumber ITAM


Jangan memiliki dua sumber data berbeda yang sama-sama dianggap sebagai sumber utama untuk informasi yang sama tanpa alasan.


---

# 51. DATA OWNERSHIP

Setiap modul harus memiliki sumber data yang jelas.

Contoh:

CCTV
→ CCTV Module

ITAM
→ ITAM Module

KPI
→ KPI Module


Modul lain yang membutuhkan data tersebut harus menggunakan API atau shared master jika diperlukan.

Jangan melakukan copy data secara sembarangan.


---

# 52. DATA CONTRACT

Setiap API penting harus memiliki data contract.

Data contract minimal menjelaskan:

- action / endpoint
- request
- response
- field
- tipe data
- required / optional
- authorization
- error


Dokumentasi detail data contract dapat ditambahkan saat modul mulai diimplementasikan.


---

# 53. VERSIONING

Jika API sudah digunakan banyak modul, perubahan struktur response harus dilakukan dengan hati-hati.

Jika diperlukan perubahan besar, gunakan versioning.

Contoh:

API V1
API V2


Jangan mengubah response secara tiba-tiba jika masih digunakan oleh frontend existing.


---

# 54. DATA MIGRATION

Jika struktur data berubah:

1. Backup data.
2. Dokumentasikan perubahan.
3. Periksa dependency.
4. Buat migration jika diperlukan.
5. Test.
6. Baru gunakan struktur baru.

Jangan langsung mengubah data production tanpa pemeriksaan.


---

# 55. PERFORMANCE

Prioritas:

- minimalkan request
- minimalkan data yang dikirim
- gunakan summary
- gunakan pagination
- gunakan caching jika aman
- hindari membaca spreadsheet berulang kali
- hindari request API yang tidak diperlukan


---

# 56. PRINSIP AKHIR DATA DAN API

Data harus diproses sebelum disajikan jika diperlukan.

Frontend harus menerima:

**data yang siap digunakan**

bukan:

**data mentah yang masih membutuhkan banyak pengolahan.**

Prinsip:

SOURCE
→ PROCESS
→ MASTER
→ SUMMARY
→ API
→ UI


---

# 57. ATURAN UNTUK AI

Sebelum membuat integrasi data baru, AI harus menentukan:

1. Apa sumber datanya?
2. Apakah data RAW diperlukan?
3. Bagaimana processing dilakukan?
4. Apa MASTER datanya?
5. Apakah membutuhkan SUMMARY?
6. Spreadsheet mana yang digunakan?
7. Apa API yang diperlukan?
8. Siapa yang memiliki akses?
9. Apakah data sensitif?
10. Apakah membutuhkan audit?
11. Apakah membutuhkan pagination?
12. Bagaimana data digunakan frontend?

AI tidak boleh langsung membuat query atau API tanpa memahami data flow.


---

# 58. KEPUTUSAN DATA SAAT INI

Database tahap awal:

Google Spreadsheet

Backend:

Google Apps Script

Frontend:

GitHub / frontend hosting

Data communication:

API

First module:

CCTV

CCTV database:

Google Spreadsheet khusus CCTV

Credential backend:

Google Apps Script Script Properties

Data architecture:

SOURCE
→ RAW
→ PROCESSING
→ MASTER
→ SUMMARY
→ API
→ FRONTEND

sesuai kebutuhan masing-masing modul.

Manage PC reads the `MASTER REPORT OFFICE` sheet through
`getManagePcSummary` and `getManagePcList`. The list response's `items`
include the sheet row number, `divisi`, and device inventory fields mapped from columns M–V:
`macAddress`, `serialNumber`, `merk`, `modelKomputer`, `totalRam`,
`totalHardisk`, `kapasitasDriveC`, `kapasitasDriveD`, `userLogged`, and
`processors`.
`getManagePcList` accepts `sortBy` and `sortDirection` for sorting the
complete filtered result before pagination. It also accepts `view`, `search`,
and `status`, but the Manage PC overview UI no longer requests a new page for
each interaction. The frontend fetches the complete dataset once per session
through `loadManagePcList` in chunks of 50 (`MANAGE_PC_MAX_PAGE_SIZE`): the
first chunk renders immediately and the remaining chunks hydrate in the
background. Search, sorting, and 15-row pagination then run locally over the
cached dataset, and returning to the menu reuses the cache instead of
requesting again. `getManagePcSummary` uses the same cache-first approach, so
the summary cards render without a skeleton on subsequent visits. The cache
is keyed by `role|NIK`, so a different user starts with fresh data. The
Manage PC overview table displays columns A–G and H, J, L (tab Inventory).
The tab Unmanaged lists only the devices with a non-`OK` status and shows the
status columns H–L (see the inventory tabs section below).

The `IT Asset & Device Inventory Management` card also has top-level
`Inventory` (default) and `Summary` tabs. Summary lazily requests
`getManagePcAjBmData` on first selection and caches the result per `role|NIK`
with in-flight request deduplication, so returning to the menu does not reload
the ranges. Its Kaspersky and ITAM sections use the source-position-preserving
range payload; MASTER PC is displayed in a separate card below them.

The Kaspersky, ITAM, and KACE Office endpoint subtables are loaded through
`getManagePcKasperskyTable`, `getManagePcItamTable`, and
`getManagePcKaceTable`. KACE reads its main rows from `AB203:AK400` and its
problem rows from `AB403:AK450`. The main columns are Nama Komputer, Alamat
IP, Workgroup, OS Name, Administrator, Group User, model komputer, total
hardisk, last inv, and STATUS. Problem rows contain Nama Komputer, Alamat IP,
Workgroup, OS Name, Administrator, Group User, model komputer, last inv,
STATUS, and Source. The frontend displays 15 rows per page, sorts every data
column except the generated row number in both tables, and caches KACE results
per `role|NIK` session with request deduplication, matching the Kaspersky and
ITAM table behavior. Table values stay on one line; the main table keeps Last
Inv uncut, limits long model names, and pins STATUS at the right edge. Problem
rows adaptively clip OS Name, Administrator, then Group User; Source is pinned
at the right edge beside the fixed STATUS column. Both Status and Source badges use the same
colors as Kaspersky. Last Inv values containing `(x day)` are red.

The Kaspersky Office main table clips long computer names to 150px and reveals
the full value with the one-way hover marquee. The main and problem tables
compare each row's Version KES and Agent version against the reference cells
`S1` and `R1` of the `SOURCE PC OFFICE` tab (falling back to the configured
SOURCE tab). Values below the reference are shown in red using numeric segment
comparison, so `12.9` is treated as lower than `12.12`.

The KACE summary includes a Manage percentage (KACE OK / Total Device) and a
status breakdown derived from the cached KACE table: Device Normal, Device User
Dobel, Privilege NOK, Device tidak ditemukan, and Last Inv >4 day. The last
category counts values whose `Last Inv` contains a day count greater than four.

ITAM uses the same three-card summary layout: its existing ITAM and Privilege
ITAM cards each show a percentage (their respective OK count divided by Total
Device), followed by Summary Data ITAM. The summary counts Device Normal and
Device User Dobel from `status`, Privilege NOK from `statusPrivilege`, devices
not found from `status`, and Last Inventory values containing `(x day)` where
the day count is greater than four. Summary counts come from the cached ITAM
table. ITAM main and problem tables keep Last Inventory uncut, mark `(x day)`
values red, and keep Status and Source fixed at the right side of the problem
table, with Source fully visible and rightmost. Multi-condition Status values
(such as `VERSI NOK | PRIVILEGE NOK`) are split on `|`, stacked vertically and
centered with a 9px font (`mpc-kav-status--stacked`), without increasing the
42px row height. Problem headers sort except No.

**Sorting (sortable column headers).** Every column except `No` sorts when
its header is clicked, following the CCTV table's three-state cycle:

| Click | `sortBy` | `sortDirection` |
| --- | --- | --- |
| First | selected column | `asc` |
| Second | selected column | `desc` |
| Third | *(empty)* | `asc` |

The `No` column is not sortable and has no sort affordance; its numbering
follows the row order of the active sort.

**Device inventory detail (columns M–V).** `Nama Komputer` on each table row
is clickable and expands an inline detail row directly below it, rendered
from the inventory fields already present on the `getManagePcList` item — no
extra request is made. The fields are shown two per row in sheet order
(M·N, O·P, Q·R, S·T, U·V). Column V maps to `processors`. Each pair is
rendered as its own auto-layout `<table>`, so the label column auto-sizes to
the longest label in the pair (e.g. `Merk` vs `Model Komputer`) and the
colons stay on the same vertical line. Each row carries a single bottom
border across label, colon, and value. Display normalization applied by the
frontend:

| Nilai sel | Ditampilkan |
| --- | --- |
| keterangan tidak ditemukan (`NOT FOUND`, `TIDAK DITEMUKAN`, `TDK DITEMUKAN`, `BELUM DITEMUKAN`) | `unknown` |
| kosong, atau tidak mengandung huruf/angka (mis. `-`, `—`, `/`) | `-` |
| lainnya | sesuai isi sel |

This is presentation-layer normalization only; the spreadsheet and the API
payload are not modified.

**Inventory tabs (`view` parameter).** Inside the top-level Inventory tab, the
`IT Asset & Device Inventory Management` table retains its two view tabs:

| Tab | `view` | Isi |
| --- | --- | --- |
| Inventory (default) | `inventory` | Semua perangkat (total device) dengan kolom status Kaspersky, ITAM, KACE |
| Unmanaged | `unmanaged` | Perangkat yang punya minimal satu status manajemen (kolom H–L) yang selain `OK` |

`getManagePcList` accepts the optional `view` parameter (`inventory` |
`unmanaged`, default `inventory`) and filters the result set server-side
before search, sort, and pagination. `getManagePcSummary` returns the recap
in `inventory: { total, unmanaged }`, where `total` is the device count
(badge of the Inventory tab) and `unmanaged` is the number of devices shown
in the Unmanaged tab.

**Summary range data (`panel=summary`).** `getManagePcAjBmData` keeps its
legacy compact `rows` field and adds a `ranges` object for the MANAGE KAV
(`AJ2:BM13`), VERSI KAV (`AJ15:BM27`), MANAGE ITAM (`AJ30:BM41`),
PRIVILEGE ITAM (`AJ44:BM55`), and MASTER PC (`AJ72:AS83`) blocks. Each range
contains its source title and title row, original start row, range address,
column count, and rows with explicit spreadsheet row numbers; blank rows are
preserved so table headers and data never shift. The four Kaspersky/ITAM blocks
are grouped into two compact scroll-snapped sections, with both KAV tables
together before both ITAM tables. Percentage columns are formatted as
percentages, Grand Total rows use a neutral gray background, and columns AJ:AN
remain frozen while scrolling the KAV/ITAM tables horizontally. MASTER PC is
rendered separately below in a single card with compact rows and no internal
vertical scroll. Table titles sit above the table frame; the Workgroup values
are left-aligned, while the AJ:AN header cells share a deep-blue treatment.
KAV headers from AO:BM use a deep red background with white text, while the
frozen AJ:AN headers retain their original blue styling. In MASTER PC, AJ:AN
use blue headers, AO:AP use deep red for KAV, AQ:AR use black for ITAM, and AS
uses deep orange for KACE; all category headers have white text.
The VERSI KAV range contains a redundant title-only first row; the frontend
omits that row and retains the actual column header and data. KAV, ITAM, and
KACE colors in MASTER PC are assigned by spreadsheet column position. The
KACE header uses a brighter orange. While Summary data is loading, table-shaped
placeholders use the shared shimmer skeleton style for all five ranges.

**Status management columns (H–L).** Sheet columns H–L map to the device
management status and drive the `unmanaged` filter:

| Kolom | Sheet | Field item |
| --- | --- | --- |
| H | MANAGE KAV | `manageKav` |
| I | VERSI KAV | `versiKav` |
| J | MANAGE ITAM | `manageItam` |
| K | PRIVILEGE ITAM | `privilegeItam` (nilai mentah) / `privilegeItamNorm` |
| L | MANAGE KACE | `manageKace` |

A status counts as managed only when its value is exactly `OK`
(case-insensitive). `NOK`, `TIDAK DITEMUKAN`, an empty cell, or any other
label all count as not OK, so the device appears in the `unmanaged` tab.
The frontend renders each status cell as `✓` (OK), `×` (NOK) or `−` (not
found), and Privilege ITAM uses the raw cell value so `TIDAK DITEMUKAN` still
shows the `−` marker instead of `×`. Only these status markers carry a
tooltip.

**Dynamic status headers.** On the `unmanaged` tab only the H–L columns that
actually contain a non-`OK` value are shown. `getManagePcList` returns the
column list in `statusColumns` (computed over the whole filtered result, not
per page), and the frontend also derives the same list locally from the cached
dataset after applying the view/search filter, so a column whose values are
all `OK` has no header at all. The `inventory` tab always shows the fixed
status columns (KAV, ITAM, KACE) beside the base device columns.

**Row numbering.** The Inventory tab shows the sheet row number in the `No`
column. The Unmanaged tab shows a plain sequence number starting at 1,
because that tab is a filtered status list rather than the sheet order.

**Table layout.** Column widths follow the data length (`table-layout:
auto`); the status columns only hold an icon, so they stay narrow instead of
taking a fixed wide slot. The table has no hard minimum width, so it always
fits the card even when the content area shrinks (for example when the
sidebar is hovered and expands). Header labels always stay on one line; if
the table still does not fit, the lowest priority columns are hidden one by
one (`Sistem Operasi` first, then `Model` and `Workgroup`) so the remaining
headers still fit and no column is cut off. Cell text wraps instead of being
truncated, so no data is lost. On small screens (below 600px) the table keeps
a minimum width and is scrolled horizontally.

**Inventory detail panel.** The expanded device row shows device data in two
tabs using the same label:value grid concept:

- **Tab `Inventory`** (utama): kolom inventaris perangkat M–V ditambah W–Y
  (`Administrator`, `Group User`, `Last Inventory`), disusun 5 kolom per baris
  (baris 1 = M, O, Q, S, U; baris 2 = N, P, R, T, V; baris 3 = W, X, Y).
- **Tab `Kaspersky`**: data dari kolom gsheet Z–AE
  (`Agent Version`, `Version KES`, `Last Connected`, `Database Date`, `Reason`,
  `Update Status`), format label:value yang sama seperti tab `Inventory`.

- **Adaptive layout** (`layoutManagePcSpecPanel`): column widths follow the
  content, label widths are equalised per column so the colons always line
  up, and every cell carries its own separator line so the horizontal rules
  stay straight across the panel.
- **Overflowing items move down**: when the columns no longer fit the card,
  the item with the longest value moves to the next row (its original column
  becomes empty, the other columns keep their position). Only the item that
  would be cut moves - the rest of the group stays. If two items are too
  long, they are spread over the next row (column 1 and column 2), not
  stacked in the same column.
- **Re-layout on resize**: a `ResizeObserver` re-runs the layout when the
  panel width changes (for example when the sidebar is hovered and the
  content area narrows), and once more after the web fonts are ready.

The right border of the panel is never cut and the main table is not pushed
sideways.

**Loading state.** While the device list is loading, the table shows
skeleton rows (the same grey shimmer blocks used by the CCTV table) instead
of a plain text row.

**Tooltips.** The status marks use the shared custom tooltip
(`data-tooltip` attribute, `initTooltips()` in `ui.js`) instead of the
browser's default tooltip, so it renders in a light tone that blends with
the table instead of the default black box.

The active tab is stored in the page hash query (`?view=inventory|unmanaged`)
next to the existing scope parameter (`?scope=office|store`), so it is
deep-linkable and survives a refresh or the browser back button.

---

# SLA AHO STORE (MASTER SLA STORE)

Backend `APPSCRIPT/Modules/Sla.js` membaca tiga tabel dari tab
`MASTER SLA STORE`:

| Action | Key | Range | Isi |
| --- | --- | --- | --- |
| `getSlaAhoStore` | `ahoStore` | `B2:T4000` | SLA AHO Store (data mentah) |
| `getSlaAhoStoreSummary` | `ahoStore` | `B2:T4000` | Agregasi dashboard AHO Store |
| `getSlaAhoAll` | `ahoAll` | `W2:AP15000` | SLA AHO All |
| `getSlaPendingAho` | `pendingAho` | `AT2:BC100` | Pending AHO |

Semua action memerlukan sesi valid dan role `ADMIN` atau `IT_STORE`.
Request body: `{ action, sessionToken, refresh? }`. `refresh: true` melewati
cache server dan membaca ulang sheet.

### Eskalasi Aho Office (MASTER AHO OFFICE)

| Action | Key | Range | Isi |
| --- | --- | --- | --- |
| `getSlaAhoOffice` | `ahoOffice` | `B3:R8000` | Eskalasi Aho Office (data mentah) |
| `getSlaAhoOfficeSummary` | `ahoOffice` | `B3:R8000` | Rekap per periode dan tanggal |
| `getSlaAhoOfficeDetails` | `ahoOffice` | `B3:R8000` | Ringkasan PIC dan detail tanggal |
| `getSlaAhoOfficeEscalations` | `ahoOffice` | `B3:R8000` | Detail seluruh eskalasi multi-bulan |

- Sumber: tab Script Property `SLA_OFFICE_SHEET_NAME`, default
  `MASTER AHO OFFICE` pada spreadsheet `SPREADSHEET_MANAGE_PC_ID`.
- Kolom (17): Bulan, Tahun, No Problem, Code Unit, Unit, Sub module,
  Information, Problem Time, User ID, User Name, Solving Time, Close Time,
  Sla Aho, PIC Problem, Faktor Problem, Security Level, Dept.
- Role: `ADMIN`, `IT_STORE`, atau `IT_OFFICE` (diperluas untuk menu AHO agar
  semua role dapat membaca data Office pada tab Office; sebelumnya hanya
  `ADMIN`/`IT_OFFICE`). Demikian pula tabel `ahoStore` kini dapat dibaca ketiga
  role tersebut.
- Dashboard memakai `getSlaAhoOfficeSummary` untuk mengambil periode, KPI,
  dan hitungan problem/PIC per tanggal; respons ringkas tidak mengirim seluruh
  baris ke browser. Field periode, tanggal, PIC, Dept, dan Security Level
  dipetakan dari `headers`/`headerKeys`, dengan fallback ke posisi kolom
  sesuai urutan range bila metadata header tidak mengenali namanya.
- `getSlaAhoOfficeDetails` menerima `year`, `month`, `dateKey`, `page`, dan
  `limit`; backend membatasi `limit` maksimum ke 200. Respons membawa ringkasan
  PIC untuk seluruh tanggal terpilih dan baris detail tanggal tersebut
  (`noProblem`, `information`, `dept`, `unit`, `subModule`, `problemTime`,
  `userName`, `slaAho`, `picProblem`, `faktorProblem`, `securityLevel`). Detail
  baru diminta setelah tanggal dibuka. Selain mode tanggal (`dateKey`), action
  ini juga mendukung **mode bulan** lewat `monthKey` (`YYYY-MM`, harus cocok
  dengan `year`+`month`) yang mengembalikan seluruh baris bulan tersebut terurut
  tanggal/problem time; respons menambah `mode` (`"date"`/`"month"`),
  `monthKey`, dan `truncated` (bila `total` melebihi jumlah baris yang dikirim).
  Mode bulan juga mengembalikan `picGroups`: agregasi seluruh baris bulan per
  PIC + Sub module + User Name (tanpa batas `limit`) berisi `picProblem`,
  `subModule` (tunggal), `userName` (tunggal), `totalProblems`, `depts` (daftar
  unik), `validDurationCount`, dan `averageMinutes` (rata-rata `Sla Aho` menit
  valid), diurutkan berdasarkan `totalProblems`, nama PIC, Sub module, lalu
  User Name. Field `picGroups` kosong
  pada mode tanggal. Cache detail frontend membedakan mode tanggal dan bulan
  lewat `monthKey`.
- Ringkasan per bulan (`summaries`) dan per tanggal (`rows`) juga membawa field
  agregasi bergaya Store: `totalMinutes`, `validDurationCount`,
  `averageMinutes`, `over30Count`, `over30Percent`, dan `maxMinutes`, selain
  field existing (`achSolvingTime`, `totalProblems`, `totalEscalations`,
  `activePics`). Field baru bersifat aditif agar submenu Eskalasi Aho Office
  tetap kompatibel.
- Setiap baris tanggal pada respons ringkasan membawa `totalEscalations`
  (jumlah problem `IT Call Center` pada tanggal itu) selain `totalProblems`,
  `activePics`, dan `achSolvingTime` (rata-rata `Sla Aho` dalam menit dari
  problem bertanggal valid, satu desimal; `null` bila tidak ada nilai numerik);
  kolom tanggal memakai `totalEscalations` untuk ikon eskalasi dan kolom
  Ach solving time memakai `achSolvingTime`.
- Pilihan periode berasal dari data backend. Halaman dibuka pada bulan
  kalender saat ini; bila belum ada data pada bulan itu, dashboard
  menampilkan kondisi kosong sementara pemilih periode tetap dapat digunakan.
  Label bulan menggunakan singkatan Indonesia dan tanggal ditampilkan sebagai
  `DD-Mmm-YYYY` title-case (mis. `05-Nov-2026`).
- `Total Problem` dihitung dari jumlah baris pada periode terpilih.
  `Total Eskalasi` menghitung baris dengan `Security Level` bernilai
  `IT Call Center` (perbandingan tanpa membedakan kapitalisasi/spasi).
  Hitungan yang sama diagregasi per tanggal: tanggal dengan `totalEscalations`
  lebih dari 0 menampilkan ikon `trending-up` ungu (`#635bdf`) di samping
  tanggal, mengikuti ikon kartu Total Eskalasi.
- `Target Inputan` adalah `Total Eskalasi × 500`. `Rasio Eskalasi` adalah
  `Total Eskalasi ÷ Total Problem`; kartu menampilkan target informasi 0,20%
  (font 9px) dan poin berdasarkan rasio (badge 11px): 5 untuk <0,2%; 4 untuk
  >=0,2% dan <1,2%; 3 tepat 1,2%; 2 untuk >1,2% hingga 1,7%; 1 untuk >1,7%.
  Kartu Target Inputan menampilkan `Total Problem / targetInput`, progress bar
  biru persentase capaian (di-clamp 0–100%), badge kekurangan (`-X` merah atau
  `+X` hijau), dan keterangan `Kekurangan input: X data` tanpa panel peringatan
  bawah; bila target 0, capaian dianggap 100% bila ada problem dan 0% bila kosong.
  Kartu memakai ikon lokal bergaya Lucide: `file-warning` (dokumen + segitiga
  peringatan) untuk Total Problem, `trending-up` untuk Total Eskalasi, `target`
  (dari `mdi:target-arrow`: titik tengah, lingkaran kecil, lingkaran luar tebal
  berwarna kuning/oranye, dan panah melewati semua lingkaran berujung ekor/bulu
  panah, bukan segitiga) untuk Target Inputan, serta
  `monitor-down` (monitor dengan panah
  bawah) pada header "RINGKASAN OPERASIONAL". Kartu Total Problem dan Total Eskalasi menampilkan
  indikator tren persentase dibanding bulan sebelumnya saat satu bulan dipilih
  (panah atas merah / panah bawah hijau / `Sama dgn`, dengan teks `vs <Bulan>`
  hitam), atau `Periode <Awal>–<Akhir> <Tahun>` saat beberapa bulan dipilih;
  tipografi indikator mengikuti menu AHO (metric 11px, weight 600). Judul keempat
  kartu memakai font 13px (11px di layar kecil), badge poin 10px, dan teks
  `Target 0,20%` lebih samar. Ikon Rasio Eskalasi dan warna kartu mengikuti poin: 1–2
  `alert-circle` merah, 3 `alert` segitiga kuning (`.aho-office-stat--warn`),
  4–5 `check-circle` hijau, sedangkan kondisi tanpa poin memakai `gauge` netral.
- `getSlaAhoOfficeAnalysis` menerima `year` dan `months` (array) serta mengembalikan
  `sla-aho-office-analysis-v1`. Frontend selalu mengirim `months`; bila tepat satu
  bulan dipilih, frontend juga mengirim `month` berisi bulan tersebut agar
  kompatibel dengan backend lama yang belum menerima `months`. Backend terbaru
  memakai `months` bila tersedia dan memakai `month` sebagai fallback:
  `months`, `pics` (semua PIC dari baris `Security Level` IT Helpdesk Branch atau
  IT Koordinator Branch, diurutkan berdasarkan `total` menurun lalu nama, dengan
  `warehouse`, `office`, `total`, dan `achSolvingTime`), `topSubModules` dan
  `faktorProblems` (masing-masing 5 teratas dari seluruh baris). Baris dengan
  security level lain tidak masuk daftar PIC. Role `ADMIN`/`IT_OFFICE`. Frontend
  menyimpan respons di cache memori per `role|NIK` + tahun + daftar bulan dengan
  prefix `analysis-v3`.
- `getSlaAhoOfficeEscalations` menerima `year` + `months` dan mengembalikan
  `sla-aho-office-escalations-v1`: `months`, `items`, `total`, dan `truncated`.
  Hanya baris `Security Level` = `IT Call Center` yang diambil dari semua bulan
  terpilih, diurutkan berdasarkan `Problem Time`. Field per item sama dengan
  detail aktivitas (`noProblem`, `subModule`, `problemTime`, `userName`, `dept`,
  `picProblem`, `slaAho`); tidak ada kolom Bulan terpisah. Backend membatasi
  pengiriman ke 1000 baris pertama. Frontend menyimpan cache memori per
  `role|NIK` + tahun + daftar bulan dengan prefix `escalations-v1`. Kartu ini
  hanya diminta saat analisis terbuka dalam layout dua kolom dan lebih dari satu
  bulan dipilih. Frontend menampilkan tujuh kolom (No, No. Problem, Problem time,
  User Name, Dept, PIC Problem, Solving time); kolom Sub module tidak ditampilkan,
  tetapi `information` tetap dibawa sebagai tooltip abu pada sel No. Problem.
  Subjudul kartu memakai format `${total} eskalasi · ${jumlahBulan} bulan`.
- Ringkasan per bulan juga membawa `activePics` (jumlah PIC unik) dan
  `achSolvingTime` (rata-rata menit `Sla Aho`) untuk dipakai saat tabel beralih
  ke mode per bulan. Baris bulanan memakai `totalEscalations` dari ringkasan
  bulan yang bersangkutan untuk kolom Total eskalasi, ditempatkan setelah Total
  problem; ikon `trending-up` tetap ditampilkan sejajar di kanan label bulan.
- Tabel aktivitas menampilkan nomor urut dan merangkum problem, PIC Problem,
  serta Ach solving time (rata-rata `Sla Aho` per tanggal) per tanggal
  `Problem Time`; header kolom memakai huruf kapital semua dan ukuran teks tabel
  satu piksel lebih besar dari tabel lain; 15 baris per halaman dengan
  pagination dan informasi rentang baris. Viewport aktivitas menampilkan 15 baris
  secara default. Saat kartu analisis terbuka di desktop, tinggi viewport diatur
  agar kartu aktivitas sejajar dengan kartu analisis; jumlah baris yang terlihat
  bisa kurang dari 15 dan baris terakhir boleh tampil sebagian, tetapi ke-15 baris
  tetap dimuat dan dapat di-scroll. Bila data tidak cukup, kartu boleh lebih pendek. Baris
  tanggal dapat diklik untuk membuka accordion inline (hanya satu yang
  terbuka). Isi accordion hanya tabel detail 8 kolom (No, No. Problem, Sub
  module, Problem time, User Name, Dept, PIC Problem, Solving time); ringkasan
  PIC tidak ditampilkan. Baris detail dengan `Security Level` `IT Call Center`
  diberi latar ungu tipis (`#ede9fe`) sebagai penanda data eskalasi. Nilai
  `Sla Aho` dalam menit ditampilkan sebagai
  `X Jam Y Menit`. Tanggal aktivitas dan Problem time memakai format
  `DD-Mmm-YYYY` title-case (mis. `05-Nov-2026`). Teks `Information` tampil
  sebagai tooltip kustom abu pada sel Sub module (`data-tooltip` dengan
  `data-tooltip-variant="gray"` melalui `initTooltips()` di `ui.js`; latar
  `#eef1f4`, teks `#1f2937`), bukan `title` bawaan browser. Tabel detail menampilkan seluruh
  problem tanggal tersebut tanpa pagination; membuka detail memperpanjang
  viewport tabel utama sebesar tinggi detail sehingga footer bergeser turun dan
  10 baris detail terlihat tanpa scroll internal, sedangkan detail lebih dari 10
  baris digulir di dalam wrap detail. Header tabel detail sticky hanya di dalam
  wrap dan tidak menutupi header tabel utama. Tanggal dengan satu problem
  memakai tombol polos tanpa chevron.
- Cache ringkasan dan detail disimpan di memori modul saja (model sama seperti
  Manage PC), dibatasi owner `role|NIK`. Karena tidak memakai `sessionStorage`,
  hard refresh browser memuat ulang modul dan mengambil data terbaru dari API;
  pindah menu dalam SPA tetap memakai cache instan tanpa request ulang. Cache
  dibersihkan saat owner berubah atau sesi berakhir. Tombol refresh header
  dihapus; tombol "Muat ulang" hanya tersedia pada tampilan error sebagai retry
  saat data awal gagal dimuat. Loading pertama memakai skeleton.

`getSlaAhoStoreSummary` additionally accepts `year` and `months` (array of
1-12). Backend menghitung total problem, total waktu, rata-rata, persentase
KPI, dan rincian; frontend hanya menampilkan hasil. Bila `months` berisi
lebih dari satu bulan, backend mengelompokkan baris per bulan
(`groupBy: "month"`, label `Jan 2026`); selain itu baris per tanggal
(`groupBy: "day"`). Response (`api: "sla-v2"`, `module: "sla"`):

```json
{
  "success": true,
  "message": "SLA AHO STORE berhasil diringkas.",
  "data": {
    "api": "sla-v2",
    "module": "sla",
    "sheet": "MASTER SLA STORE",
    "year": 2026,
    "months": [12],
    "groupBy": "day",
    "availableYears": [2026, 2025],
    "summary": {
      "totalMinutes": 774,
      "totalProblems": 3,
      "averageMinutes": 258,
      "validDurationCount": 3,
      "kpiPercent": 150.5,
      "groupBy": "day",
      "maxDailyMinutes": 720,
      "rows": [
        {
          "date": { "year": 2026, "month": 12, "day": 1 },
          "key": "2026-12-01",
          "totalMinutes": 54,
          "problems": 2,
          "averageMinutes": 27,
          "over30Count": 1,
          "over30Percent": 50,
          "detailItems": [],
          "missingDetailFields": []
        }
      ]
    },
    "previous": {
      "year": 2026,
      "month": 11,
      "label": "Nov",
      "totalProblems": 6,
      "totalMinutes": 1500,
      "averageMinutes": 250
    }
  }
}
```

`previous` hanya diisi bila tepat satu bulan dipilih (untuk tren vs bulan
sebelumnya). `kpiPercent` dihitung backend dengan
`(averageMinutes / 120) * 0.7 * 100` (Store 70%, basis 120 menit). Saat
`groupBy: "month"`, setiap row juga berisi `label` (mis. `Jan 2026`), `month`,
dan `year`; `key` berbentuk `YYYY-MM`. Setiap row juga membawa
`over30Count` dan `over30Percent` (tiket dengan SLA AHO > 30 menit
dibagi tiket yang punya durasi valid). Setiap item pada `detailItems` membawa
`date` `{ year, month, day }` tanggal tiket asli. Frontend hanya menampilkan
kolom Tanggal pada detail saat mode bulanan aktif; mode harian (satu bulan)
tidak menampilkan kolom Tanggal karena sudah pasti tanggal baris tersebut.

Response `getSlaAhoStore` / `getSlaAhoAll` / `getSlaPendingAho` tetap memakai
`api: "sla-v1"` dan mengirim `table` mentah:

```json
{
  "success": true,
  "message": "SLA AHO STORE berhasil diambil.",
  "data": {
    "api": "sla-v1",
    "module": "sla",
    "sheet": "MASTER SLA STORE",
    "table": {
      "table": "ahoStore",
      "label": "SLA AHO STORE",
      "range": "B2:T4000",
      "readRange": "B1:T4000",
      "headerRow": 2,
      "totalColumns": 19,
      "headers": ["..."],
      "headerKeys": ["..."],
      "items": [{ "no": "1", "ticket": "...", "__row": 3 }],
      "total": 1
    }
  }
}
```

Header dideteksi sebagai baris dengan sel terisi terbanyak pada 10 baris
pertama yang dibaca; baris data dimulai sesudah header dan baris kosong
dilewati. `headerKeys` berupa camelCase dari label header (duplikat mendapat
akhiran `_2`, `_3`, dan label kosong memakai `colN`). `__row` adalah nomor
baris spreadsheet. Nilai item dikirim sebagai teks.

Konfigurasi Script Properties:

- Spreadsheet memakai `SPREADSHEET_MANAGE_PC_ID` (fungsi
  `getSlaSpreadsheetId()` menggunakan ID Manage PC).
- `SLA_STORE_SHEET_NAME` opsional; default `MASTER SLA STORE`.

Hasil backend di-cache 10 menit per tabel dengan `CacheService` chunked.

## Dashboard parent AHO

Parent route `/aho` memakai `getSlaAhoStoreSummary`; `ahoAll` dan `pendingAho`
belum digunakan oleh dashboard ini. Agregasi (total problem, total waktu,
rata-rata, persentase KPI, tren bulan sebelumnya, dan rincian harian)
dikerjakan backend per filter `year` + `months`, sehingga frontend tidak
membaca ulang data mentah. Bila lebih dari satu bulan dipilih, backend
mengirim agregasi per bulan dan tabel berubah menjadi kolom "Bulan" (mis.
`Jan 2026`) dengan kolom "Over 30M" berisi jumlah dan persentase tiket
> 30 menit.
Frontend menyimpan cache hasil per owner sesi `role|NIK` dan filter di memori
modul saja (model sama seperti Manage PC), menduplikasi request yang sedang
berjalan, memakai ulang hasil saat pengguna kembali ke filter yang sama, serta
membersihkan cache saat owner berganti atau logout. Tidak ada `sessionStorage`,
sehingga hard refresh browser mengambil data terbaru dari API.

Satu period picker berisi pilihan tahun dan multi-select bulan menyaring KPI
serta rincian harian. Setiap tiket dihitung pada tanggal `Tanggal Problem`
(atau kolom Bulan/Tahun untuk pengelompokan bulanan); durasi bersumber dari
kolom `SLA AHO` yang sudah dalam satuan menit (tidak memakai
`Waktu Penyelesaian` lagi). Filter Faktor Problem "Hardware": tahun 2026
bulan Jan-Jul dikecualikan seluruhnya; tahun 2026 Agu-Des dan tahun lain
(mis. 2027) hanya diambil bila SLA AHO <= 2660 menit. Daftar 24 No. Problem
tertentu (`SLA_AHO_EXCLUDE_NO_PROBLEM`) dikecualikan dari pembacaan dan
seluruh perhitungan. Total waktu adalah penjumlahan nilai SLA AHO valid;
average adalah rata-rata nilai valid pada periode/tanggal; total problem
adalah jumlah tiket pada tanggal tersebut. Tanggal tanpa problem tidak
ditampilkan. Kartu rata-rata per problem menampilkan durasi dan persentase
KPI (dipisah garis vertikal). Jika suatu tanggal memiliki lebih dari satu
problem, tanggal dapat dibuka untuk melihat No urut, No. Problem, Tanggal
Problem (lengkap dengan jam:menit), kode toko, nama toko, nama penanggung,
masalah, Faktor Problem, dan SLA AHO (menit); kolom Tanggal Solve tidak lagi
ditampilkan. Target Hari dan Ach SLA tidak lagi ditampilkan.

Otorisasi tetap dilakukan backend untuk `ADMIN`/`IT_STORE`. Submenu SLA AHO
Store dan SLA Form Hardware tidak diubah oleh dashboard parent ini.

---

# END OF DATA AND API
