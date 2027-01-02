import { getSession } from "../auth.js";
import { icon } from "../icons.js";
import { getQueryParam } from "../router.js";
import { renderShell } from "../shell.js";
import { mountAhoOfficeTab } from "./aho-office-tab.js";
import { getAhoOfficeSummaryCache, loadAhoOfficeSummaryCached } from "../aho-office-cache.js";
import { getOfficeKpiFromSummaries, renderKpiCombinedCard } from "../aho-kpi.js";
import { bindAhoStatAutofit } from "../aho-stat-fit.js";
import {
  getAhoSlaStoreSummaryCache,
  loadAhoSlaStoreSummaryCached
} from "../aho-sla-cache.js";
import {
  formatAhoSlaDate,
  formatAhoSlaDateTime,
  formatAhoSlaDuration,
  getAhoSlaMonths
} from "../aho-sla-data.js";

const PAGE_SIZE = 15;
const AHO_TABS = [
  { key: "store", label: "Store", icon: "store" },
  { key: "office", label: "Office", icon: "office" }
];

export function renderAhoSummaryPage(container, routeInfo) {
  const session = getSession();
  if (!session) return;

  const requestedTab = getQueryParam("tab");
  let activeTab = AHO_TABS.some((tab) => tab.key === requestedTab) ? requestedTab : "store";

  const now = new Date();
  const state = {
    year: now.getFullYear(),
    months: new Set([now.getMonth() + 1]),
    periodOpen: false,
    expandedDate: "",
    page: 1,
    summary: null,
    previous: null,
    groupBy: "day",
    availableYears: [now.getFullYear()],
    loading: true,
    error: ""
  };

  const filterKey = () => {
    const months = Array.from(state.months).sort((a, b) => a - b).join(",");
    return `${state.year}|${months}`;
  };

  renderShell(container, {
    activeKey: routeInfo.key,
    pageTitle: "AHO",
    contentHtml: `
      <div class="aho-sla-page" data-aho-sla-page>
          ${renderTabBar(activeTab)}
          <div class="aho-sla-tab-panel" data-aho-store-panel role="tabpanel" aria-label="Store" ${activeTab === "store" ? "" : "hidden"}>
            ${renderStoreTabContent(state, getOfficeKpiFromSummaries(getAhoOfficeSummaryCache(session), state.year, state.months))}
          </div>
        <div class="aho-sla-tab-panel" data-aho-office-panel role="tabpanel" aria-label="Office" ${activeTab === "office" ? "" : "hidden"}>
          <div class="aho-sla-page" data-aho-office-tab-root></div>
        </div>
      </div>
    `
  });

  const page = container.querySelector("[data-aho-sla-page]");
  if (!page) return;
  const storePanel = page.querySelector("[data-aho-store-panel]");
  const officePanel = page.querySelector("[data-aho-office-panel]");
  const storeFit = storePanel ? bindAhoStatAutofit(storePanel) : { fit() {}, dispose() {} };
  let officeMounted = false;
  let outsidePeriodClick = null;

  const render = () => {
    if (!container.contains(page)) return;
    const officePercent = getOfficeKpiFromSummaries(getAhoOfficeSummaryCache(session), state.year, state.months);
    if (storePanel) {
      storePanel.innerHTML = renderStoreTabContent(state, officePercent);
      storeFit.fit();
    }
  };

  const ensureOfficeMounted = () => {
    if (officeMounted) return;
    const officeRoot = page.querySelector("[data-aho-office-tab-root]");
    if (!officeRoot) return;
    officeMounted = true;
    mountAhoOfficeTab(officeRoot, session);
  };

  const switchTab = (nextTab, updateHash = true) => {
    if (!AHO_TABS.some((tab) => tab.key === nextTab)) return;
    if (nextTab === "office") ensureOfficeMounted();
    if (nextTab !== "store") closePeriod();
    activeTab = nextTab;
    page.querySelectorAll("[data-aho-tab]").forEach((link) => {
      const isActive = link.getAttribute("data-aho-tab") === activeTab;
      link.classList.toggle("is-active", isActive);
      link.setAttribute("aria-selected", String(isActive));
      if (isActive) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (storePanel) storePanel.hidden = activeTab !== "store";
    if (officePanel) officePanel.hidden = activeTab !== "office";
    if (activeTab === "store" && !state.summary && !state.error && !state.loading) loadData();
    if (updateHash) {
      const targetHash = `#/aho?tab=${activeTab}`;
      if (window.location.hash !== targetHash) {
        history.replaceState(null, "", targetHash);
      }
    }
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
    outsidePeriodClick = (outsideEvent) => {
      const outsideTarget = outsideEvent.target;
      if (outsideTarget instanceof Element && outsideTarget.closest("[data-aho-period]")) return;
      closePeriod();
      render();
    };
    document.addEventListener("click", outsidePeriodClick);
  };

  let monthDrag = null;
  let monthPointerHandled = false;
  let lastMonthAnchor = Array.from(state.months)[0] || now.getMonth() + 1;

  const paintMonthSelection = (months) => {
    const selected = new Set(months);
    page.querySelectorAll("[data-aho-month]").forEach((button) => {
      const value = Number(button.getAttribute("data-aho-month"));
      const isSelected = selected.has(value);
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });
    const label = page.querySelector("[data-aho-month-selection]");
    if (label) label.textContent = periodLabel(state, months);
  };

  const monthRange = (start, end) => {
    const from = Math.min(start, end);
    const to = Math.max(start, end);
    return getAhoSlaMonths()
      .map((month) => month.value)
      .filter((month) => month >= from && month <= to);
  };

  const commitMonthSelection = (months) => {
    const selected = months.length ? months : Array.from(state.months);
    closePeriod();
    state.months = new Set(selected);
    state.page = 1;
    state.expandedDate = "";
    loadData();
    page.querySelector("[data-aho-period-toggle]")?.focus();
  };

  page.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const tabLink = target?.closest("[data-aho-tab]");
    if (tabLink) {
      event.preventDefault();
      switchTab(tabLink.getAttribute("data-aho-tab"));
      return;
    }
    const periodToggle = target?.closest("[data-aho-period-toggle]");
    const monthButton = target?.closest("[data-aho-month]");
    const detailToggle = target?.closest("[data-aho-details]");
    const pageButton = target?.closest("[data-aho-page]");
    const retryButton = target?.closest("[data-aho-retry]");
    const clickedOutsidePeriod = state.periodOpen && !target?.closest("[data-aho-period]");

    if (clickedOutsidePeriod) closePeriod();

    if (periodToggle) {
      if (state.periodOpen) closePeriod();
      else openPeriod();
      render();
      page.querySelector("[data-aho-period-toggle]")?.focus();
      return;
    }

    if (detailToggle) {
      const dateKey = detailToggle.getAttribute("data-aho-details");
      const willExpand = state.expandedDate !== dateKey;
      state.expandedDate = willExpand ? dateKey : "";

      // Smooth DOM-only toggle without full page re-render
      const buttonRow = detailToggle.closest("tr");
      const detailsRow = buttonRow?.nextElementSibling;
      const allRows = page.querySelectorAll(".aho-sla-table tbody tr.aho-sla-details-row");
      const allButtons = page.querySelectorAll("[data-aho-details]");

      allRows.forEach((row) => {
        row.classList.remove("is-expanded");
        const svg = row.previousElementSibling?.querySelector(".aho-sla-date-toggle svg");
        if (svg) svg.style.transform = "";
      });
      allButtons.forEach((btn) => btn.setAttribute("aria-expanded", "false"));

      if (willExpand && detailsRow && detailsRow.classList.contains("aho-sla-details-row")) {
        detailToggle.setAttribute("aria-expanded", "true");
        const svg = detailToggle.querySelector("svg");
        if (svg) svg.style.transform = "rotate(180deg)";

        detailsRow.classList.add("is-expanded");
      }

      detailToggle.focus();
      return;
    }

    if (monthButton) {
      if (monthPointerHandled) return;
      const month = Number(monthButton.getAttribute("data-aho-month"));
      const months = event.shiftKey ? monthRange(lastMonthAnchor, month) : [month];
      lastMonthAnchor = month;
      commitMonthSelection(months);
      return;
    }

    if (pageButton) {
      state.page = Number(pageButton.getAttribute("data-aho-page")) || 1;
      state.expandedDate = "";
      render();
      return;
    }

    if (retryButton) {
      loadData(true);
      return;
    }

    if (clickedOutsidePeriod) render();
  });

  const onMonthPointerMove = (event) => {
    if (!monthDrag) return;
    const fromTarget = event.target instanceof Element
      ? event.target.closest("[data-aho-month]")
      : null;
    const fromPoint = typeof document.elementFromPoint === "function"
      ? document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-aho-month]")
      : null;
    const button = fromTarget || fromPoint;
    if (!button) return;
    const month = Number(button.getAttribute("data-aho-month"));
    monthDrag.months = monthRange(monthDrag.start, month);
    paintMonthSelection(monthDrag.months);
  };

  page.addEventListener("pointerdown", (event) => {
    const button = event.target instanceof Element
      ? event.target.closest("[data-aho-month]")
      : null;
    if (!button) return;
    const month = Number(button.getAttribute("data-aho-month"));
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

  page.addEventListener("change", (event) => {
    const target = event.target instanceof HTMLSelectElement ? event.target : null;
    if (!target || !target.matches("[data-aho-year]")) return;
    state.year = Number(target.value);
    state.page = 1;
    state.expandedDate = "";
    loadData();
    page.querySelector("[data-aho-year]")?.focus();
  });

  page.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !state.periodOpen) return;
    closePeriod();
    render();
    page.querySelector("[data-aho-period-toggle]")?.focus();
  });

  render();
  if (activeTab === "office") ensureOfficeMounted();
  else {
    loadData();
    loadAhoOfficeSummaryCached(session)
      .then((result) => {
        if (activeTab === "store" && result?.success) render();
      })
      .catch(() => {});
  }

  function applySummary(data) {
    state.summary = data?.summary || null;
    state.previous = data?.previous || null;
    state.groupBy = data?.groupBy || data?.summary?.groupBy || "day";
    if (Array.isArray(data?.availableYears) && data.availableYears.length) {
      state.availableYears = data.availableYears;
    }
    state.loading = false;
    state.error = "";
  }

  function loadData(forceRefresh = false) {
    const requestKey = filterKey();
    const cached = forceRefresh
      ? null
      : getAhoSlaStoreSummaryCache(session, state.year, state.months);

    if (cached) {
      applySummary(cached);
      render();
      return;
    }

    state.loading = true;
    state.error = "";
    state.summary = null;
    state.previous = null;
    render();

    const months = Array.from(state.months).sort((a, b) => a - b);
    loadAhoSlaStoreSummaryCached(session, { year: state.year, months, forceRefresh })
      .then((result) => {
        if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
        if (filterKey() !== requestKey) return;
        if (!result?.success || !result.data?.summary) {
          state.error = result?.message || "Data SLA AHO Store gagal dimuat.";
          state.summary = null;
          state.previous = null;
          return;
        }
        applySummary(result.data);
      })
      .catch((error) => {
        if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
        if (filterKey() !== requestKey) return;
        state.error = error.message || "Data SLA AHO Store gagal dimuat.";
        state.summary = null;
        state.previous = null;
        console.error("[aho-summary.js] Data SLA AHO Store gagal dimuat:", error);
      })
      .finally(() => {
        if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
        if (filterKey() !== requestKey) return;
        state.loading = false;
        render();
      });
  }
}

