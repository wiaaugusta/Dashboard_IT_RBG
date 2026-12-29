/**
 * Client cache untuk dashboard Eskalasi Aho Office (ringkasan + detail per tanggal),
 * di-scope ke role|NIK user yang login.
 *
 * Model sama dengan manage-pc-cache.js: data hanya disimpan di memori modul.
 * Hard refresh memuat ulang modul sehingga Map kosong dan data terbaru diambil
 * dari API. Pindah menu (SPA) tidak memuat ulang modul, jadi ringkasan/detail
 * tetap tampil instan. Request yang berjalan dideduplikasi. Cache dibersihkan
 * otomatis saat owner (role|NIK) berganti.
 */

import {
  loadSlaAhoOfficeAnalysis,
  loadSlaAhoOfficeDetails,
  loadSlaAhoOfficeEscalations,
  loadSlaAhoOfficeSummary
} from "./api.js";

const OFFICE_CACHE = new Map();
const OFFICE_REQUESTS = new Map();
const DETAIL_CACHE = new Map();
const DETAIL_REQUESTS = new Map();
const ANALYSIS_CACHE = new Map();
const ANALYSIS_REQUESTS = new Map();
const ESCALATION_CACHE = new Map();
const ESCALATION_REQUESTS = new Map();
let activeOwner = "";

function ownerKey(session) {
  return `${session?.role || ""}|${session?.nik || ""}`;
}

function clearMemoryCache() {
  OFFICE_CACHE.clear();
  OFFICE_REQUESTS.clear();
  DETAIL_CACHE.clear();
  DETAIL_REQUESTS.clear();
  ANALYSIS_CACHE.clear();
  ANALYSIS_REQUESTS.clear();
  ESCALATION_CACHE.clear();
  ESCALATION_REQUESTS.clear();
}

function activateOwner(session) {
  const owner = ownerKey(session);
  if (activeOwner && activeOwner !== owner) {
    clearMemoryCache();
  }
  activeOwner = owner;
  return owner;
}

function isValidSummary(data) {
  return Boolean(
    data &&
    data.api === "sla-aho-office-summary-v1" &&
    Array.isArray(data.periods) &&
    Array.isArray(data.summaries) &&
    data.summaries.every((summary) =>
      Number.isInteger(summary.year) &&
      Number.isInteger(summary.month) &&
      Array.isArray(summary.rows)
    )
  );
}

function isValidDetails(data) {
  return Boolean(
    data &&
    data.api === "sla-aho-office-details-v1" &&
    Array.isArray(data.items) &&
    data.items.length <= 500 &&
    Array.isArray(data.picSummary) &&
    Number.isInteger(data.total) &&
    Number.isInteger(data.page) &&
    Number.isInteger(data.totalPages)
  );
}

function isValidAnalysis(data) {
  return Boolean(
    data &&
    data.api === "sla-aho-office-analysis-v1" &&
    Number.isInteger(data.year) &&
    (Array.isArray(data.months) || Number.isInteger(data.month)) &&
    Array.isArray(data.pics) &&
    Array.isArray(data.topSubModules) &&
    Array.isArray(data.faktorProblems)
  );
}

function analysisSuffix(query) {
  var months = Array.isArray(query.months) ? query.months : [];
  return ["analysis-v3", Number(query.year), months.slice().sort(function (a, b) { return a - b; }).join(",")].join(":");
}

function isValidEscalations(data) {
  return Boolean(
    data &&
    data.api === "sla-aho-office-escalations-v1" &&
    Number.isInteger(data.year) &&
    Array.isArray(data.months) &&
    Array.isArray(data.items) &&
    data.items.length <= 1000 &&
    Number.isInteger(data.total)
  );
}

function escalationSuffix(query) {
  var months = Array.isArray(query.months) ? query.months : [];
  return ["escalations-v1", Number(query.year), months.slice().sort(function (a, b) { return a - b; }).join(",")].join(":");
}

function detailSuffix(query) {
  const mode = query.monthKey ? "month" : "date";
  const keyPart = query.monthKey
    ? encodeURIComponent(query.monthKey)
    : encodeURIComponent(query.dateKey);
  return [
    "detail",
    mode,
    Number(query.year),
    Number(query.month),
    keyPart,
    Number(query.limit) || 100
  ].join(":");
}

export function getAhoOfficeSummaryCache(session) {
  if (!session?.sessionToken) return null;
  const owner = activateOwner(session);
  return OFFICE_CACHE.get(owner) || null;
}

export async function loadAhoOfficeSummaryCached(session, options = {}) {
  if (!session?.sessionToken) {
    throw new Error("Sesi login tidak tersedia untuk memuat ringkasan Eskalasi Aho Office.");
  }

  const owner = activateOwner(session);
  if (!options.forceRefresh) {
    const cached = getAhoOfficeSummaryCache(session);
    if (cached) return { success: true, data: cached };
  }
  if (!options.forceRefresh && OFFICE_REQUESTS.has(owner)) return OFFICE_REQUESTS.get(owner);

  const request = loadSlaAhoOfficeSummary({
    refresh: options.forceRefresh ? true : undefined,
    sessionToken: session.sessionToken
  })
    .then((result) => {
      if (OFFICE_REQUESTS.get(owner) === request) OFFICE_REQUESTS.delete(owner);
      if (!result?.success) return result;
      if (!isValidSummary(result.data)) {
        throw new Error("Respons ringkasan Eskalasi Aho Office tidak valid.");
      }
      if (activeOwner === owner) {
        OFFICE_CACHE.set(owner, result.data);
      }
      return result;
    })
    .catch((error) => {
      if (OFFICE_REQUESTS.get(owner) === request) OFFICE_REQUESTS.delete(owner);
      throw error;
    });

  OFFICE_REQUESTS.set(owner, request);
  return request;
}

