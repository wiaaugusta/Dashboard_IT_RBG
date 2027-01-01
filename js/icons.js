/**
 * ICONS.JS - SATU SUMBER IKON (line-style, konsisten, tanpa emoji)
 * ---------------------------------------------------------------
 * Sesuai docs/UI_AND_DESIGN.md #23 - "satu style icon konsisten,
 * jangan campur banyak icon library, jangan pakai emoji sebagai icon
 * utama UI".
 *
 * Semua ikon berupa path SVG lokal (viewBox 24x24, stroke currentColor),
 * mengikuti gaya outline Lucide (MIT) yang digambar ulang/disimpan
 * langsung di file ini. TIDAK ada CDN, font, atau request jaringan saat
 * aplikasi berjalan - aman untuk PWA offline dan tidak menambah
 * dependency (docs/PROJECT_CONSTITUTION.md #33).
 *
 * Dipakai oleh: shell.js (sidebar + bottom nav), modules/cctv.js
 * (tombol edit), pages/login.js (badge), pages/manage-pc.js, dst.
 */

const PATHS = {
  /* ---------- Navigasi & dashboard ---------- */
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V10"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',

  /* ---------- Modul ---------- */
  cctv: '<path d="M3 8a2 2 0 0 1 2-2h3l1.5-2h5L16 6h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z"/><circle cx="12" cy="13" r="3.2"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  video: '<path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/>',
  kpi: '<line x1="4" y1="20" x2="4" y2="11"/><line x1="10" y1="20" x2="10" y2="4"/><line x1="16" y1="20" x2="16" y2="14"/>',
  /* AHO = Asset & Hardware Operation -> box/package. */
  aho: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  package: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  kaspersky: '<path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z"/>',
  /* NMS = Network Management System -> network. */
  nms: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
  network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
  itam: '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3.5 8.5L12 13l8.5-4.5"/><line x1="12" y1="13" x2="12" y2="22"/>',
  checklist: '<rect x="3" y="3" width="18" height="18" rx="3"/><polyline points="8 12 11 15 16 9"/>',
  pc: '<rect x="2" y="4" width="13" height="10" rx="2"/><line x1="5.5" y1="18.5" x2="12" y2="18.5"/><line x1="8.5" y1="14" x2="8.5" y2="18.5"/><rect x="17.5" y="4" width="4.5" height="15" rx="1.5"/><line x1="18.5" y1="16" x2="21" y2="16"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
  kace: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><line x1="6.5" y1="7.5" x2="8.5" y2="7.5"/><circle cx="17" cy="7.5" r="0.9"/><line x1="6.5" y1="16.5" x2="8.5" y2="16.5"/><circle cx="17" cy="16.5" r="0.9"/>',
  office: '<rect x="4.5" y="3.5" width="15" height="17.5" rx="1.8"/><path d="M10 21v-3.5h4V21"/><path d="M8.5 7.5h.01M12 7.5h.01M15.5 7.5h.01M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01"/>',
  store: '<path d="M4 9.5 5.4 4.2A1.5 1.5 0 0 1 6.85 3h10.3a1.5 1.5 0 0 1 1.45 1.2L20 9.5"/><path d="M4 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0"/><path d="M5.5 12.6V19a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-6.4"/><path d="M9.5 21v-4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V21"/>',

  /* ---------- Keamanan & akses ---------- */
  shield: '<path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z"/>',
  "shield-check": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',

  /* ---------- Pengguna ---------- */
  user: '<circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.6 3.1-6.2 7-6.2s7 2.6 7 6.2"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3.2 19.5c0-3.1 2.6-5.3 5.8-5.3s5.8 2.2 5.8 5.3"/><circle cx="17.5" cy="9" r="2.3"/><path d="M15.3 19.5c.2-2.1 1.7-3.8 3.7-4.3"/>',
  usersThree: '<circle cx="12" cy="7.4" r="2.6"/><path d="M7.3 18c0-2.7 2.1-4.7 4.7-4.7s4.7 2 4.7 4.7"/><circle cx="5" cy="9" r="2"/><path d="M1.8 18c0-2.2 1.4-3.8 3.2-3.8s3.2 1.6 3.2 3.8"/><circle cx="19" cy="9" r="2"/><path d="M15.6 18c0-2.2 1.4-3.8 3.2-3.8s3.2 1.6 3.2 3.8"/>',
  "user-plus": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
  "user-check": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',

  /* ---------- Database & server ---------- */
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
  "hard-drive": '<line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',

  /* ---------- Laporan, grafik, analitik ---------- */
  "bar-chart-2": '<line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/>',
  "line-chart": '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  "pie-chart": '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
  "trending-up": '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  "trending-down": '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',

  /* ---------- AHO metrik (Phosphor semantik, gaya stroke) ---------- */
  ticket: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="8" x2="7" y2="20"/><line x1="17" y1="8" x2="17" y2="20"/><line x1="5" y1="6" x2="7" y2="8"/><line x1="7" y1="6" x2="5" y2="8"/><line x1="17" y1="6" x2="19" y2="8"/><line x1="19" y1="6" x2="17" y2="8"/>',
  timer: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="4" x2="12" y2="12"/><line x1="12" y1="12" x2="15.5" y2="13.5"/><circle cx="12" cy="12" r="1"/>',
  gauge: '<path d="M4 12a8 8 0 0 1 16 0"/><line x1="12" y1="4" x2="12" y2="12"/><line x1="12" y1="12" x2="15" y2="8"/>',
  target: '<g transform="translate(12 12) scale(1.2) translate(-12 -12)"><path d="M12 2A10 10 0 0 0 2 12a10 10 0 0 0 10 10a10 10 0 0 0 10-10c0-1.16-.21-2.31-.61-3.39l-1.6 1.6c.14.59.21 1.19.21 1.79a8 8 0 0 1-8 8a8 8 0 0 1-8-8a8 8 0 0 1 8-8c.6 0 1.2.07 1.79.21L15.4 2.6C14.31 2.21 13.16 2 12 2m7 0l-4 4v1.5l-2.55 2.55C12.3 10 12.15 10 12 10a2 2 0 0 0-2 2a2 2 0 0 0 2 2a2 2 0 0 0 2-2c0-.15 0-.3-.05-.45L16.5 9H18l4-4h-3zm-7 4a6 6 0 0 0-6 6a6 6 0 0 0 6 6a6 6 0 0 0 6-6h-2a4 4 0 0 1-4 4a4 4 0 0 1-4-4a4 4 0 0 1 4-4z"/></g>',
  "monitor-down": '<rect x="3" y="8" width="18" height="11" rx="2.2"/><line x1="12" y1="19" x2="12" y2="21.4"/><line x1="8.5" y1="21.4" x2="15.5" y2="21.4"/><line x1="12" y1="2.5" x2="12" y2="11.5"/><polygon points="9.5 11 14.5 11 12 15.5" fill="currentColor" stroke="none"/>',

  /* ---------- Lokasi & peta ---------- */
  "map-pin": '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  navigation: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',

  /* ---------- Pengaturan, pencarian, notifikasi, bantuan ---------- */
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  sliders: '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
  search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  filter: '<path d="M3 5h18l-7 8.2V19l-4 2.2v-8L3 5z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  "help-circle": '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" x2="12.01" y1="17" y2="17"/>',
  "file-text": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  "file-warning": '<path d="M15 3H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h4"/><path d="M15 3v3.5a1.5 1.5 0 0 0 1.5 1.5H20"/><path d="M20 8v3"/><path d="M8 8h5"/><path d="M8 12h5"/><path d="M8 16h2"/><path d="M16 12.5 21.5 21.5H10.5L16 12.5Z"/><path d="M16 16v2.3"/><path d="M16 21h.01"/>',
  tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',

  /* ---------- Status ---------- */
  alert: '<path d="M12 3.5 2.8 19.5h18.4L12 3.5z"/><line x1="12" y1="9.5" x2="12" y2="14"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  "chevron-down": '<polyline points="6 9 12 15 18 9"/>',
  "chevron-up": '<polyline points="18 15 12 9 6 15"/>',
  info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16.5"/><line x1="12" y1="7.5" x2="12.01" y2="7.5"/>',
  check: '<polyline points="5 13 10 18 19 7"/>',
  "check-circle": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  "alert-circle": '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  "x-circle": '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',

  /* ---------- Aksi tombol ---------- */
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
  "edit-2": '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
  "trash-2": '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  "external-link": '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  "eye-off": '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><line x1="4" y1="20" x2="20" y2="4"/>',

  /* ---------- Lainnya ---------- */
  chevron: '<polyline points="6 9 12 15 18 9"/>',
  "chevron-right": '<polyline points="9 18 15 12 9 6"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><polyline points="12 7.5 12 12 15.5 13.5"/>',
  "arrow-right": '<line x1="4" y1="12" x2="20" y2="12"/><polyline points="14 6 20 12 14 18"/>',
  "arrow-up": '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="6 11 12 5 18 11"/>',
  "arrow-down": '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="6 13 12 19 18 13"/>'
};

