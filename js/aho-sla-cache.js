/**
 * Client cache for SLA AHO Store summary, scoped to the logged-in role and NIK.
 * Perhitungan dilakukan di backend; cache hanya menyimpan hasil per filter
 * (tahun + bulan) agar berpindah filter tidak memicu request berulang.
 *
 * Pola sama dengan manage-pc-cache.js: satu kali load per sesi (owner role|NIK),
 * request yang berjalan dideduplikasi. Ringkasan juga disimpan di sessionStorage
 * agar reload halaman dalam sesi yang sama tidak memanggil API lagi. Cache
 * dibersihkan otomatis saat owner (role|NIK) berganti.
 */

import { loadSlaAhoStoreSummary } from "./api.js";

const SUMMARY_CACHE = new Map();
const SUMMARY_REQUESTS = new Map();

const STORAGE_PREFIX = "aho-sla-summary:v4:";
const LEGACY_STORAGE_PREFIX = "aho-sla-summary:";
const STORAGE_OWNER_KEY = STORAGE_PREFIX + "owner";

function ownerKey(session) {
  return `${session?.role || ""}|${session?.nik || ""}`;
}

function filterKey(year, months) {
  const list = Array.from(months || [])
    .map(Number)
    .filter((month) => Number.isInteger(month) && month >= 1 && month <= 12)
    .sort((a, b) => a - b);
  return `${year}|${list.join(",")}`;
}

function cacheKey(session, year, months) {
  return `${ownerKey(session)}|${filterKey(year, months)}`;
}

function clearLegacyEntries() {
  try {
    const stale = [];
    for (let index = 0; index < sessionStorage.length; index += 1) {
      const key = sessionStorage.key(index);
      if (
        key &&
        key.startsWith(LEGACY_STORAGE_PREFIX) &&
        !key.startsWith(STORAGE_PREFIX)
      ) {
        stale.push(key);
      }
    }
    stale.forEach((key) => sessionStorage.removeItem(key));
  } catch (error) {
    console.warn("[aho-sla-cache] gagal membersihkan cache lama:", error);
  }
}

function ensureOwner(session) {
  try {
    clearLegacyEntries();
    const owner = ownerKey(session);
    const stored = sessionStorage.getItem(STORAGE_OWNER_KEY);
    if (stored === owner) return;
    const stale = [];
    for (let index = 0; index < sessionStorage.length; index += 1) {
      const key = sessionStorage.key(index);
      if (key && key.startsWith(STORAGE_PREFIX)) stale.push(key);
    }
    stale.forEach((key) => sessionStorage.removeItem(key));
    SUMMARY_CACHE.clear();
    sessionStorage.setItem(STORAGE_OWNER_KEY, owner);
  } catch (error) {
    console.warn("[aho-sla-cache] sessionStorage tidak tersedia:", error);
  }
}

function readStored(session, year, months) {
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + cacheKey(session, year, months));
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function writeStored(session, year, months, data) {
  try {
    sessionStorage.setItem(
      STORAGE_PREFIX + cacheKey(session, year, months),
      JSON.stringify(data)
    );
  } catch (error) {
    console.warn("[aho-sla-cache] gagal menyimpan cache sesi:", error);
  }
}

export function getAhoSlaStoreSummaryCache(session, year, months) {
  ensureOwner(session);
  const key = cacheKey(session, year, months);
  if (SUMMARY_CACHE.has(key)) return SUMMARY_CACHE.get(key);

  const stored = readStored(session, year, months);
  if (stored) SUMMARY_CACHE.set(key, stored);
  return stored;
}

export async function loadAhoSlaStoreSummaryCached(session, options = {}) {
  ensureOwner(session);
  const { year, months } = options;
  const key = cacheKey(session, year, months);

  if (!options.forceRefresh && SUMMARY_CACHE.has(key)) {
    return { success: true, data: SUMMARY_CACHE.get(key) };
  }

  if (!options.forceRefresh && SUMMARY_REQUESTS.has(key)) {
    return SUMMARY_REQUESTS.get(key);
  }

  if (!options.forceRefresh) {
    const stored = readStored(session, year, months);
    if (stored) {
      SUMMARY_CACHE.set(key, stored);
      return { success: true, data: stored };
    }
  }

  const monthList = Array.from(months || [])
    .map(Number)
    .filter((month) => Number.isInteger(month) && month >= 1 && month <= 12)
    .sort((a, b) => a - b);

  const request = loadSlaAhoStoreSummary({
    sessionToken: session.sessionToken,
    year,
    months: monthList,
    refresh: options.forceRefresh ? true : undefined
  })
    .then((result) => {
      if (SUMMARY_REQUESTS.get(key) === request) SUMMARY_REQUESTS.delete(key);
      if (result?.success && result.data) {
        SUMMARY_CACHE.set(key, result.data);
        writeStored(session, year, months, result.data);
      }
      return result;
    })
    .catch((error) => {
      if (SUMMARY_REQUESTS.get(key) === request) SUMMARY_REQUESTS.delete(key);
      throw error;
    });

  SUMMARY_REQUESTS.set(key, request);
  return request;
}
