const MONTHS = [
  { value: 1, label: "Jan" },
  { value: 2, label: "Feb" },
  { value: 3, label: "Mar" },
  { value: 4, label: "Apr" },
  { value: 5, label: "Mei" },
  { value: 6, label: "Jun" },
  { value: 7, label: "Jul" },
  { value: 8, label: "Agu" },
  { value: 9, label: "Sep" },
  { value: 10, label: "Okt" },
  { value: 11, label: "Nov" },
  { value: 12, label: "Des" }
];

export function getAhoSlaMonths() {
  return MONTHS.map((month) => ({ ...month }));
}

export function formatAhoSlaDuration(minutes) {
  if (minutes == null || !Number.isFinite(Number(minutes))) return "—";

  let remaining = Math.max(0, Math.round(Number(minutes)));
  const days = Math.floor(remaining / 1440);
  remaining %= 1440;
  const hours = Math.floor(remaining / 60);
  const mins = remaining % 60;
  const parts = [];

  if (days) parts.push(`${days} Hari`);
  if (hours) parts.push(`${hours} Jam`);
  if (mins) parts.push(`${mins} Menit`);
  return parts.length ? parts.join(" ") : "0 Menit";
}

export function formatAhoSlaDate(parts) {
  if (!parts) return "—";
  const month = MONTHS[parts.month - 1];
  if (!month) return "—";
  return `${String(parts.day).padStart(2, "0")} ${month.label} ${parts.year}`;
}

export function formatAhoSlaDateTime(parts, hour, minute) {
  const base = formatAhoSlaDate(parts);
  if (base === "—" || hour == null || minute == null) return base;
  return `${base} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
