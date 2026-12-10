const MONTH_ABBREVIATIONS = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

const MONTH_ALIASES = [
  ["januari", "january", "jan"],
  ["februari", "february", "feb"],
  ["maret", "march", "mar"],
  ["april", "apr"],
  ["mei", "may"],
  ["juni", "june", "jun"],
  ["juli", "july", "jul"],
  ["agustus", "august", "agu", "aug"],
  ["september", "sep"],
  ["oktober", "october", "okt", "oct"],
  ["november", "nov"],
  ["desember", "december", "des", "dec"]
];

function validDateParts(year, month, day) {
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) return null;
  return { year, month, day };
}

function normalizePeriodFieldName(value) {
  return String(value ?? "").toLocaleLowerCase("id-ID").replace(/[^a-z0-9]/g, "");
}

function matchesPeriodField(value, aliases) {
  const normalized = normalizePeriodFieldName(value);
  return aliases.some((alias) => normalized === alias || (alias.length > 4 && normalized.includes(alias)));
}

function readPeriodField(item, aliases) {
  if (!item || typeof item !== "object") return null;

  for (const alias of aliases) {
    const value = item[alias];
    if (value !== null && value !== undefined && String(value).trim()) return value;
  }

  const key = Object.keys(item).find((candidate) => matchesPeriodField(candidate, aliases));
  if (!key) return null;
  const value = item[key];
  return value !== null && value !== undefined && String(value).trim() ? value : null;
}

function readAhoOfficeField(item, key, aliases) {
  const value = key ? item?.[key] : null;
  if (value !== null && value !== undefined && String(value).trim()) return value;
  return readPeriodField(item, aliases);
}

function resolveAhoOfficeColumn(table, items, aliases, fallbackIndex) {
  const headers = Array.isArray(table?.headers) ? table.headers : [];
  const headerKeys = Array.isArray(table?.headerKeys) ? table.headerKeys : [];

  for (let index = 0; index < Math.max(headers.length, headerKeys.length); index += 1) {
    if (
      matchesPeriodField(headers[index], aliases) ||
      matchesPeriodField(headerKeys[index], aliases)
    ) {
      return headerKeys[index] || headers[index];
    }
  }

  const itemKeys = Object.keys(items[0] || {}).filter((key) => key !== "__row");
  return itemKeys.find((key) => matchesPeriodField(key, aliases)) || itemKeys[fallbackIndex] || null;
}

const AHO_OFFICE_FIELDS = [
  { name: "bulan", aliases: ["bulan", "month"], fallbackIndex: 0 },
  { name: "tahun", aliases: ["tahun", "year"], fallbackIndex: 1 },
  { name: "noProblem", aliases: ["noproblem", "problemno"], fallbackIndex: 2 },
  { name: "unit", aliases: ["unit"], fallbackIndex: 4 },
  { name: "subModule", aliases: ["submodule"], fallbackIndex: 5 },
  { name: "information", aliases: ["information", "description", "problemtext"], fallbackIndex: 6 },
  { name: "problemTime", aliases: ["problemtime", "problemdate", "tanggalproblem", "dateproblem"], fallbackIndex: 7 },
  { name: "picProblem", aliases: ["picproblem", "pic"], fallbackIndex: 13 },
  { name: "faktorProblem", aliases: ["faktorproblem", "factorproblem"], fallbackIndex: 14 },
  { name: "securityLevel", aliases: ["securitylevel", "security"], fallbackIndex: 15 },
  { name: "dept", aliases: ["dept", "department"], fallbackIndex: 16 }
];

export function normalizeAhoOfficeItems(table) {
  const source = Array.isArray(table) ? { items: table } : table || {};
  const items = Array.isArray(source.items) ? source.items : [];
  if (!items.length) return [];

  const columns = AHO_OFFICE_FIELDS.map((field) => ({
    ...field,
    sourceKey: resolveAhoOfficeColumn(source, items, field.aliases, field.fallbackIndex)
  }));
  return items.map((item) => {
    const normalized = { ...item };
    columns.forEach(({ name, aliases, sourceKey }) => {
      normalized[name] = readAhoOfficeField(item, sourceKey, aliases);
    });
    return normalized;
  });
}

