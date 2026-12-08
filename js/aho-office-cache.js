import { loadSlaAhoOffice } from "./api.js";

const OFFICE_CACHE = new Map();
const OFFICE_REQUESTS = new Map();
let activeOwner = "";

function ownerKey(session) {
  return `${session?.role || ""}|${session?.nik || ""}`;
}

function activateOwner(session) {
  const owner = ownerKey(session);
  if (activeOwner && activeOwner !== owner) {
    OFFICE_CACHE.clear();
    OFFICE_REQUESTS.clear();
  }
  activeOwner = owner;
  return owner;
}

export function getAhoOfficeTableCache(session) {
  if (!session?.sessionToken) return null;
  const owner = activateOwner(session);
  return OFFICE_CACHE.has(owner) ? OFFICE_CACHE.get(owner) : null;
}

export async function loadAhoOfficeTableCached(session, options = {}) {
  if (!session?.sessionToken) {
    throw new Error("Sesi login tidak tersedia untuk memuat data AHO Office.");
  }

  const owner = activateOwner(session);
  if (!options.forceRefresh && OFFICE_CACHE.has(owner)) {
    return { success: true, data: OFFICE_CACHE.get(owner) };
  }

  if (!options.forceRefresh && OFFICE_REQUESTS.has(owner)) {
    return OFFICE_REQUESTS.get(owner);
  }

  const request = loadSlaAhoOffice({
    refresh: options.forceRefresh ? true : undefined,
    sessionToken: session.sessionToken
  })
    .then((result) => {
      if (OFFICE_REQUESTS.get(owner) === request) {
        OFFICE_REQUESTS.delete(owner);
        if (activeOwner === owner && result?.success && result.data) {
          OFFICE_CACHE.set(owner, result.data);
        }
      }
      return result;
    })
    .catch((error) => {
      if (OFFICE_REQUESTS.get(owner) === request) {
        OFFICE_REQUESTS.delete(owner);
      }
      throw error;
    });

  OFFICE_REQUESTS.set(owner, request);
  return request;
}
