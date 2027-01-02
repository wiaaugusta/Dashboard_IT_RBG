import { icon } from "../icons.js";
import { initTooltips } from "../ui.js";
import {
  getAhoOfficeDetailsCache,
  getAhoOfficeSummaryCache,
  loadAhoOfficeDetailsCached,
  loadAhoOfficeSummaryCached
} from "../aho-office-cache.js";
import {
  formatAhoOfficeDateLabel,
  formatAhoOfficeMonth,
  formatAhoOfficeProblemTime
} from "../aho-office-data.js";
import {
  formatAhoSlaDuration,
  getAhoSlaMonths
} from "../aho-sla-data.js";
import {
  getAhoSlaStoreSummaryCache,
  loadAhoSlaStoreSummaryCached
} from "../aho-sla-cache.js";
import { renderKpiCombinedCard } from "../aho-kpi.js";
import { bindAhoStatAutofit } from "../aho-stat-fit.js";

const PAGE_SIZE = 15;
const NUMBER_FORMAT = new Intl.NumberFormat("id-ID");
const MONTHS = getAhoSlaMonths();
const OFFICE_KPI_TARGET_MINUTES = 60;
const OFFICE_KPI_WEIGHT = 0.3;

export function mountAhoOfficeTab(root, session) {
  if (!root || !session) return;
  initTooltips(root);

  const now = new Date();
  const cachedSummary = getAhoOfficeSummaryCache(session);
  const state = {
    year: now.getFullYear(),
    months: new Set([now.getMonth() + 1]),
    availableYears: [now.getFullYear()],
    periodOpen: false,
    expandedKey: "",
    page: 1,
    summaryData: cachedSummary || null,
    detailData: null,
    detailKey: "",
    detailLoading: false,
    storeKpiKey: "",
    storeKpiPercent: null,
    loading: !cachedSummary,
    error: ""
  };
  let outsidePeriodClick = null;
  let monthDrag = null;
  let monthPointerHandled = false;
  let lastMonthAnchor = now.getMonth() + 1;

  const officeFit = bindAhoStatAutofit(root);
  const render = () => {
    if (!root.isConnected) return;
    root.innerHTML = renderOfficeTabDashboard(state);
    officeFit.fit();
  };

  const closePeriod = () => {
    state.periodOpen = false;
    if (outsidePeriodClick) {
      document.removeEventListener("click", outsidePeriodClick);
      outsidePeriodClick = null;
    }
  };

  const openPeriod = () => {
    state.periodOpen = true;
    if (outsidePeriodClick) document.removeEventListener("click", outsidePeriodClick);
    outsidePeriodClick = (event) => {
      if (event.target instanceof Element && event.target.closest("[data-aho-office-tab-period]")) return;
      closePeriod();
      render();
    };
    document.addEventListener("click", outsidePeriodClick);
  };

  const availableMonths = (year) => Array.from(new Set(
    (state.summaryData?.periods || [])
      .filter((period) => period.year === Number(year))
      .map((period) => period.month)
  )).sort((a, b) => a - b);

  const monthRange = (start, end) => {
    const from = Math.min(start, end);
    const to = Math.max(start, end);
    return availableMonths(state.year).filter((month) => month >= from && month <= to);
  };

  const paintMonthSelection = (months) => {
    const selected = new Set(months);
    root.querySelectorAll("[data-aho-office-tab-month]").forEach((button) => {
      const value = Number(button.getAttribute("data-aho-office-tab-month"));
      const isSelected = selected.has(value);
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });
    const label = root.querySelector("[data-aho-office-tab-selection]");
    if (label) label.textContent = periodLabel(state, months);
  };

  const applySummary = (data) => {
    state.summaryData = data;
    const periods = Array.isArray(data?.periods) ? data.periods : [];
    const years = Array.from(new Set(periods.map((period) => Number(period.year))))
      .filter((year) => Number.isInteger(year))
      .sort((a, b) => b - a);
    state.availableYears = years.length ? years : [now.getFullYear()];
    if (!state.availableYears.includes(state.year)) state.year = state.availableYears[0];

    const monthsForYear = availableMonths(state.year);
    if (!monthsForYear.length) {
      state.months = new Set();
    } else {
      const retained = Array.from(state.months).filter((month) => monthsForYear.includes(month));
      state.months = new Set(retained.length ? retained : monthsForYear.slice(-1));
    }
    state.error = "";
  };

  const loadSummary = (forceRefresh = false) => {
    const cached = forceRefresh ? null : getAhoOfficeSummaryCache(session);
    if (cached) {
      applySummary(cached);
      render();
      return;
    }

    state.loading = true;
    state.error = "";
    state.summaryData = null;
    render();

    loadAhoOfficeSummaryCached(session, { forceRefresh })
      .then((result) => {
        if (!root.isConnected) return;
        if (!result?.success || !result.data) {
          state.error = result?.message || "Data SLA AHO Office gagal dimuat.";
          state.summaryData = null;
          return;
        }
        applySummary(result.data);
      })
      .catch((error) => {
        if (!root.isConnected) return;
        state.error = error.message || "Data SLA AHO Office gagal dimuat.";
        state.summaryData = null;
      })
      .finally(() => {
        if (!root.isConnected) return;
        state.loading = false;
        render();
      });
  };

  const storePeriodKey = () => {
    const months = Array.from(state.months).sort((a, b) => a - b).join(",");
    return `${state.year}|${months}`;
  };

  const syncStoreKpi = () => {
    const key = storePeriodKey();
    const months = Array.from(state.months).sort((a, b) => a - b);
    const cached = getAhoSlaStoreSummaryCache(session, state.year, state.months);
    if (cached?.summary) {
      const pct = cached.summary.averageMinutes != null && cached.summary.kpiPercent != null
        ? Number(cached.summary.kpiPercent)
        : null;
      if (state.storeKpiKey !== key || state.storeKpiPercent !== pct) {
        state.storeKpiKey = key;
        state.storeKpiPercent = pct;
        render();
      }
      return;
    }
    if (state.storeKpiKey === key) return;
    state.storeKpiKey = key;
    state.storeKpiPercent = null;
    loadAhoSlaStoreSummaryCached(session, { year: state.year, months })
      .then((result) => {
        if (!root.isConnected || state.storeKpiKey !== key) return;
        const pct = result?.success && result.data?.summary &&
          result.data.summary.averageMinutes != null && result.data.summary.kpiPercent != null
          ? Number(result.data.summary.kpiPercent)
          : null;
        state.storeKpiPercent = pct;
        render();
      })
      .catch(() => {});
  };

  const loadDetail = (suffix, month, dateKey, monthKey) => {
    const query = monthKey
      ? { year: state.year, month, monthKey, page: 1, limit: 200 }
      : { year: state.year, month, dateKey, page: 1, limit: 200 };
    state.detailLoading = true;
    state.detailKey = suffix;
    state.detailData = null;
    render();

    const cached = getAhoOfficeDetailsCache(session, query);
    if (cached) {
      state.detailLoading = false;
      state.detailData = cached;
      render();
      return;
    }

    loadAhoOfficeDetailsCached(session, query)
      .then((result) => {
        if (!root.isConnected || state.detailKey !== suffix) return;
        if (!result?.success || !result.data) {
          state.detailData = { error: result?.message || "Detail gagal dimuat.", items: [] };
          return;
        }
        state.detailData = result.data;
      })
      .catch((error) => {
        if (!root.isConnected || state.detailKey !== suffix) return;
        state.detailData = { error: error.message || "Detail gagal dimuat.", items: [] };
      })
      .finally(() => {
        if (!root.isConnected || state.detailKey !== suffix) return;
        state.detailLoading = false;
        render();
      });
  };

  const commitMonthSelection = (months) => {
    const selected = months.length ? months : Array.from(state.months);
    closePeriod();
    state.months = new Set(selected);
    state.page = 1;
    state.expandedKey = "";
    state.detailData = null;
    state.detailKey = "";
    render();
    syncStoreKpi();
    root.querySelector("[data-aho-office-tab-period-toggle]")?.focus();
  };

  root.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const periodToggle = target?.closest("[data-aho-office-tab-period-toggle]");
    const monthButton = target?.closest("[data-aho-office-tab-month]");
    const detailToggle = target?.closest("[data-aho-office-tab-details]");
    const pageButton = target?.closest("[data-aho-office-tab-page]");
    const retryButton = target?.closest("[data-aho-office-tab-retry]");
    const clickedOutsidePeriod = state.periodOpen && !target?.closest("[data-aho-office-tab-period]");

    if (clickedOutsidePeriod) closePeriod();

    if (periodToggle) {
      if (state.periodOpen) closePeriod();
      else openPeriod();
      render();
      root.querySelector("[data-aho-office-tab-period-toggle]")?.focus();
      return;
    }

    if (monthButton && !monthButton.disabled) {
      if (monthPointerHandled) return;
      const month = Number(monthButton.getAttribute("data-aho-office-tab-month"));
      const months = event.shiftKey ? monthRange(lastMonthAnchor, month) : [month];
      lastMonthAnchor = month;
      commitMonthSelection(months);
      return;
    }

    if (detailToggle) {
      const key = detailToggle.getAttribute("data-aho-office-tab-details");
      state.expandedKey = state.expandedKey === key ? "" : key;
      if (state.expandedKey) {
        const month = Number(detailToggle.getAttribute("data-month"));
        const dateKey = detailToggle.getAttribute("data-date-key") || "";
        const monthKey = detailToggle.getAttribute("data-month-key") || "";
        loadDetail(monthKey ? `month:${monthKey}` : `date:${month}|${dateKey}`, month, dateKey, monthKey);
      } else {
        state.detailData = null;
        state.detailKey = "";
        render();
      }
      return;
    }

    if (pageButton) {
      state.page = Number(pageButton.getAttribute("data-aho-office-tab-page")) || 1;
      render();
      return;
    }

    if (retryButton && retryButton.hasAttribute("data-month")) {
      loadDetail(
        retryButton.getAttribute("data-month-key")
          ? `month:${retryButton.getAttribute("data-month-key")}`
          : `date:${retryButton.getAttribute("data-month")}|${retryButton.getAttribute("data-date-key") || ""}`,
        Number(retryButton.getAttribute("data-month")),
        retryButton.getAttribute("data-date-key") || "",
        retryButton.getAttribute("data-month-key") || ""
      );
      return;
    }

    if (retryButton) {
      loadSummary(true);
      return;
    }

    if (clickedOutsidePeriod) render();
  });

  const onMonthPointerMove = (event) => {
    if (!monthDrag) return;
    const fromTarget = event.target instanceof Element
      ? event.target.closest("[data-aho-office-tab-month]")
      : null;
    const fromPoint = typeof document.elementFromPoint === "function"
      ? document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-aho-office-tab-month]")
      : null;
    const button = fromTarget || fromPoint;
    if (!button || button.disabled) return;
    const month = Number(button.getAttribute("data-aho-office-tab-month"));
    if (!availableMonths(state.year).includes(month)) return;
    monthDrag.months = monthRange(monthDrag.start, month);
    paintMonthSelection(monthDrag.months);
  };

  root.addEventListener("pointerdown", (event) => {
    const button = event.target instanceof Element
      ? event.target.closest("[data-aho-office-tab-month]")
      : null;
    if (!button || button.disabled) return;
    const month = Number(button.getAttribute("data-aho-office-tab-month"));
    monthDrag = { start: month, months: [month] };
    lastMonthAnchor = month;
    paintMonthSelection(monthDrag.months);
    event.preventDefault();
  });

  document.addEventListener("pointermove", onMonthPointerMove);
  document.addEventListener("pointerover", onMonthPointerMove);

  const finishMonthDrag = () => {
    if (!monthDrag) return;
    const months = monthDrag.months;
    monthDrag = null;
    monthPointerHandled = true;
    window.setTimeout(() => { monthPointerHandled = false; }, 0);
    commitMonthSelection(months);
  };

  document.addEventListener("pointerup", finishMonthDrag);
  document.addEventListener("pointercancel", finishMonthDrag);

  root.addEventListener("change", (event) => {
    const target = event.target instanceof HTMLSelectElement ? event.target : null;
    if (!target || !target.matches("[data-aho-office-tab-year]")) return;
    state.year = Number(target.value);
    const monthsForYear = availableMonths(state.year);
    state.months = new Set(monthsForYear.length ? monthsForYear.slice(-1) : []);
    state.page = 1;
    state.expandedKey = "";
    state.detailData = null;
    state.detailKey = "";
    render();
    syncStoreKpi();
    root.querySelector("[data-aho-office-tab-year]")?.focus();
  });

  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !state.periodOpen) return;
    closePeriod();
    render();
    root.querySelector("[data-aho-office-tab-period-toggle]")?.focus();
  });

  if (cachedSummary) applySummary(cachedSummary);
  render();
  syncStoreKpi();
  if (!cachedSummary) loadSummary();
}