function renderTabBar(activeTab) {
  return `
    <nav class="aho-tabs" role="tablist" aria-label="Lingkup AHO">
      ${AHO_TABS.map((tab) => {
        const isActive = tab.key === activeTab;
        return `
          <a
            href="#/aho?tab=${tab.key}"
            class="aho-tab${isActive ? " is-active" : ""}"
            data-aho-tab="${tab.key}"
            role="tab"
            aria-selected="${isActive}"
            ${isActive ? 'aria-current="page"' : ""}
          >
            <span class="aho-tab__icon" aria-hidden="true">${icon(tab.icon, { size: 17 })}</span>
            <span>${escapeHtml(tab.label)}</span>
          </a>
        `;
      }).join("")}
    </nav>
  `;
}

function renderStoreTabContent(state, officePercent) {
  const months = getAhoSlaMonths();
  const selectedMonths = Array.from(state.months).sort((a, b) => a - b);
  const years = Array.isArray(state.availableYears) && state.availableYears.length
    ? state.availableYears
    : [new Date().getFullYear()];
  const summary = state.summary && !state.error ? state.summary : null;
  const monthLabel = selectedMonths.length === 12
    ? "Semua bulan"
    : selectedMonths.length
      ? selectedMonths.map((value) => months[value - 1].label).join(", ")
      : "Belum ada bulan dipilih";

  return `
    <header class="aho-sla-header">
      <div class="aho-sla-header__title">
        <div class="aho-sla-header__icon" aria-hidden="true">${icon("store", { size: 24, strokeWidth: 1.5 })}</div>
        <div>
          <h1 style="text-transform: uppercase;">SLA AHO Store</h1>
          <span>Ringkasan SLA AHO berdasarkan tanggal problem.</span>
        </div>
      </div>
      ${renderPeriodPicker(state, years, months)}
    </header>

    <section class="aho-sla-stats" aria-label="Ringkasan SLA AHO Store">
      ${(() => {
        let probTrend = null;
        let timeTrend = null;
        let avgTrend = null;
        const sparkSource = summary ? summary.rows : null;

        if (selectedMonths.length === 1 && state.previous) {
          const prevLabel = state.previous.label;
          probTrend = getTrendInfo(summary?.totalProblems, state.previous.totalProblems, prevLabel);
          timeTrend = getTrendInfo(summary?.totalMinutes, state.previous.totalMinutes, prevLabel);
          avgTrend = getTrendInfo(summary?.averageMinutes, state.previous.averageMinutes, prevLabel);
        }

        const secondary = summary && summary.averageMinutes != null && summary.kpiPercent != null
          ? formatPercent(summary.kpiPercent)
          : null;

        const storePercent = summary && summary.averageMinutes != null && summary.kpiPercent != null
          ? Number(summary.kpiPercent)
          : null;
        return `
          ${renderStatCard("file-warning", "Total problem", summary ? formatNumber(summary.totalProblems) : "—", "aho-sla-stat--problems", buildSparkline(sparkSource, "problems"), probTrend, state.loading)}
          ${renderStatCard("timer", "Total waktu penyelesaian", summary ? formatAhoSlaDuration(summary.totalMinutes) : "—", "aho-sla-stat--time", buildSparkline(sparkSource, "totalMinutes"), timeTrend, state.loading)}
          ${renderStatCard("gauge", "Rata-rata per problem", summary ? formatAhoSlaDuration(summary.averageMinutes) : "—", "aho-sla-stat--average", buildSparkline(sparkSource, "averageMinutes"), avgTrend, state.loading, secondary)}
          ${renderKpiCombinedCard({ activeTab: "store", primaryPercent: storePercent, secondaryPercent: officePercent, loading: state.loading })}
        `;
      })()}
    </section>

    ${state.error ? renderErrorState(state.error) : ""}
    ${state.loading ? renderLoadingState() : ""}
    ${summary && !state.loading && !state.error ? renderDailyTable(summary, state, monthLabel) : state.loading ? `
      <section class="aho-sla-daily" aria-labelledby="ahoSlaDailyTitle">
        <header class="aho-sla-daily__header">
          <div class="aho-sla-daily__heading">
            <span class="aho-sla-daily__icon" aria-hidden="true">${icon("bar-chart-2", { size: 22, strokeWidth: 1.8 })}</span>
            <div>
              <h2 id="ahoSlaDailyTitle">Memuat rincian ${state.months.size > 1 ? "bulanan" : "harian"}...</h2>
              <p>${state.months.size > 1 ? "Detail per bulan berdasarkan tanggal problem" : "Detail per tanggal problem"}</p>
            </div>
          </div>
        </header>
        <div class="aho-sla-table-wrap">
          <table class="aho-sla-table">
            <thead>
              <tr>
                <th scope="col">${state.months.size > 1 ? "Bulan" : "Tanggal"}</th>
                <th scope="col">Total problem</th>
                <th scope="col">Total waktu</th>
                <th scope="col">Rata-rata waktu</th>
                <th scope="col">${state.months.size > 1 ? "Over 30M" : "Tren waktu"}</th>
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
    ` : ""}
  `;
}

