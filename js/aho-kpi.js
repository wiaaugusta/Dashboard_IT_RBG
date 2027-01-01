import { icon } from "./icons.js";

const KPI_COMBINED_TARGET = 80;
const OFFICE_KPI_TARGET_MINUTES = 60;
const OFFICE_KPI_WEIGHT = 0.3;
const NUMBER_FORMAT = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

export function formatKpiPercent(value) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  return `${NUMBER_FORMAT.format(Math.round(Number(value) * 10) / 10)}%`;
}

export function computeOfficeKpiPercent(totalMinutes, validDurationCount) {
  if (!validDurationCount) return null;
  const averageMinutes = Math.round(Number(totalMinutes) / Number(validDurationCount));
  return Math.round((averageMinutes / OFFICE_KPI_TARGET_MINUTES) * OFFICE_KPI_WEIGHT * 1000) / 10;
}

export function getKpiCombinedPoint(total) {
  if (total == null || !Number.isFinite(Number(total))) return { point: null, tone: "neutral" };
  if (total <= 80) return { point: 5, tone: "ok" };
  if (total <= 90) return { point: 4, tone: "ok" };
  if (total <= 100) return { point: 3, tone: "warn" };
  if (total <= 110) return { point: 2, tone: "danger" };
  if (total <= 120) return { point: 1, tone: "danger" };
  return { point: 0, tone: "danger" };
}

export function getOfficeKpiFromSummaries(officeData, year, months) {
  const summaries = officeData?.summaries || [];
  const list = Array.from(months || []).sort((a, b) => a - b);
  const selected = summaries.filter((item) => item.year === Number(year) && list.includes(Number(item.month)));
  if (!selected.length) return null;
  const totalMinutes = selected.reduce((sum, item) => sum + (Number(item.totalMinutes) || 0), 0);
  const validDurationCount = selected.reduce((sum, item) => sum + (Number(item.validDurationCount) || 0), 0);
  return computeOfficeKpiPercent(totalMinutes, validDurationCount);
}

export function renderKpiCombinedCard({ activeTab, primaryPercent, secondaryPercent, loading }) {
  const primaryLabel = activeTab === "office" ? "Office" : "Store";
  const secondaryLabel = activeTab === "office" ? "Store" : "Office";
  const title = `KPI SLA ${primaryLabel} & ${secondaryLabel}`;
  const ready = primaryPercent != null && secondaryPercent != null;
  const total = ready
    ? Math.round((Number(primaryPercent) + Number(secondaryPercent)) * 10) / 10
    : null;
  const { point, tone } = getKpiCombinedPoint(total);

  return `
    <article class="aho-sla-stat aho-sla-stat--kpi" aria-label="${title}">
      <div class="aho-sla-stat__icon" aria-hidden="true">${icon("kpi-growth", { size: 22 })}</div>
      <div class="aho-sla-stat__content">
        <span>${title}</span>
        <strong>${loading ? '<span class="aho-sla-skeleton aho-sla-skeleton--value"></span>' : escapeHtml(formatKpiPercent(total))}</strong>
        ${loading ? '<span class="aho-sla-skeleton aho-sla-skeleton--trend"></span>' : `
          <div class="aho-sla-kpi-meta">
            <small>${escapeHtml(primaryLabel)} ${escapeHtml(formatKpiPercent(primaryPercent))} + ${escapeHtml(secondaryLabel)} ${escapeHtml(formatKpiPercent(secondaryPercent))}</small>
            <div class="aho-sla-kpi-foot">
              <small>Target ${KPI_COMBINED_TARGET}%</small>
              ${point == null
                ? '<span class="aho-office-point aho-office-point--neutral">Poin —</span>'
                : `<span class="aho-office-point aho-office-point--${tone}">Poin ${point}/5</span>`}
            </div>
          </div>
        `}
      </div>
    </article>
  `;
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
