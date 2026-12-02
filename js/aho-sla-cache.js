/**
 * Client cache for SLA AHO Store summary, scoped to the logged-in role and NIK.
 * Perhitungan dilakukan di backend; cache hanya menyimpan hasil per filter
 * (tahun + bulan) agar berpindah filter tidak memicu request berulang.
 */

import { loadSlaAhoStoreSummary } from "./api.js";

const SUMMARY_CACHE = new Map();
const SUMMARY_REQUESTS = new Map();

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

export function getAhoSlaStoreSummaryCache(session, year, months) {
  return SUMMARY_CACHE.get(cacheKey(session, year, months)) || null;
}

export async function loadAhoSlaStoreSummaryCached(session, options = {}) {
  const { year, months } = options;
  const key = cacheKey(session, year, months);

  if (!options.forceRefresh && SUMMARY_CACHE.has(key)) {
    return { success: true, data: SUMMARY_CACHE.get(key) };
  }

  if (!options.forceRefresh && SUMMARY_REQUESTS.has(key)) {
    return SUMMARY_REQUESTS.get(key);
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
      if (result?.success && result.data) SUMMARY_CACHE.set(key, result.data);
      return result;
    })
    .catch((error) => {
      if (SUMMARY_REQUESTS.get(key) === request) SUMMARY_REQUESTS.delete(key);
      throw error;
    });

  SUMMARY_REQUESTS.set(key, request);
  return request;
}