function periodLabel(state, months = Array.from(state.months).sort((a, b) => a - b)) {
  if (!months.length) return `— ${state.year}`;
  if (months.length === 1) return `${getAhoSlaMonths()[months[0] - 1].label} ${state.year}`;
  if (months.length === 12) return `Semua bulan · ${state.year}`;
  return `${months.length} bulan · ${state.year}`;
}

function renderPeriodPicker(state, years, months) {
  const label = periodLabel(state);

  return `
    <div class="aho-sla-period" data-aho-period>
      <button
        class="aho-sla-period__trigger"
        type="button"
        data-aho-period-toggle
        aria-expanded="${state.periodOpen}"
        aria-haspopup="dialog"
        aria-controls="ahoSlaPeriodPanel"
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
        id="ahoSlaPeriodPanel"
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
          <select data-aho-year aria-label="Pilih tahun">
            ${years.map((year) => `
              <option value="${year}"${year === state.year ? " selected" : ""}>${year}</option>
            `).join("")}
          </select>
        </label>
        <div class="aho-sla-months" role="group" aria-label="Pilih bulan">
          ${months.map((month) => {
            const selected = state.months.has(month.value);
            return `
              <button
                class="aho-sla-month${selected ? " is-selected" : ""}"
                type="button"
                data-aho-month="${month.value}"
                aria-pressed="${selected}"
              >${month.label}</button>
            `;
          }).join("")}
        </div>
        <p class="aho-sla-period__selection" data-aho-month-selection aria-live="polite">
          ${escapeHtml(label)}
        </p>
      </div>
    </div>
  `;
}