function availableMonthsFor(state, year) {
  return Array.from(new Set(
    (state.summaryData?.periods || [])
      .filter((period) => period.year === Number(year))
      .map((period) => period.month)
  )).sort((a, b) => a - b);
}

function periodLabel(state, months = Array.from(state.months).sort((a, b) => a - b)) {
  if (!months.length) return `— ${state.year}`;
  if (months.length === 1) return `${formatAhoOfficeMonth(months[0])} ${state.year}`;
  const available = availableMonthsFor(state, state.year);
  if (available.length && months.length === available.length) return `Semua bulan · ${state.year}`;
  return `${months.length} bulan · ${state.year}`;
}

function getOfficeTrend(current, previous, monthLabel) {
  if (current == null || previous == null) return null;
  const diff = Number(current) - Number(previous);
  if (!Number.isFinite(diff)) return null;
  if (Math.abs(diff) < 1e-9) return { text: `Sama dgn ${monthLabel}`, type: "flat" };
  const percent = Math.abs((diff / (previous || 1)) * 100);
  const formatted = percent >= 100 ? Math.round(percent) : Math.round(percent * 10) / 10;
  return {
    text: `${diff > 0 ? "↑" : "↓"} ${formatted}% vs ${monthLabel}`,
    type: diff > 0 ? "up" : "down"
  };
}