export function getAhoOfficeDetailsCache(session, query) {
  if (!session?.sessionToken) return null;
  const owner = activateOwner(session);
  const key = owner + "|" + detailSuffix(query);
  return DETAIL_CACHE.get(key) || null;
}

export async function loadAhoOfficeDetailsCached(session, query, options = {}) {
  if (!session?.sessionToken) {
    throw new Error("Sesi login tidak tersedia untuk memuat detail Eskalasi Aho Office.");
  }

  const owner = activateOwner(session);
  const suffix = detailSuffix(query);
  const key = owner + "|" + suffix;
  if (!options.forceRefresh) {
    const cached = DETAIL_CACHE.get(key);
    if (cached) return { success: true, data: cached };
  }
  if (!options.forceRefresh && DETAIL_REQUESTS.has(key)) return DETAIL_REQUESTS.get(key);

  const request = loadSlaAhoOfficeDetails({
    ...query,
    limit: Number(query.limit) || 100,
    refresh: options.forceRefresh ? true : undefined,
    sessionToken: session.sessionToken
  })
    .then((result) => {
      if (DETAIL_REQUESTS.get(key) === request) DETAIL_REQUESTS.delete(key);
      if (!result?.success) return result;
      if (!isValidDetails(result.data)) {
        throw new Error("Respons detail Eskalasi Aho Office tidak valid.");
      }
      if (activeOwner === owner) {
        DETAIL_CACHE.set(key, result.data);
      }
      return result;
    })
    .catch((error) => {
      if (DETAIL_REQUESTS.get(key) === request) DETAIL_REQUESTS.delete(key);
      throw error;
    });

  DETAIL_REQUESTS.set(key, request);
  return request;
}

export function getAhoOfficeAnalysisCache(session, query) {
  if (!session?.sessionToken) return null;
  const owner = activateOwner(session);
  return ANALYSIS_CACHE.get(owner + "|" + analysisSuffix(query)) || null;
}

export async function loadAhoOfficeAnalysisCached(session, query, options = {}) {
  if (!session?.sessionToken) {
    throw new Error("Sesi login tidak tersedia untuk memuat analisis Eskalasi Aho Office.");
  }

  const owner = activateOwner(session);
  const suffix = analysisSuffix(query);
  const key = owner + "|" + suffix;
  if (!options.forceRefresh) {
    const cached = ANALYSIS_CACHE.get(key);
    if (cached) return { success: true, data: cached };
  }
  if (!options.forceRefresh && ANALYSIS_REQUESTS.has(key)) return ANALYSIS_REQUESTS.get(key);

  const months = Array.isArray(query.months) ? query.months : [];
  const request = loadSlaAhoOfficeAnalysis({
    year: query.year,
    months,
    month: months.length === 1 ? months[0] : undefined,
    refresh: options.forceRefresh ? true : undefined,
    sessionToken: session.sessionToken
  })
    .then((result) => {
      if (ANALYSIS_REQUESTS.get(key) === request) ANALYSIS_REQUESTS.delete(key);
      if (!result?.success) return result;
      if (!isValidAnalysis(result.data)) {
        throw new Error("Respons analisis Eskalasi Aho Office tidak valid.");
      }
      if (activeOwner === owner) ANALYSIS_CACHE.set(key, result.data);
      return result;
    })
    .catch((error) => {
      if (ANALYSIS_REQUESTS.get(key) === request) ANALYSIS_REQUESTS.delete(key);
      throw error;
    });

  ANALYSIS_REQUESTS.set(key, request);
  return request;
}

export function getAhoOfficeEscalationsCache(session, query) {
  if (!session?.sessionToken) return null;
  const owner = activateOwner(session);
  return ESCALATION_CACHE.get(owner + "|" + escalationSuffix(query)) || null;
}

export async function loadAhoOfficeEscalationsCached(session, query, options = {}) {
  if (!session?.sessionToken) {
    throw new Error("Sesi login tidak tersedia untuk memuat data Eskalasi Aho Office.");
  }

  const owner = activateOwner(session);
  const suffix = escalationSuffix(query);
  const key = owner + "|" + suffix;
  if (!options.forceRefresh) {
    const cached = ESCALATION_CACHE.get(key);
    if (cached) return { success: true, data: cached };
  }
  if (!options.forceRefresh && ESCALATION_REQUESTS.has(key)) return ESCALATION_REQUESTS.get(key);

  const request = loadSlaAhoOfficeEscalations({
    year: query.year,
    months: Array.isArray(query.months) ? query.months : [],
    refresh: options.forceRefresh ? true : undefined,
    sessionToken: session.sessionToken
  })
    .then((result) => {
      if (ESCALATION_REQUESTS.get(key) === request) ESCALATION_REQUESTS.delete(key);
      if (!result?.success) return result;
      if (!isValidEscalations(result.data)) {
        throw new Error("Respons data Eskalasi Aho Office tidak valid.");
      }
      if (activeOwner === owner) ESCALATION_CACHE.set(key, result.data);
      return result;
    })
    .catch((error) => {
      if (ESCALATION_REQUESTS.get(key) === request) ESCALATION_REQUESTS.delete(key);
      throw error;
    });

  ESCALATION_REQUESTS.set(key, request);
  return request;
}

export function clearAhoOfficeSessionCache() {
  clearMemoryCache();
  activeOwner = "";
}
