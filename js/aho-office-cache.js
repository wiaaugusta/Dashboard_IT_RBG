import { loadSlaAhoOfficeDetails, loadSlaAhoOfficeSummary } from "./api.js";

const STORAGE_PREFIX = "aho-office-dashboard:v1:";
const STORAGE_OWNER_KEY = STORAGE_PREFIX + "owner";
const OFFICE_CACHE = new Map();
const OFFICE_REQUESTS = new Map();
const DETAIL_CACHE = new Map();
const DETAIL_REQUESTS = new Map();
let activeOwner = "";

function ownerKey(session) {
  return `${session?.role || ""}|${session?.nik || ""}`;
}

function storageKey(owner, suffix) {
  return `${STORAGE_PREFIX}${encodeURIComponent(owner)}:${suffix}`;
}

function clearStoredCache() {
  if (typeof sessionStorage === "undefined") return;
  const keys = [];
  for (let index = 0; index < sessionStorage.length; index += 1) {
    const key = sessionStorage.key(index);
    if (key && key.startsWith(STORAGE_PREFIX)) keys.push(key);
  }
  keys.forEach((key) => sessionStorage.removeItem(key));
}

function clearMemoryCache() {
  OFFICE_CACHE.clear();
  OFFICE_REQUESTS.clear();
  DETAIL_CACHE.clear();
  DETAIL_REQUESTS.clear();
}

function activateOwner(session) {
  const owner = ownerKey(session);
  if (activeOwner && activeOwner !== owner) {
    clearMemoryCache();
  }

  if (typeof sessionStorage !== "undefined") {
    try {
      const storedOwner = sessionStorage.getItem(STORAGE_OWNER_KEY);
      if (storedOwner !== owner) clearStoredCache();
      sessionStorage.setItem(STORAGE_OWNER_KEY, owner);
    } catch (error) {
      console.warn("[aho-office-cache] sessionStorage tidak tersedia:", error);
    }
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
    data.items.length <= 15 &&
    Array.isArray(data.picSummary) &&
    Number.isInteger(data.total) &&
    Number.isInteger(data.page) &&
    Number.isInteger(data.totalPages)
  );
}

function readStored(owner, suffix, validate) {
  if (typeof sessionStorage === "undefined") return null;
  const key = storageKey(owner, suffix);
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (validate(data)) return data;
    sessionStorage.removeItem(key);
    console.warn("[aho-office-cache] cache sesi tidak valid, dihapus:", suffix);
  } catch (error) {
    console.warn("[aho-office-cache] cache sesi gagal dibaca:", error);
    try {
      sessionStorage.removeItem(key);
    } catch (removeError) {
      console.warn("[aho-office-cache] cache sesi tidak dapat dihapus:", removeError);
    }
  }
  return null;
}

function writeStored(owner, suffix, data) {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(storageKey(owner, suffix), JSON.stringify(data));
  } catch (error) {
    console.warn("[aho-office-cache] cache sesi tidak dapat disimpan:", error);
  }
}

function summarySuffix() {
  return "summary";
}

function detailSuffix(query) {
  return [
    "detail",
    Number(query.year),
    Number(query.month),
    encodeURIComponent(query.dateKey),
    Number(query.page)
  ].join(":");
}

export function getAhoOfficeSummaryCache(session) {
  if (!session?.sessionToken) return null;
  const owner = activateOwner(session);
  if (OFFICE_CACHE.has(owner)) return OFFICE_CACHE.get(owner);

  const stored = readStored(owner, summarySuffix(), isValidSummary);
  if (stored) OFFICE_CACHE.set(owner, stored);
  return stored;
}

export async function loadAhoOfficeSummaryCached(session, options = {}) {
  if (!session?.sessionToken) {
    throw new Error("Sesi login tidak tersedia untuk memuat ringkasan AHO Office.");
  }

  const owner = activateOwner(session);
  if (!options.forceRefresh) {
    const cached = getAhoOfficeSummaryCache(session);
    if (cached) return { success: true, data: cached };
  }
  if (OFFICE_REQUESTS.has(owner)) return OFFICE_REQUESTS.get(owner);

  const request = loadSlaAhoOfficeSummary({
    refresh: options.forceRefresh ? true : undefined,
    sessionToken: session.sessionToken
  })
    .then((result) => {
      if (OFFICE_REQUESTS.get(owner) === request) OFFICE_REQUESTS.delete(owner);
      if (!result?.success) return result;
      if (!isValidSummary(result.data)) {
        throw new Error("Respons ringkasan AHO Office tidak valid.");
      }
      if (activeOwner === owner) {
        OFFICE_CACHE.set(owner, result.data);
        writeStored(owner, summarySuffix(), result.data);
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
  if (DETAIL_CACHE.has(key)) return DETAIL_CACHE.get(key);

  const stored = readStored(owner, detailSuffix(query), isValidDetails);
  if (stored) DETAIL_CACHE.set(key, stored);
  return stored;
}

export async function loadAhoOfficeDetailsCached(session, query, options = {}) {
  if (!session?.sessionToken) {
    throw new Error("Sesi login tidak tersedia untuk memuat detail AHO Office.");
  }

  const owner = activateOwner(session);
  const suffix = detailSuffix(query);
  const key = owner + "|" + suffix;
  if (!options.forceRefresh) {
    const cached = getAhoOfficeDetailsCache(session, query);
    if (cached) return { success: true, data: cached };
  }
  if (DETAIL_REQUESTS.has(key)) return DETAIL_REQUESTS.get(key);

  const request = loadSlaAhoOfficeDetails({
    ...query,
    limit: 15,
    refresh: options.forceRefresh ? true : undefined,
    sessionToken: session.sessionToken
  })
    .then((result) => {
      if (DETAIL_REQUESTS.get(key) === request) DETAIL_REQUESTS.delete(key);
      if (!result?.success) return result;
      if (!isValidDetails(result.data)) {
        throw new Error("Respons detail AHO Office tidak valid.");
      }
      if (activeOwner === owner) {
        DETAIL_CACHE.set(key, result.data);
        writeStored(owner, suffix, result.data);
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

export function clearAhoOfficeSessionCache() {
  clearMemoryCache();
  activeOwner = "";
  if (typeof sessionStorage === "undefined") return;
  try {
    clearStoredCache();
  } catch (error) {
    console.warn("[aho-office-cache] cache sesi tidak dapat dibersihkan:", error);
  }
}