function buildViewSummary(state) {
  const summaries = state.summaryData?.summaries || [];
  const months = Array.from(state.months).sort((a, b) => a - b);
  const selected = summaries
    .filter((item) => item.year === state.year && months.includes(item.month))
    .sort((a, b) => a.month - b.month);

  const totalProblems = selected.reduce((sum, item) => sum + (Number(item.totalProblems) || 0), 0);
  const totalMinutes = selected.reduce((sum, item) => sum + (Number(item.totalMinutes) || 0), 0);
  const validDurationCount = selected.reduce((sum, item) => sum + (Number(item.validDurationCount) || 0), 0);
  const over30Count = selected.reduce((sum, item) => sum + (Number(item.over30Count) || 0), 0);
  const maxMinutes = selected.reduce((max, item) => Math.max(max, Number(item.maxMinutes) || 0), 0);
  const averageMinutes = validDurationCount ? Math.round(totalMinutes / validDurationCount) : null;
  const kpiPercent = averageMinutes != null
    ? Math.round((averageMinutes / OFFICE_KPI_TARGET_MINUTES) * OFFICE_KPI_WEIGHT * 1000) / 10
    : null;

  const monthly = months.length > 1;
  let rows;
  if (monthly) {
    rows = selected.map((item) => ({
      key: `${item.year}-${String(item.month).padStart(2, "0")}`,
      label: `${formatAhoOfficeMonth(item.month)} ${item.year}`,
      month: item.month,
      year: item.year,
      problems: Number(item.totalProblems) || 0,
      totalMinutes: Number(item.totalMinutes) || 0,
      averageMinutes: item.averageMinutes == null ? null : Number(item.averageMinutes),
      over30Count: Number(item.over30Count) || 0,
      over30Percent: Number(item.over30Percent) || 0,
      maxMinutes: Number(item.maxMinutes) || 0,
      monthlyRow: true
    }));
  } else {
    const single = selected[0];
    rows = ((single && single.rows) || []).map((row) => ({
      ...row,
      key: row.dateKey,
      problems: Number(row.totalProblems) || 0,
      totalMinutes: Number(row.totalMinutes) || 0,
      averageMinutes: row.averageMinutes == null ? null : Number(row.averageMinutes),
      over30Count: Number(row.over30Count) || 0,
      over30Percent: Number(row.over30Percent) || 0,
      maxMinutes: Number(row.maxMinutes) || 0,
      month: months[0] || null,
      monthlyRow: false
    }));
  }

  const maxDailyMinutes = rows.reduce((max, row) => Math.max(max, row.totalMinutes || 0), 0);

  let probTrend = null, timeTrend = null, avgTrend = null;
  if (months.length === 1) {
    const month = months[0];
    const prevYear = month === 1 ? state.year - 1 : state.year;
    const prevMonth = month === 1 ? 12 : month - 1;
    const previous = selected.length > 0
      ? (state.summaryData?.summaries || []).find((item) => item.year === prevYear && item.month === prevMonth)
      : null;
    if (previous) {
      probTrend = getOfficeTrend(totalProblems, previous.totalProblems, formatAhoOfficeMonth(prevMonth));
      timeTrend = getOfficeTrend(totalMinutes, previous.totalMinutes, formatAhoOfficeMonth(prevMonth));
      avgTrend = getOfficeTrend(averageMinutes, previous.averageMinutes, formatAhoOfficeMonth(prevMonth));
    }
  }

  return {
    totalProblems,
    totalMinutes,
    averageMinutes,
    kpiPercent,
    validDurationCount,
    over30Count,
    maxMinutes,
    groupBy: monthly ? "month" : "day",
    rows,
    maxDailyMinutes,
    probTrend,
    timeTrend,
    avgTrend
  };
}