function renderStatCard(iconName, label, value, className, sparkPoints, trend, isLoading = false, secondary = null) {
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
  
  const gradientId = `aho-spark-${className.replace(/^aho-sla-stat--/, "")}`;
  const linePath = !isLoading ? buildSmoothPath(sparkPoints) : "";
  const sparkMarkup = linePath
    ? `
      <div class="aho-sla-stat__chart" aria-hidden="true">
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" focusable="false">
          <defs>
            <linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="currentColor" stop-opacity="0.24"/>
              <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <path d="${linePath} L${sparkPoints[sparkPoints.length - 1].x.toFixed(1)} 40 L${sparkPoints[0].x.toFixed(1)} 40 Z" fill="url(#${gradientId})"/>
          <path d="${linePath}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.6" vector-effect="non-scaling-stroke"/>
        </svg>
      </div>
    `
    : "";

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

function formatPercent(value) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const rounded = Math.round(Number(value) * 10) / 10;
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(rounded)}%`;
}

function getTrendInfo(current, previous, monthLabel) {
  if (current == null || previous == null) return { text: "", type: "muted" };
  const diff = current - previous;
  if (Math.abs(diff) < 1e-9) return { text: `Sama dgn ${monthLabel}`, type: "flat" };
  const percent = Math.abs((diff / (previous || 1)) * 100);
  const formatted = percent >= 100 ? Math.round(percent) : Math.round(percent * 10) / 10;
  return { 
    text: `${diff > 0 ? "↑" : "↓"} ${formatted}% vs ${monthLabel}`, 
    type: diff > 0 ? "up" : "down" 
  };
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
    y: height - padBottom - ((value - min) / span) * (height - padTop - padBottom),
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

function renderLoadingState() {
  return "";
}

function renderErrorState(message) {
  return `
    <div class="aho-sla-error" role="alert">
      <div>
        <strong>Data SLA belum dapat ditampilkan</strong>
        <p>${escapeHtml(message)}</p>
      </div>
      <button class="btn btn-secondary btn-sm" type="button" data-aho-retry>Muat ulang</button>
    </div>
  `;
}

function renderDailyTable(summary, state, monthLabel) {
  const monthly = summary.groupBy === "month";
  const pageCount = Math.ceil(summary.rows.length / PAGE_SIZE);
  const page = Math.min(Math.max(state.page, 1), Math.max(pageCount, 1));
  const start = (page - 1) * PAGE_SIZE;
  const rows = summary.rows.slice(start, start + PAGE_SIZE);
  const tableTitle = monthly
    ? `Rincian bulanan · ${state.year}`
    : state.months.size === 1
      ? `Rincian harian · ${monthLabel} ${state.year}`
      : `Rincian harian · ${state.year}`;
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
              ${rows.map((row) => renderDailyRow(row, summary.maxDailyMinutes, state.expandedDate, monthly)).join("")}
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

function renderAhoSlaStatusBadge(detailItems) {
  const durations = (detailItems || [])
    .map(item => Number(item.durationMinutes))
    .filter(value => Number.isFinite(value));
  if (!durations.length) return "";

  const max = Math.max(...durations);
  let modifier = "ok";
  let name = "check-circle";
  let label = "SLA AHO 30 menit atau kurang";
  if (max > 60) {
    modifier = "danger";
    name = "alert-circle";
    label = "SLA AHO lebih dari 1 jam";
  } else if (max > 30) {
    modifier = "warn";
    name = "alert";
    label = "SLA AHO 30 sampai 60 menit";
  }

  return `<span class="aho-sla-indicator aho-sla-indicator--${modifier}" role="img" aria-label="${label}">${icon(name, { size: 15, strokeWidth: 2.4 })}</span>`;
}

function renderDailyRow(row, maxDailyMinutes, expandedDate, monthly = false) {
  const trend = maxDailyMinutes > 0
    ? Math.max(0, Math.min(100, (row.totalMinutes / maxDailyMinutes) * 100))
    : 0;
  const expandable = true;
  const expanded = expandedDate === row.key;
  const singleProblem = row.problems === 1;
  const hasLongDuration = row.detailItems?.some(item => item.durationMinutes != null && item.durationMinutes > 30);
  const dateLabel = monthly && row.label ? row.label : formatAhoSlaDate(row.date);
  const over30Count = Number(row.over30Count) || 0;
  const over30Percent = Number(row.over30Percent) || 0;
  const over30Tone = over30Percent <= 40 ? "ok" : over30Percent <= 60 ? "warn" : "danger";

  return `
    <tr class="${expanded ? "is-expanded" : ""}">
      <td data-label="${monthly ? "Bulan" : "Tanggal"}">
        <button
          class="aho-sla-date-toggle ${singleProblem ? "is-plain" : ""}"
          type="button"
          data-aho-details="${row.key}"
          aria-expanded="${expanded}"
          aria-controls="ahoSlaDetails-${row.key}"
          aria-label="${expanded ? "Sembunyikan" : "Tampilkan"} detail ${formatNumber(row.problems)} problem pada ${escapeHtml(dateLabel)}"
        >
          <span>${escapeHtml(dateLabel)}</span>
          ${!singleProblem ? icon(expanded ? "chevron-up" : "chevron-down", { size: 15 }) : ""}
        </button>
      </td>
      <td data-label="Total problem"><span class="aho-sla-problem-count">${formatNumber(row.problems)}</span></td>
      <td data-label="Total waktu"${hasLongDuration ? ' class="text-danger"' : ''}>
        <span class="aho-sla-waktu-cell">
          ${renderAhoSlaStatusBadge(row.detailItems)}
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
    ${renderDetailsRow(row, expanded, dateLabel, monthly)}
  `;
}

function renderDetailsRow(row, expanded, dateLabel = formatAhoSlaDate(row.date), monthly = row.month != null) {
  const missingFields = row.missingDetailFields || [];
  const details = row.detailItems || [];
  const headers = [
    ["_no", "No"],
    ["noProblem", "No. Problem"],
    ["_problemDate", "Tanggal Problem"],
    ["storeCode", "Kode Toko"],
    ["storeName", "Nama Toko"],
    ["responsible", "Nama Penanggung"],
    ["issue", "Masalah"],
    ["faktorProblem", "Faktor Problem"],
    ["durationMinutes", "SLA AHO"]
  ];

  return `
    <tr class="aho-sla-details-row ${expanded ? "is-expanded" : "is-collapsed"}">
      <td colspan="5">
        <div class="aho-sla-details-clip">
          <section
            class="aho-sla-details"
            id="ahoSlaDetails-${row.key}"
            aria-label="Detail tiket ${escapeHtml(dateLabel)}"
            aria-hidden="${!expanded}"
          >
            <header class="aho-sla-details__header">
              <span class="aho-sla-details__icon">${icon("store", { size: 18 })}</span>
              <div>
                <h3>Detail tiket · ${escapeHtml(dateLabel)}</h3>
                <p>${formatNumber(row.problems)} problem pada ${row.month != null ? "bulan" : "tanggal"} ini</p>
              </div>
            </header>
            ${missingFields.length ? `
              <p class="aho-sla-details__warning" role="alert">
                Kolom tidak ditemukan pada respons data: ${escapeHtml(missingFields.join(", "))}.
              </p>
            ` : ""}
            <div class="aho-sla-details__table-wrap">
              <table class="aho-sla-details__table${monthly ? " aho-sla-details__table--monthly" : ""}">
                <thead>
                  <tr>${headers.map(([, label]) => `<th scope="col">${label}</th>`).join("")}</tr>
                </thead>
                <tbody>
                  ${details.map((item, index) => `
                    <tr>
                      ${headers.map(([key, label]) => {
                        let value = "";
                        if (key === "_no") value = formatNumber(index + 1);
                        else if (key === "_problemDate") value = formatAhoSlaDateTime(item.problemDate || item.date || row.date, item.problemHour, item.problemMinute);
                        else if (key === "durationMinutes") value = formatAhoSlaDuration(item[key]);
                        else value = item[key] || "—";
                        
                        const isIssue = key === "issue";
                        const isDuration = key === "durationMinutes";
                        const isLong = isDuration && item[key] > 30;
                        const displayValue = isIssue ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : value;
                        
                        return `<td data-label="${label}" data-field="${key}" class="${isLong ? 'text-danger' : ''}">
                          ${isIssue ? `
                            <div class="mpc-kav-marquee" onmouseenter="this.querySelector('.mpc-kav-marquee__text').classList.add('is-scrolling')" onmouseleave="this.querySelector('.mpc-kav-marquee__text').classList.remove('is-scrolling')">
                              <span class="mpc-kav-marquee__text">${escapeHtml(displayValue)}</span>
                            </div>
                          ` : escapeHtml(displayValue)}
                        </td>`;
                      }).join("")}
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </td>
    </tr>
  `;
}

function renderPagination(currentPage, pageCount) {
  const pages = new Set([1, pageCount]);
  for (let page = Math.max(1, currentPage - 1); page <= Math.min(pageCount, currentPage + 1); page++) {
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
        data-aho-page="${page}"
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
        data-aho-page="${Math.max(1, currentPage - 1)}"
        aria-label="Halaman sebelumnya"
        ${currentPage === 1 ? "disabled" : ""}
      >${icon("chevron-right", { size: 15, className: "aho-sla-pagination__previous" })}</button>
      ${pageButtons}
      <button
        class="aho-sla-pagination__button"
        type="button"
        data-aho-page="${Math.min(pageCount, currentPage + 1)}"
        aria-label="Halaman berikutnya"
        ${currentPage === pageCount ? "disabled" : ""}
      >${icon("chevron-right", { size: 15 })}</button>
    </nav>
  `;
}

function formatNumber(value) {
  return new Intl.NumberFormat("id-ID").format(Number(value) || 0);
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value == null ? "" : String(value);
  return div.innerHTML;
}