export function parseAhoOfficeDate(value) {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return {
      year: value.getFullYear(),
      month: value.getMonth() + 1,
      day: value.getDate()
    };
  }

  const text = String(value ?? "").trim();
  if (!text) return null;

  let match = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) {
    return validDateParts(Number(match[1]), Number(match[2]), Number(match[3]));
  }

  match = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (match) {
    const first = Number(match[1]);
    const second = Number(match[2]);
    const day = first > 12 ? first : second > 12 ? second : first;
    const month = first > 12 ? second : second > 12 ? first : second;
    return validDateParts(Number(match[3]), month, day);
  }

  const date = new Date(text);
  if (!Number.isFinite(date.getTime())) return null;
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate()
  };
}

export function getAhoOfficeMonth(value) {
  const text = String(value ?? "").trim().toLocaleLowerCase("id-ID");
  if (!text) return null;

  const numeric = Number(text);
  if (Number.isInteger(numeric) && numeric >= 1 && numeric <= 12) return numeric;

  const monthYear = text.match(/^\d{4}[-/](\d{1,2})$/);
  if (monthYear) {
    const month = Number(monthYear[1]);
    return month >= 1 && month <= 12 ? month : null;
  }

  const slashMonthYear = text.match(/^(\d{1,2})[/-]\d{4}$/);
  if (slashMonthYear) {
    const month = Number(slashMonthYear[1]);
    return month >= 1 && month <= 12 ? month : null;
  }

  for (let index = 0; index < MONTH_ALIASES.length; index += 1) {
    if (MONTH_ALIASES[index].some((alias) => text.includes(alias))) return index + 1;
  }

  return parseAhoOfficeDate(text)?.month ?? null;
}

function getAhoOfficeYear(value) {
  const text = String(value ?? "").trim();
  const exact = Number(text);
  if (Number.isInteger(exact) && exact >= 1900 && exact <= 9999) return exact;
  const match = text.match(/\b(?:19|20)\d{2}\b/);
  return match ? Number(match[0]) : null;
}

export function getAhoOfficePeriod(item) {
  const problemDate = parseAhoOfficeDate(readPeriodField(item, ["problemtime", "problemdate", "tanggalproblem"]));
  const month = getAhoOfficeMonth(readPeriodField(item, ["bulan", "month"])) || problemDate?.month || null;
  const year = getAhoOfficeYear(readPeriodField(item, ["tahun", "year"])) || problemDate?.year || null;
  return { year, month };
}

function normalizeDepartment(value) {
  const text = String(value ?? "").trim().toLocaleLowerCase("id-ID");
  if (text.includes("warehouse")) return "warehouse";
  if (text.includes("office")) return "office";
  return "";
}

function isCallCenterEscalation(value) {
  return String(value ?? "")
    .trim()
    .toLocaleUpperCase("id-ID")
    .replace(/[^A-Z0-9]+/g, " ")
    .trim() === "IT CALL CENTER";
}

export function getAhoOfficePoint(totalEscalations, totalProblems) {
  const escalations = Number(totalEscalations);
  const problems = Number(totalProblems);
  if (
    !Number.isFinite(escalations) ||
    !Number.isFinite(problems) ||
    escalations < 0 ||
    problems <= 0
  ) return null;

  if (escalations * 500 < problems) return 5;
  if (escalations * 250 < problems * 3) return 4;
  if (escalations * 250 === problems * 3) return 3;
  if (escalations * 1000 <= problems * 17) return 2;
  return 1;
}