function renderOfficeTabDashboard(state) {
  const summary = state.summaryData && !state.error ? buildViewSummary(state) : null;
  const months = Array.from(state.months).sort((a, b) => a - b);
  const label = periodLabel(state, months);
  const availableMonths = availableMonthsFor(state, state.year);

  return `
    <header class="aho-sla-header">
      <div class="aho-sla-header__title">
        <div class="aho-sla-header__icon" aria-hidden="true">${icon("office", { size: 24, strokeWidth: 1.5 })}</div>
        <div>
          <h1 style="text-transform: uppercase;">SLA AHO Office</h1>
          <span>Ringkasan SLA AHO Office berdasarkan tanggal problem.</span>
        </div>
      </div>
      ${renderPeriodPicker(state, label, availableMonths)}
    </header>

    <section class="aho-sla-stats" aria-label="Ringkasan SLA AHO Office">
      ${(() => {
        const sparkSource = summary ? summary.rows : null;
        const secondary = summary && summary.averageMinutes != null && summary.kpiPercent != null
          ? formatPercent(summary.kpiPercent)
          : null;
        return `
          ${renderStatCard("file-warning", "Total problem", summary ? formatNumber(summary.totalProblems) : "—", "aho-sla-stat--problems", buildSparkline(sparkSource, "problems"), summary?.probTrend, state.loading)}
          ${renderStatCard("timer", "Total waktu penyelesaian", summary ? formatAhoSlaDuration(summary.totalMinutes) : "—", "aho-sla-stat--time", buildSparkline(sparkSource, "totalMinutes"), summary?.timeTrend, state.loading)}
          ${renderStatCard("gauge", "Rata-rata per problem", summary ? formatAhoSlaDuration(summary.averageMinutes) : "—", "aho-sla-stat--average", buildSparkline(sparkSource, "averageMinutes"), summary?.avgTrend, state.loading, secondary)}
          ${renderKpiCombinedCard({ activeTab: "office", primaryPercent: summary?.kpiPercent, secondaryPercent: state.storeKpiPercent, loading: state.loading })}
        `;
      })()}
    </section>

    ${state.error ? renderErrorState(state.error) : ""}
    ${summary && !state.loading && !state.error
      ? renderOfficeDailyTable(summary, state, label)
      : state.loading
        ? renderLoadingTable(state)
        : ""}
  `;
}

function renderPeriodPicker(state, label, availableMonths) {
  return `
    <div class="aho-sla-period" data-aho-office-tab-period>
      <button
        class="aho-sla-period__trigger"
        type="button"
        data-aho-office-tab-period-toggle
        aria-expanded="${state.periodOpen}"
        aria-haspopup="dialog"
        aria-controls="ahoOfficeTabPeriodPanel"
      >
        <span class="aho-sla-period__icon">${icon("calendar", { size: 18 })}</span>
        <span class="aho-sla-period__text">
          <span>Periode</span>
          <strong>${escapeHtml(label)}</strong>
        </span>
        ${icon(state.periodOpen ? "chevron-up" : "chevron-down", { size: 17, className: "aho-sla-period__chevron" })}
      </button>
      <div
        class="aho-sla-period__panel"
        id="ahoOfficeTabPeriodPanel"
        role="dialog"
        aria-modal="false"
        aria-label="Pilih bulan dan tahun"
        ${state.periodOpen ? "" : "hidden"}
      >
        <div class="aho-sla-period__panel-heading">
          <div>
            <h2>Pilih periode</h2>
            <p>Klik untuk satu bulan, atau tahan dan geser untuk rentang bulan.</p>
          </div>
        </div>
        <label class="aho-sla-period__year">
          <span>Tahun</span>
          <select data-aho-office-tab-year aria-label="Pilih tahun">
            ${state.availableYears.map((year) => `
              <option value="${year}"${year === state.year ? " selected" : ""}>${year}</option>
            `).join("")}
          </select>
        </label>
        <div class="aho-sla-months" role="group" aria-label="Pilih bulan">
          ${MONTHS.map((month) => {
            const selected = state.months.has(month.value);
            const available = availableMonths.includes(month.value);
            return `
              <button
                class="aho-sla-month${selected ? " is-selected" : ""}"
                type="button"
                data-aho-office-tab-month="${month.value}"
                aria-pressed="${selected}"
                ${available ? "" : "disabled"}
              >${month.label}</button>
            `;
          }).join("")}
        </div>
        <p class="aho-sla-period__selection" data-aho-office-tab-selection aria-live="polite">
          ${escapeHtml(label)}
        </p>
      </div>
    </div>
  `;
}