/**
 * Ikon SVG lokal berdasarkan nama.
 *
 * @param {string} name - key pada PATHS (mis. "database", "map-pin").
 * @param {{
 *   size?: number,
 *   className?: string,
 *   strokeWidth?: number,
 *   color?: string,
 *   fill?: string,
 *   title?: string,
 *   label?: string
 * }} [options]
 *   - size: ukuran px (default 20).
 *   - strokeWidth: ketebalan garis (default 1.8, konsisten dengan ikon lama).
 *   - color: warna stroke; default "currentColor" agar ikut tema CSS.
 *   - fill: isi bobot; default "none" (gaya outline Lucide).
 *   - title/label: bila diisi, ikon diberi role="img" + <title> untuk a11y.
 * @returns {string} markup <svg> siap disisipkan lewat innerHTML.
 */
const COLORED_ICONS = {
  /* Empat batang naik berwarna + panah kuning (KPI SLA Store & Office). */
  "kpi-growth": '<rect x="2" y="13" width="3.4" height="7.5" rx="0.6" fill="#fb4b63" stroke="#111827" stroke-width="0.9"/><rect x="7.3" y="9.5" width="3.4" height="11" rx="0.6" fill="#ffc531" stroke="#111827" stroke-width="0.9"/><rect x="12.6" y="6.5" width="3.4" height="14" rx="0.6" fill="#3ddc97" stroke="#111827" stroke-width="0.9"/><rect x="17.9" y="3.5" width="3.4" height="17" rx="0.6" fill="#5cb3ff" stroke="#111827" stroke-width="0.9"/><rect x="1.2" y="20.5" width="21.6" height="2.1" rx="1" fill="#111827"/><path d="M3.6 17.4C8 18.6 14.6 15.6 19.4 8.2" fill="none" stroke="#111827" stroke-width="2.9" stroke-linecap="round"/><path d="M3.6 17.4C8 18.6 14.6 15.6 19.4 8.2" fill="none" stroke="#ffc531" stroke-width="1.7" stroke-linecap="round"/><path d="M14.2 6.4 20.2 6.8 19.8 12.6 17.6 10.3 14.2 6.4Z" fill="#ffc531" stroke="#111827" stroke-width="0.9" stroke-linejoin="round"/>'
};

export function icon(name, options = {}) {
  const size = options.size || 20;
  const className = options.className || "";
  const strokeWidth = options.strokeWidth || 1.8;
  const color = options.color || "currentColor";
  const fill = options.fill || "none";
  const label = options.label || options.title || "";
  if (Object.prototype.hasOwnProperty.call(COLORED_ICONS, name)) {
    const a11y = label
      ? `role="img" aria-label="${escapeAttr(label)}" focusable="false"`
      : 'aria-hidden="true" focusable="false"';
    const title = label ? `<title>${escapeText(label)}</title>` : "";
    return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${a11y}>${title}${COLORED_ICONS[name]}</svg>`;
  }
  const body = PATHS[name] || PATHS.dashboard;

  const a11y = label
    ? `role="img" aria-label="${escapeAttr(label)}" focusable="false"`
    : 'aria-hidden="true" focusable="false"';
  const title = label ? `<title>${escapeText(label)}</title>` : "";

  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${title}${body}</svg>`;
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