export function getAhoOfficePeriods(items) {
  const periods = new Map();
  (Array.isArray(items) ? items : []).forEach((item) => {
    const { year, month } = getAhoOfficePeriod(item);
    if (!year || !month) return;
    periods.set(`${year}-${String(month).padStart(2, "0")}`, { year, month });
  });
  return Array.from(periods.values()).sort((a, b) => a.year - b.year || a.month - b.month);
}

export function aggregateAhoOffice(items, year, month, scope = "total") {
  const monthRows = (Array.isArray(items) ? items : []).filter((item) => {
    const period = getAhoOfficePeriod(item);
    if (period.year !== Number(year) || period.month !== Number(month)) return false;
    return scope === "total" || normalizeDepartment(item?.dept) === scope;
  });
  const totalProblems = monthRows.length;
  const totalEscalations = monthRows.filter((item) => isCallCenterEscalation(item?.securityLevel)).length;
  const dateGroups = new Map();

  monthRows.forEach((item) => {
    const date = parseAhoOfficeDate(item?.problemTime);
    const key = date
      ? `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`
      : "unknown";
    if (!dateGroups.has(key)) {
      dateGroups.set(key, {
        key,
        label: date ? formatAhoOfficeDateLabel(key) : "Tanggal tidak tersedia",
        items: []
      });
    }
    dateGroups.get(key).items.push(item);
  });

  const rows = Array.from(dateGroups.values())
    .map((group) => {
      const picNames = new Set(
        group.items
          .map((item) => String(item?.picProblem ?? "").trim().toLocaleLowerCase("id-ID"))
          .filter(Boolean)
      );
      return {
        ...group,
        totalProblems: group.items.length,
        activePics: picNames.size
      };
    })
    .sort((a, b) => {
      if (a.key === "unknown") return 1;
      if (b.key === "unknown") return -1;
      return a.key.localeCompare(b.key);
    });

  return {
    totalProblems,
    totalEscalations,
    targetInput: totalEscalations * 500,
    ratio: totalProblems ? totalEscalations / totalProblems : null,
    point: getAhoOfficePoint(totalEscalations, totalProblems),
    rows,
    selectedItems: monthRows
  };
}

export function aggregateAhoOfficePics(items) {
  const groups = new Map();
  (Array.isArray(items) ? items : []).forEach((item) => {
    const name = String(item?.picProblem ?? "").trim() || "PIC tidak diisi";
    const key = name.toLocaleLowerCase("id-ID");
    if (!groups.has(key)) {
      groups.set(key, { name, warehouse: 0, office: 0, total: 0 });
    }

    const group = groups.get(key);
    group.total += 1;
    const department = normalizeDepartment(item?.dept);
    if (department === "warehouse") group.warehouse += 1;
    if (department === "office") group.office += 1;
  });

  return Array.from(groups.values()).sort((a, b) =>
    b.total - a.total || a.name.localeCompare(b.name, "id-ID")
  );
}

export function formatAhoOfficeMonth(month) {
  return MONTH_ABBREVIATIONS[Number(month) - 1] || "";
}

export function formatAhoOfficeDateLabel(value) {
  if (value === "unknown") return "Tanggal tidak tersedia";
  const date = parseAhoOfficeDate(value);
  if (!date) return "Tanggal tidak tersedia";
  const month = MONTH_ABBREVIATIONS[date.month - 1].toLocaleUpperCase("id-ID");
  return `${String(date.day).padStart(2, "0")} ${month} ${date.year}`;
}

export function formatAhoOfficeProblemTime(value) {
  const text = String(value ?? "").trim();
  if (!text) return "—";
  const date = parseAhoOfficeDate(text);
  const timeMatch = text.match(/(?:^|[^\d])(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?(?:[^\d]|$)/);
  let label = date
    ? `${String(date.day).padStart(2, "0")} ${MONTH_ABBREVIATIONS[date.month - 1].toLocaleUpperCase("id-ID")} ${date.year}`
    : text;
  if (timeMatch) label += ` ${timeMatch[1].padStart(2, "0")}:${timeMatch[2]}`;
  return label;
}