function renderStatCard(iconName, label, value, className, sparkPoints, trend, isLoading = false, secondary = null) {
  const sparkMarkup = !isLoading ? buildSparkMarkup(sparkPoints, className) : "";
  const trendText = trend?.text || "";
  const trendType = trend?.type || "muted";
  let trendMarkup = "";
  if (!isLoading && trendText) {
    const [trendValue, ...compareParts] = trendText.split(" vs ");
    const compareLabel = compareParts.join(" vs ");
    trendMarkup = `
      <small class="aho-sla-stat__trend is-${trendType}">
        <span class="aho-sla-stat__trend-value">${escapeHtml(trendValue)}</span>
        ${compareLabel ? `<span class="aho-sla-stat__trend-compare">vs ${escapeHtml(compareLabel)}</span>` : ""}
      </small>
    `;
  } else if (isLoading) {
    trendMarkup = `<span class="aho-sla-skeleton aho-sla-skeleton--trend"></span>`;
  }
  const valueMarkup = isLoading
    ? `<span class="aho-sla-skeleton aho-sla-skeleton--value"></span>`
    : secondary
      ? `
        <span class="aho-sla-stat__value">
          <span class="aho-sla-stat__value-main">${escapeHtml(value)}</span>
          <span class="aho-sla-stat__divider" aria-hidden="true"></span>
          <span class="aho-sla-stat__value-meta">${escapeHtml(secondary)}</span>
        </span>
      `
      : escapeHtml(value);

  const autofit = className === "aho-sla-stat--time" || className === "aho-sla-stat--average"
    ? " data-aho-autofit"
    : "";

  return `
    <article class="aho-sla-stat ${className}">
      <div class="aho-sla-stat__icon" aria-hidden="true">${icon(iconName, { size: 22, strokeWidth: 1.5 })}</div>
      <div class="aho-sla-stat__content">
        <span>${escapeHtml(label)}</span>
        <strong${autofit}>${valueMarkup}</strong>
        ${trendMarkup}
      </div>
      ${sparkMarkup}
    </article>
  `;
}

function buildSparkMarkup(points, className) {
  const linePath = buildSmoothPath(points);
  if (!linePath) return "";
  const gradientId = `aho-office-spark-${className.replace(/^aho-sla-stat--/, "")}`;
  return `
    <div class="aho-sla-stat__chart" aria-hidden="true">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="${linePath} L${points[points.length - 1].x.toFixed(1)} 40 L${points[0].x.toFixed(1)} 40 Z" fill="url(#${gradientId})"/>
        <path d="${linePath}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.6" vector-effect="non-scaling-stroke"/>
      </svg>
    </div>
  `;
}

function buildSparkline(rows, key) {
  if (!Array.isArray(rows) || rows.length < 2) return null;
  const values = rows
    .map((row) => row?.[key])
    .filter((value) => value != null && Number.isFinite(Number(value)))
    .map(Number);
  if (values.length < 2) return null;
  const width = 100;
  const height = 40;
  const padTop = 10;
  const padBottom = 8;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);
  return values.map((value, index) => ({
    x: index * step,
    y: height - padBottom - ((value - min) / span) * (height - padTop - padBottom)
  }));
}

function buildSmoothPath(points) {
  if (!Array.isArray(points) || points.length < 2) return "";
  const clampY = (value) => Math.min(38, Math.max(2, value));
  const tension = 0.18;
  let path = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index - 1] || points[index];
    const start = points[index];
    const end = points[index + 1];
    const next = points[index + 2] || end;
    const control1x = start.x + (end.x - previous.x) * tension;
    const control1y = clampY(start.y + (end.y - previous.y) * tension);
    const control2x = end.x - (next.x - start.x) * tension;
    const control2y = clampY(end.y - (next.y - start.y) * tension);
    path += ` C${control1x.toFixed(1)} ${control1y.toFixed(1)} ${control2x.toFixed(1)} ${control2y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  }
  return path;
}

function renderLoadingTable(state) {
  const monthly = state.months.size > 1;
  return `
    <section class="aho-sla-daily" aria-labelledby="ahoSlaDailyTitle">
      <header class="aho-sla-daily__header">
        <div class="aho-sla-daily__heading">
          <span class="aho-sla-daily__icon" aria-hidden="true">${icon("bar-chart-2", { size: 22, strokeWidth: 1.8 })}</span>
          <div>
            <h2 id="ahoSlaDailyTitle">Memuat rincian ${monthly ? "bulanan" : "harian"}...</h2>
            <p>${monthly ? "Detail per bulan berdasarkan tanggal problem" : "Detail per tanggal problem"}</p>
          </div>
        </div>
      </header>
      <div class="aho-sla-table-wrap">
        <table class="aho-sla-table">
          <thead>
            <tr>
              <th scope="col">${monthly ? "Bulan" : "Tanggal"}</th>
              <th scope="col">Total problem</th>
              <th scope="col">Total waktu</th>
              <th scope="col">Rata-rata waktu</th>
              <th scope="col">${monthly ? "Over 30M" : "Tren waktu"}</th>
            </tr>
          </thead>
          <tbody>
            ${Array.from({ length: 5 }).map(() => `
              <tr>
                <td><span class="aho-sla-skeleton aho-sla-skeleton--cell" style="width: 100px;"></span></td>
                <td><span class="aho-sla-skeleton aho-sla-skeleton--cell" style="width: 60px;"></span></td>
                <td><span class="aho-sla-skeleton aho-sla-skeleton--cell" style="width: 90px;"></span></td>
                <td><span class="aho-sla-skeleton aho-sla-skeleton--cell" style="width: 90px;"></span></td>
                <td><span class="aho-sla-skeleton aho-sla-skeleton--cell" style="width: 120px;"></span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderOfficeDailyTable(summary, state, label) {
  const monthly = summary.groupBy === "month";
  const pageCount = Math.ceil(summary.rows.length / PAGE_SIZE);
  const page = Math.min(Math.max(state.page, 1), Math.max(pageCount, 1));
  const start = (page - 1) * PAGE_SIZE;
  const rows = summary.rows.slice(start, start + PAGE_SIZE);
  const tableTitle = monthly
    ? `Rincian bulanan · ${state.year}`
    : `Rincian harian · ${label}`;
  const unit = monthly ? "bulan" : "tanggal";
  const rangeLabel = summary.rows.length
    ? `Menampilkan ${start + 1}–${Math.min(start + PAGE_SIZE, summary.rows.length)} dari ${summary.rows.length} ${unit}`
    : `Tidak ada ${unit} untuk periode yang dipilih`;

  return `
    <section class="aho-sla-daily" aria-labelledby="ahoSlaDailyTitle">
      <header class="aho-sla-daily__header">
        <div class="aho-sla-daily__heading">
          <span class="aho-sla-daily__icon" aria-hidden="true">${icon("bar-chart-2", { size: 22, strokeWidth: 1.8 })}</span>
          <div>
            <h2 id="ahoSlaDailyTitle">${escapeHtml(tableTitle)}</h2>
            <p>${monthly ? "Detail per bulan berdasarkan tanggal problem" : "Detail per tanggal problem"}</p>
          </div>
        </div>
      </header>

      ${state.months.size ? `
        <div class="aho-sla-table-wrap">
          <table class="aho-sla-table">
            <thead>
              <tr>
                <th scope="col">${monthly ? "Bulan" : "Tanggal"}</th>
                <th scope="col">Total problem</th>
                <th scope="col">Total waktu</th>
                <th scope="col">Rata-rata waktu</th>
                <th scope="col">${monthly ? "Over 30M" : "Tren waktu"}</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((row) => renderOfficeRow(row, summary, state)).join("")}
            </tbody>
          </table>
        </div>
      ` : '<div class="aho-sla-empty">Pilih setidaknya satu bulan untuk melihat rincian.</div>'}

      <footer class="aho-sla-daily__footer">
        <span>${rangeLabel}</span>
        ${pageCount > 1 ? renderPagination(page, pageCount) : ""}
      </footer>
    </section>
  `;
}

function statusBadge(maxMinutes) {
  if (maxMinutes == null || !Number.isFinite(Number(maxMinutes))) return "";
  const value = Number(maxMinutes);
  if (value > 60) return badge("danger", "alert-circle", "SLA AHO lebih dari 1 jam");
  if (value > 30) return badge("warn", "alert", "SLA AHO 30 sampai 60 menit");
  return badge("ok", "check-circle", "SLA AHO 30 menit atau kurang");
}

function badge(modifier, name, label) {
  return `<span class="aho-sla-indicator aho-sla-indicator--${modifier}" role="img" aria-label="${label}">${icon(name, { size: 15, strokeWidth: 2.4 })}</span>`;
}

function renderOfficeRow(row, summary, state) {
  const monthly = row.monthlyRow;
  const trend = summary.maxDailyMinutes > 0
    ? Math.max(0, Math.min(100, (row.totalMinutes / summary.maxDailyMinutes) * 100))
    : 0;
  const expanded = state.expandedKey === row.key;
  const singleProblem = row.problems === 1;
  const dateLabel = monthly ? row.label : formatAhoOfficeDateLabel(row.key);
  const over30Count = Number(row.over30Count) || 0;
  const over30Percent = Number(row.over30Percent) || 0;
  const over30Tone = over30Percent <= 40 ? "ok" : over30Percent <= 60 ? "warn" : "danger";

  return `
    <tr class="${expanded ? "is-expanded" : ""}">
      <td data-label="${monthly ? "Bulan" : "Tanggal"}">
        <button
          class="aho-sla-date-toggle ${singleProblem ? "is-plain" : ""}"
          type="button"
          data-aho-office-tab-details="${escapeHtml(row.key)}"
          data-month="${row.month}"
          data-date-key="${monthly ? "" : escapeHtml(row.key)}"
          data-month-key="${monthly ? escapeHtml(row.key) : ""}"
          aria-expanded="${expanded}"
          aria-controls="ahoOfficeTabDetails-${escapeHtml(row.key)}"
          aria-label="${expanded ? "Sembunyikan" : "Tampilkan"} detail ${formatNumber(row.problems)} problem pada ${escapeHtml(dateLabel)}"
        >
          <span>${escapeHtml(dateLabel)}</span>
          ${!singleProblem ? icon(expanded ? "chevron-up" : "chevron-down", { size: 15 }) : ""}
        </button>
      </td>
      <td data-label="Total problem"><span class="aho-sla-problem-count">${formatNumber(row.problems)}</span></td>
      <td data-label="Total waktu"${row.maxMinutes > 30 ? ' class="text-danger"' : ""}>
        <span class="aho-sla-waktu-cell">
          ${statusBadge(row.maxMinutes)}
          <span class="aho-sla-waktu-value">${formatAhoSlaDuration(row.totalMinutes)}</span>
        </span>
      </td>
      <td data-label="Rata-rata waktu">${formatAhoSlaDuration(row.averageMinutes)}</td>
      ${monthly ? `
      <td class="aho-sla-over30-cell" data-label="Over 30M">
        ${over30Count > 0 ? `
          <span class="aho-sla-over30" role="img" aria-label="${formatNumber(over30Count)} tiket lebih dari 30 menit, ${formatNumber(over30Percent)} persen">
            <strong class="aho-sla-over30__count">${formatNumber(over30Count)}</strong>
            <span class="aho-sla-over30__badge aho-sla-over30__badge--${over30Tone}">${formatNumber(over30Percent)}%</span>
          </span>` : `
          <span class="aho-sla-indicator aho-sla-indicator--ok" role="img" aria-label="Tidak ada tiket lebih dari 30 menit">
            ${icon("check-circle", { size: 15, strokeWidth: 2.4 })}
          </span>`}
      </td>` : `
      <td class="aho-sla-trend-cell" data-label="Tren waktu">
        <span class="aho-sla-trend" role="img" aria-label="Tren total waktu ${formatAhoSlaDuration(row.totalMinutes)}">
          <span class="aho-sla-trend__fill" style="width:${trend.toFixed(1)}%"></span>
        </span>
      </td>`}
    </tr>
    ${renderOfficeDetailsRow(row, expanded, dateLabel, state)}
  `;
}

const DAILY_DETAIL_HEADERS = [
  "No", "No. Problem", "Problem Time", "Sub module",
  "User Name", "Dept", "PIC Problem", "SLA AHO"
];
const MONTHLY_DETAIL_HEADERS = [
  "No", "Total Problem", "Sub module",
  "User Name", "Dept", "PIC Problem", "Avg SLA AHO"
];

function renderOfficeDetailsRow(row, expanded, dateLabel, state) {
  const monthly = row.monthlyRow;
  const headers = monthly ? MONTHLY_DETAIL_HEADERS : DAILY_DETAIL_HEADERS;
  const isCurrent = expanded && state.detailData && state.detailKey;
  const detail = isCurrent ? state.detailData : null;

  return `
    <tr class="aho-sla-details-row ${expanded ? "is-expanded" : "is-collapsed"}">
      <td colspan="5">
        <div class="aho-sla-details-clip">
          <section
            class="aho-sla-details aho-office-tab-details"
            id="ahoOfficeTabDetails-${escapeHtml(row.key)}"
            aria-label="Detail tiket ${escapeHtml(dateLabel)}"
            aria-hidden="${!expanded}"
          >
            <header class="aho-sla-details__header">
              <span class="aho-sla-details__icon">${icon("office", { size: 18 })}</span>
              <div>
                <h3>Detail tiket · ${escapeHtml(dateLabel)}</h3>
                <p>${formatNumber(row.problems)} problem pada ${monthly ? "bulan" : "tanggal"} ini</p>
              </div>
            </header>
            ${detail?.error ? `
              <p class="aho-sla-details__warning" role="alert">
                ${escapeHtml(detail.error)}
                <button class="aho-sla-retry-inline" type="button" data-aho-office-tab-retry data-month="${row.month}" data-date-key="${monthly ? "" : escapeHtml(row.key)}" data-month-key="${monthly ? escapeHtml(row.key) : ""}">Muat ulang</button>
              </p>
            ` : state.detailLoading && expanded ? `
              <div class="aho-sla-details__table-wrap">
                <table class="aho-sla-details__table aho-office-tab-details__table">
                  <thead><tr>${headers.map((label) => `<th scope="col">${label}</th>`).join("")}</tr></thead>
                  <tbody>
                    ${Array.from({ length: 5 }).map(() => `
                      <tr>${headers.map(() => '<td><span class="skeleton aho-sla-skeleton--cell" style="width: 80%;"></span></td>').join("")}</tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            ` : monthly
              ? renderMonthlyDetailBody(detail, headers)
              : renderDailyDetailBody(detail, headers)}
          </section>
        </div>
      </td>
    </tr>
  `;
}

function renderDailyDetailBody(detail, headers) {
  const items = detail && !detail.error ? (detail.items || []) : [];
  return `
    ${detail?.truncated ? `<p class="aho-sla-details__warning">Menampilkan ${formatNumber(items.length)} dari ${formatNumber(detail.total)} data.</p>` : ""}
    <div class="aho-sla-details__table-wrap">
      <table class="aho-sla-details__table aho-office-tab-details__table">
        <thead><tr>${headers.map((label) => `<th scope="col">${label}</th>`).join("")}</tr></thead>
        <tbody>
          ${items.length ? items.map((item, index) => `
            <tr>
              <td data-label="No">${formatNumber(index + 1)}</td>
              <td data-label="No. Problem">${escapeHtml(item.noProblem || "—")}</td>
              <td data-label="Problem Time">${escapeHtml(formatAhoOfficeProblemTime(item.problemTime))}</td>
              <td data-label="Sub module" class="aho-office-details__submodule" data-tooltip="${escapeHtml(item.information || "")}" data-tooltip-variant="gray" aria-label="${escapeHtml([item.subModule, item.information].filter(Boolean).join(": "))}">${escapeHtml(item.subModule || "—")}</td>
              <td data-label="User Name">${escapeHtml(item.userName || "—")}</td>
              <td data-label="Dept">${escapeHtml(item.dept || "—")}</td>
              <td data-label="PIC Problem">${escapeHtml(item.picProblem || "—")}</td>
              <td data-label="SLA AHO"${Number(item.slaAho) > 30 ? ' class="text-danger"' : ""}>${item.slaAho ? escapeHtml(formatAhoSlaDuration(item.slaAho)) : "—"}</td>
            </tr>
          `).join("") : `
            <tr><td colspan="${headers.length}" class="aho-sla-empty">Tidak ada problem pada periode ini.</td></tr>
          `}
        </tbody>
      </table>
    </div>
  `;
}

function renderMonthlyDetailBody(detail, headers) {
  const groups = detail && !detail.error ? (detail.picGroups || []) : [];
  const joinList = (values) => Array.isArray(values) && values.length ? values.join(", ") : "—";
  const singleSubModule = (group) => {
    if (typeof group.subModule === "string" && group.subModule) return group.subModule;
    return Array.isArray(group.subModules) && group.subModules.length ? group.subModules[0] : "—";
  };
  const singleUserName = (group) => {
    if (typeof group.userName === "string" && group.userName) return group.userName;
    return Array.isArray(group.userNames) && group.userNames.length ? group.userNames[0] : "—";
  };
  return `
    <div class="aho-sla-details__table-wrap">
      <table class="aho-sla-details__table aho-office-tab-details__table">
        <thead><tr>${headers.map((label) => `<th scope="col">${label}</th>`).join("")}</tr></thead>
        <tbody>
          ${groups.length ? groups.map((group, index) => `
            <tr>
              <td data-label="No">${formatNumber(index + 1)}</td>
              <td data-label="Total Problem">${formatNumber(group.totalProblems)}</td>
              <td data-label="Sub module">${escapeHtml(singleSubModule(group))}</td>
              <td data-label="User Name">${escapeHtml(singleUserName(group))}</td>
              <td data-label="Dept">${escapeHtml(joinList(group.depts))}</td>
              <td data-label="PIC Problem">${escapeHtml(group.picProblem || "—")}</td>
              <td data-label="Avg SLA AHO">${group.averageMinutes == null ? "—" : escapeHtml(formatAhoSlaDuration(group.averageMinutes))}</td>
            </tr>
          `).join("") : `
            <tr><td colspan="${headers.length}" class="aho-sla-empty">Tidak ada problem pada periode ini.</td></tr>
          `}
        </tbody>
      </table>
    </div>
  `;
}

function renderPagination(currentPage, pageCount) {
  const pages = new Set([1, pageCount]);
  for (let page = Math.max(1, currentPage - 1); page <= Math.min(pageCount, currentPage + 1); page += 1) {
    pages.add(page);
  }
  const sortedPages = Array.from(pages).sort((a, b) => a - b);
  let previousPage = 0;
  const pageButtons = sortedPages.map((page) => {
    const gap = previousPage && page - previousPage > 1
      ? '<span class="aho-sla-pagination__gap" aria-hidden="true">…</span>'
      : "";
    previousPage = page;
    return `${gap}
      <button
        class="aho-sla-pagination__button${page === currentPage ? " is-active" : ""}"
        type="button"
        data-aho-office-tab-page="${page}"
        aria-label="Halaman ${page}"
        aria-current="${page === currentPage ? "page" : "false"}"
      >${page}</button>
    `;
  }).join("");

  return `
    <nav class="aho-sla-pagination" aria-label="Navigasi halaman rincian">
      <button
        class="aho-sla-pagination__button"
        type="button"
        data-aho-office-tab-page="${Math.max(1, currentPage - 1)}"
        aria-label="Halaman sebelumnya"
        ${currentPage === 1 ? "disabled" : ""}
      >${icon("chevron-right", { size: 15, className: "aho-sla-pagination__previous" })}</button>
      ${pageButtons}
      <button
        class="aho-sla-pagination__button"
        type="button"
        data-aho-office-tab-page="${Math.min(pageCount, currentPage + 1)}"
        aria-label="Halaman berikutnya"
        ${currentPage === pageCount ? "disabled" : ""}
      >${icon("chevron-right", { size: 15 })}</button>
    </nav>
  `;
}

function renderErrorState(message) {
  return `
    <div class="aho-sla-error" role="alert">
      <div>
        <strong>Data SLA AHO Office belum dapat ditampilkan</strong>
        <p>${escapeHtml(message)}</p>
      </div>
      <button class="btn btn-secondary btn-sm" type="button" data-aho-office-tab-retry>Muat ulang</button>
    </div>
  `;
}

function formatPercent(value) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const rounded = Math.round(Number(value) * 10) / 10;
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(rounded)}%`;
}

function formatNumber(value) {
  return NUMBER_FORMAT.format(Number(value) || 0);
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
