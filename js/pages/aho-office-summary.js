import { getSession } from "../auth.js";
import {
  getAhoOfficeDetailsCache,
  getAhoOfficeSummaryCache,
  loadAhoOfficeDetailsCached,
  loadAhoOfficeSummaryCached
} from "../aho-office-cache.js";
import { icon } from "../icons.js";
import { renderShell } from "../shell.js";
import {
  formatAhoOfficeDateLabel,
  formatAhoOfficeMonth,
  formatAhoOfficeProblemTime
} from "../aho-office-data.js";

const OFFICE_ROLES = new Set(["ADMIN", "IT_OFFICE"]);
const ACTIVITY_PAGE_SIZE = 15;
const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: index + 1,
  label: formatAhoOfficeMonth(index + 1)
}));
const NUMBER_FORMAT = new Intl.NumberFormat("id-ID");
const PERCENT_FORMAT = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function renderAhoOfficeSummaryPage(container, routeInfo) {
  const session = getSession();
  if (!session) return;

  if (!OFFICE_ROLES.has(session.role)) {
    renderShell(container, {
      activeKey: routeInfo.key,
      pageTitle: "SLA AHO Office",
      contentHtml: `
        <section class="aho-office-access" role="status">
          <div class="aho-office-access__icon">${icon("lock", { size: 22 })}</div>
          <div>
            <h2>Akses data terbatas</h2>
            <p>Dashboard SLA AHO Office hanya tersedia untuk ADMIN dan IT_OFFICE.</p>
          </div>
        </section>
      `
    });
    return;
  }

  const now = new Date();
  const state = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    expandedDate: "",
    summaryData: null,
    periods: [],
    activityPage: 1,
    detailData: null,
    detailLoading: false,
    detailRefreshing: false,
    detailError: "",
    detailRefreshError: "",
    hasLoaded: false,
    loading: true,
    refreshing: false,
    periodOpen: false,
    error: "",
    refreshError: ""
  };

  renderShell(container, {
    activeKey: routeInfo.key,
    pageTitle: "SLA AHO Office",
    contentHtml: '<div class="aho-office-page" data-aho-office-page></div>'
  });

  const page = container.querySelector("[data-aho-office-page]");
  if (!page) return;

  const render = () => {
    if (!container.contains(page)) return;
    page.innerHTML = renderDashboard(state);
  };

  let outsidePeriodClick = null;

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
      const target = event.target;
      const eventPath = typeof event.composedPath === "function" ? event.composedPath() : [];
      const insidePicker = eventPath.some(
        (node) => node instanceof Element && node.matches("[data-aho-office-period]")
      );
      if (insidePicker || (target instanceof Element && target.closest("[data-aho-office-period]"))) return;
      closePeriod();
      render();
    };
    document.addEventListener("click", outsidePeriodClick);
  };

  const DETAIL_LIMIT = 100;

  const clearExpandedDate = () => {
    state.expandedDate = "";
    state.detailData = null;
    state.detailLoading = false;
    state.detailRefreshing = false;
    state.detailError = "";
    state.detailRefreshError = "";
  };

  const getDetailQuery = (dateKey = state.expandedDate) => ({
    year: state.year,
    month: state.month,
    dateKey,
    page: 1,
    limit: DETAIL_LIMIT
  });

  const loadDetails = async (forceRefresh = false) => {
    if (!state.expandedDate) return;
    const query = getDetailQuery();
    const requestKey = `${query.year}|${query.month}|${query.dateKey}`;
    const hasExistingData = Boolean(
      state.detailData && state.detailData.dateKey === query.dateKey
    );
    state.detailLoading = !hasExistingData;
    state.detailRefreshing = hasExistingData;
    state.detailError = "";
    state.detailRefreshError = "";
    render();

    try {
      const result = await loadAhoOfficeDetailsCached(session, query, { forceRefresh });
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      if (`${state.year}|${state.month}|${state.expandedDate}` !== requestKey) return;
      if (!result?.success) {
        throw new Error(result?.message || "Detail AHO Office gagal dimuat.");
      }
      state.detailData = result.data;
    } catch (error) {
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      if (`${state.year}|${state.month}|${state.expandedDate}` !== requestKey) return;
      const message = error.message || "Detail AHO Office gagal dimuat.";
      if (hasExistingData) state.detailRefreshError = message;
      else state.detailError = message;
      console.error("[aho-office-summary.js] Detail AHO Office gagal dimuat:", error);
    } finally {
      if (
        getSession()?.sessionToken === session.sessionToken &&
        container.contains(page) &&
        `${state.year}|${state.month}|${state.expandedDate}` === requestKey
      ) {
        state.detailLoading = false;
        state.detailRefreshing = false;
        render();
      }
    }
  };

  const toggleDateDetails = (dateKey) => {
    const willExpand = state.expandedDate !== dateKey;
    if (!willExpand) {
      clearExpandedDate();
      render();
      page.querySelector(`[data-aho-office-details="${dateKey}"]`)?.focus();
      return;
    }

    state.expandedDate = dateKey;
    state.detailData = getAhoOfficeDetailsCache(session, getDetailQuery(dateKey));
    state.detailLoading = !state.detailData;
    state.detailRefreshing = Boolean(state.detailData);
    state.detailError = "";
    state.detailRefreshError = "";
    render();
    loadDetails(Boolean(state.detailData));
    page.querySelector(`[data-aho-office-details="${dateKey}"]`)?.focus();
  };

  const loadSummary = async (forceRefresh = false) => {
    const hasExistingData = state.hasLoaded;
    state.loading = !hasExistingData;
    state.refreshing = hasExistingData;
    state.error = "";
    state.refreshError = "";
    render();

    try {
      const result = await loadAhoOfficeSummaryCached(session, { forceRefresh });
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      if (!result?.success) {
        throw new Error(result?.message || "Data SLA AHO Office tidak tersedia.");
      }
      applySummary(result.data || {});
    } catch (error) {
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      const message = error.message || "Data SLA AHO Office gagal dimuat.";
      if (hasExistingData) state.refreshError = message;
      else state.error = message;
      console.error("[aho-office-summary.js] Ringkasan SLA AHO Office gagal dimuat:", error);
    } finally {
      if (getSession()?.sessionToken === session.sessionToken && container.contains(page)) {
        state.loading = false;
        state.refreshing = false;
        render();
      }
    }
  };

  const applySummary = (data) => {
    if (!Array.isArray(data?.periods) || !Array.isArray(data?.summaries)) {
      throw new Error("Respons ringkasan AHO Office tidak valid.");
    }
    state.summaryData = data;
    state.periods = data.periods;
    state.hasLoaded = true;
    state.loading = false;
    state.refreshing = false;
    state.error = "";
    state.refreshError = "";
    const currentSummary = getSelectedSummary(state);
    if (
      state.expandedDate &&
      !currentSummary.rows.some((row) => row.dateKey === state.expandedDate)
    ) {
      clearExpandedDate();
    }
  };

  page.addEventListener("change", (event) => {
    const target = event.target instanceof HTMLSelectElement ? event.target : null;
    if (!target || !target.matches("[data-aho-office-year]")) return;

    state.year = Number(target.value);
    const monthsForYear = state.periods
      .filter((period) => period.year === state.year)
      .map((period) => period.month);
    if (!monthsForYear.includes(state.month) && monthsForYear.length) {
      state.month = monthsForYear[monthsForYear.length - 1];
    }
    state.activityPage = 1;
    clearExpandedDate();
    render();
    page.querySelector("[data-aho-office-year]")?.focus();
  });

  page.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const periodToggle = target?.closest("[data-aho-office-period-toggle]");
    const monthButton = target?.closest("[data-aho-office-month]");
    const detailToggle = target?.closest("[data-aho-office-details]");
    const activityPageButton = target?.closest("[data-aho-office-activity-page]");
    const refreshButton = target?.closest("[data-aho-office-refresh]");
    const retryDetailsButton = target?.closest("[data-aho-office-retry-details]");

    if (periodToggle) {
      if (state.periodOpen) closePeriod();
      else openPeriod();
      render();
      page.querySelector("[data-aho-office-period-toggle]")?.focus();
      return;
    }

    if (monthButton && !monthButton.disabled) {
      state.month = Number(monthButton.getAttribute("data-aho-office-month"));
      state.activityPage = 1;
      clearExpandedDate();
      closePeriod();
      render();
      page.querySelector("[data-aho-office-period-toggle]")?.focus();
      return;
    }

    if (detailToggle) {
      toggleDateDetails(detailToggle.getAttribute("data-aho-office-details") || "");
      return;
    }

    if (activityPageButton && !activityPageButton.disabled) {
      state.activityPage = Number(activityPageButton.getAttribute("data-aho-office-activity-page"));
      clearExpandedDate();
      render();
      page.querySelector("[data-aho-office-activity-page].is-active")?.focus();
      return;
    }

    if (retryDetailsButton) {
      loadDetails(true);
      return;
    }

    if (refreshButton && !state.loading && !state.refreshing) {
      refreshData();
    }
  });

  page.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !state.periodOpen) return;
    closePeriod();
    render();
    page.querySelector("[data-aho-office-period-toggle]")?.focus();
  });

  const cachedData = getAhoOfficeSummaryCache(session);
  if (cachedData) applySummary(cachedData);
  render();
  if (state.hasLoaded) loadSummary(true);
  else loadSummary();

  async function refreshData() {
    await loadSummary(true);
    if (state.expandedDate) await loadDetails(true);
  }
}

function renderDashboard(state) {
  const summary = state.loading || state.error
    ? null
    : getSelectedSummary(state);
  const availableYears = Array.from(new Set([state.year, ...state.periods.map((period) => period.year)]))
    .sort((a, b) => a - b);
  const availableMonths = new Set(
    state.periods
      .filter((period) => period.year === state.year)
      .map((period) => period.month)
  );

  return `
    <div class="aho-office-dashboard">
      <header class="aho-office-header">
        <div class="aho-office-header__title">
          <div class="aho-office-header__icon" aria-hidden="true">${icon("aho", { size: 23, strokeWidth: 1.7 })}</div>
          <div>
            <span class="aho-office-header__eyebrow">RINGKASAN OPERASIONAL</span>
            <h1>AHO Office</h1>
            <p>Monitoring problem dan eskalasi bulanan</p>
          </div>
        </div>
        <div class="aho-office-header__actions">
          ${renderPeriodPicker(state, availableYears, availableMonths)}
          <button
            class="aho-office-refresh-button${state.refreshing ? " is-refreshing" : ""}"
            type="button"
            data-aho-office-refresh
            aria-label="Muat ulang data AHO Office"
            title="Muat ulang data"
            ${state.loading || state.refreshing ? "disabled" : ""}
          >${icon("refresh", { size: 17 })}</button>
        </div>
      </header>

      ${state.error ? renderErrorState(state.error) : ""}
      ${state.refreshError ? renderRefreshWarning(state.refreshError) : ""}
      <section class="aho-office-stats" aria-label="Ringkasan SLA AHO Office" aria-busy="${state.loading || state.refreshing}">
        ${renderStatCard("file-warning", "Total problem", summary ? NUMBER_FORMAT.format(summary.totalProblems) : "—", "problems", "Tercatat pada bulan terpilih", state.loading)}
        ${renderStatCard("trending-up", "Total eskalasi", summary ? NUMBER_FORMAT.format(summary.totalEscalations) : "—", "escalations", "Security Level IT Call Center", state.loading)}
        ${renderStatCard("target", "Target inputan", summary ? NUMBER_FORMAT.format(summary.targetInput) : "—", "input", "1 eskalasi per 500 inputan", state.loading)}
        ${renderRatioCard(summary, state)}
      </section>

      ${state.loading ? `
        <div class="aho-office-content" aria-busy="true">
          ${renderActivitySkeleton(state)}
        </div>
      ` : ""}
      ${!state.loading && !state.error ? `
        <div class="aho-office-content" aria-busy="${state.refreshing}">
          ${renderActivityTable(summary, state)}
        </div>
      ` : ""}
    </div>
  `;
}

function renderPeriodPicker(state, availableYears, availableMonths) {
  const label = state.loading
    ? "Memuat periode..."
    : `${formatAhoOfficeMonth(state.month)} ${state.year}`;

  return `
    <div class="aho-office-period" data-aho-office-period>
      <button
        class="aho-office-period__trigger"
        type="button"
        data-aho-office-period-toggle
        aria-expanded="${state.periodOpen}"
        aria-haspopup="dialog"
        aria-controls="ahoOfficePeriodPanel"
        ${state.loading ? "disabled" : ""}
      >
        <span class="aho-office-period__icon" aria-hidden="true">${icon("calendar", { size: 18 })}</span>
        <span class="aho-office-period__text">
          <span>Periode</span>
          <strong>${escapeHtml(label)}</strong>
        </span>
        ${icon(state.periodOpen ? "chevron-up" : "chevron-down", { size: 16, className: "aho-office-period__chevron" })}
      </button>
      <div
        class="aho-office-period__panel"
        id="ahoOfficePeriodPanel"
        role="dialog"
        aria-modal="false"
        aria-label="Pilih bulan dan tahun"
        ${state.periodOpen ? "" : "hidden"}
      >
        <div class="aho-office-period__panel-heading">
          <div>
            <h2>Pilih periode</h2>
            <p>Data tersedia dari Master AHO Office.</p>
          </div>
          <label class="aho-office-period__year">
            <span>Tahun</span>
            <select data-aho-office-year aria-label="Pilih tahun">
              ${availableYears.map((year) => `
                <option value="${year}"${year === state.year ? " selected" : ""}>${year}</option>
              `).join("")}
            </select>
          </label>
        </div>
        <div class="aho-office-months" role="group" aria-label="Pilih bulan">
          ${MONTHS.map((month) => {
            const selected = month.value === state.month;
            const available = availableMonths.has(month.value);
            return `
              <button
                class="aho-office-month${selected ? " is-selected" : ""}"
                type="button"
                data-aho-office-month="${month.value}"
                aria-pressed="${selected}"
                ${available ? "" : "disabled"}
              >${month.label}</button>
            `;
          }).join("")}
        </div>
        <p class="aho-office-period__selection" aria-live="polite">
          ${escapeHtml(label)}
        </p>
      </div>
    </div>
  `;
}

function renderStatCard(iconName, label, value, modifier, note, loading) {
  return `
    <article class="aho-office-stat aho-office-stat--${modifier}" aria-busy="${loading}">
      <span class="aho-office-stat__icon" aria-hidden="true">${icon(iconName, { size: 24, strokeWidth: 1.9 })}</span>
      <div class="aho-office-stat__content">
        <span>${label}</span>
        <strong>${loading
          ? '<span class="skeleton aho-office-skeleton-value" aria-hidden="true"></span>'
          : escapeHtml(value)}</strong>
        <small>${note}</small>
      </div>
    </article>
  `;
}

function renderRatioCard(summary, state) {
  const ratio = summary?.ratio;
  const point = summary?.point;
  const aboveTarget = ratio != null && ratio > 0.002;
  const tone = point == null
    ? (ratio == null ? "neutral" : aboveTarget ? "danger" : "ok")
    : point >= 4 ? "ok" : point === 3 ? "warn" : "danger";
  const ratioIcon = tone === "ok" ? "check-circle" : tone === "warn" ? "alert" : tone === "danger" ? "alert-circle" : "gauge";
  const scoreTone = point == null ? "neutral" : point >= 4 ? "ok" : point === 3 ? "warn" : "danger";
  const displayedRatio = ratio == null ? "—" : `${PERCENT_FORMAT.format(ratio * 100)}%`;

  return `
    <article class="aho-office-stat aho-office-stat--ratio aho-office-stat--${tone}" aria-busy="${state.loading}">
      <span class="aho-office-stat__icon" aria-hidden="true">${icon(ratioIcon, { size: 24, strokeWidth: 1.9 })}</span>
      <div class="aho-office-stat__content">
        <span>Rasio eskalasi</span>
        <strong>${state.loading
          ? '<span class="skeleton aho-office-skeleton-value" aria-hidden="true"></span>'
          : escapeHtml(displayedRatio)}</strong>
        <div class="aho-office-ratio-meta">
          <small>Target 0,20%</small>
          ${point == null
            ? '<span class="aho-office-point aho-office-point--neutral">Poin —</span>'
            : `<span class="aho-office-point aho-office-point--${scoreTone}">Poin ${point}/5</span>`}
        </div>
      </div>
    </article>
  `;
}

function renderErrorState(message) {
  return `
    <section class="aho-office-error" role="alert">
      <span class="aho-office-error__icon" aria-hidden="true">${icon("alert-circle", { size: 22 })}</span>
      <div>
        <strong>Data AHO Office belum dapat ditampilkan</strong>
        <p>${escapeHtml(message)}</p>
      </div>
      <button class="aho-office-button" type="button" data-aho-office-refresh>
        ${icon("refresh", { size: 16 })}<span>Muat ulang</span>
      </button>
    </section>
  `;
}

function renderRefreshWarning(message) {
  return `
    <section class="aho-office-refresh-warning" role="status">
      <span aria-hidden="true">${icon("alert-circle", { size: 16 })}</span>
      <span>Data terakhir tetap ditampilkan. Pembaruan gagal: ${escapeHtml(message)}</span>
    </section>
  `;
}

function renderActivitySkeleton(state) {
  const skeletonRows = Array.from({ length: 7 }, (_, index) => `
    <tr class="aho-office-table__skeleton-row">
      <td><span class="skeleton aho-office-table__skeleton-bar" style="width:${54 + (index % 3) * 9}%"></span></td>
      <td><span class="skeleton aho-office-table__skeleton-bar" style="width:${32 + (index % 2) * 12}%"></span></td>
      <td><span class="skeleton aho-office-table__skeleton-bar" style="width:${28 + (index % 3) * 8}%"></span></td>
    </tr>
  `).join("");

  return `
    <section class="aho-office-panel aho-office-activity aho-office-activity--loading" id="ahoOfficeActivity"
      aria-labelledby="ahoOfficeActivityTitle" aria-busy="true" role="status">
      <header class="aho-office-panel__header">
        <span class="aho-office-panel__icon aho-office-panel__icon--blue" aria-hidden="true">${icon("calendar", { size: 20 })}</span>
        <div>
          <h2 id="ahoOfficeActivityTitle">Aktivitas problem per tanggal</h2>
          <p>Memuat ${formatAhoOfficeMonth(state.month)} ${state.year} dari Master AHO Office...</p>
        </div>
      </header>
      <div class="aho-office-table-scroll">
        <table class="aho-office-table aho-office-activity-table">
          <thead>
            <tr>
              <th scope="col">Tanggal</th>
              <th scope="col">Total problem</th>
              <th scope="col">PIC aktif</th>
            </tr>
          </thead>
          <tbody>${skeletonRows}</tbody>
        </table>
      </div>
      <span class="aho-office-sr-only">Memuat data SLA AHO Office.</span>
    </section>
  `;
}

function renderActivityTable(summary, state) {
  const rows = summary?.rows || [];
  const limit = ACTIVITY_PAGE_SIZE;
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(Math.max(1, state.activityPage || 1), totalPages);
  const start = (currentPage - 1) * limit;
  const pageRows = rows.slice(start, start + limit);
  return `
    <section class="aho-office-panel aho-office-activity" id="ahoOfficeActivity" aria-labelledby="ahoOfficeActivityTitle">
      <header class="aho-office-panel__header">
        <span class="aho-office-panel__icon aho-office-panel__icon--blue" aria-hidden="true">${icon("calendar", { size: 20 })}</span>
        <div>
          <h2 id="ahoOfficeActivityTitle">Aktivitas problem per tanggal</h2>
          <p>${formatAhoOfficeMonth(state.month)} ${state.year} · ${NUMBER_FORMAT.format(summary?.totalProblems || 0)} problem</p>
        </div>
      </header>

      ${rows.length ? `
        <div class="aho-office-table-scroll">
          <table class="aho-office-table aho-office-activity-table aho-sla-table">
            <thead>
              <tr>
                <th scope="col">Tanggal</th>
                <th scope="col">Total problem</th>
                <th scope="col">PIC aktif</th>
              </tr>
            </thead>
            <tbody>
              ${pageRows.map((row) => `
                ${renderActivityRow(row, state)}
                ${renderOfficeDetailsRow(row, state)}
              `).join("")}
            </tbody>
          </table>
        </div>
        ${renderActivityPagination(currentPage, totalPages, total, limit)}
      ` : `
        <div class="aho-office-empty">
          <span aria-hidden="true">${icon("inbox", { size: 22 })}</span>
          <strong>Belum ada problem pada periode ini</strong>
          <p>Pilih bulan atau tahun lain yang tersedia untuk melihat data.</p>
        </div>
      `}
    </section>
  `;
}

function renderActivityRow(row, state) {
  const expanded = state.expandedDate === row.dateKey;
  const singleProblem = row.totalProblems === 1;
  const dateLabel = formatAhoOfficeDateLabel(row.dateKey);

  return `
    <tr class="${expanded ? "is-selected is-expanded" : ""}">
      <td data-label="Tanggal">
        <button
          class="aho-sla-date-toggle ${singleProblem ? "is-plain" : ""}"
          type="button"
          data-aho-office-details="${escapeHtml(row.dateKey)}"
          aria-expanded="${expanded}"
          aria-controls="ahoOfficeDetails-${escapeHtml(row.dateKey)}"
          aria-label="${expanded ? "Sembunyikan" : "Tampilkan"} detail ${NUMBER_FORMAT.format(row.totalProblems)} problem pada ${escapeHtml(dateLabel)}"
        >
          <span>${escapeHtml(dateLabel)}</span>
          ${!singleProblem ? icon(expanded ? "chevron-up" : "chevron-down", { size: 15 }) : ""}
        </button>
      </td>
      <td data-label="Total problem"><strong class="aho-office-count">${NUMBER_FORMAT.format(row.totalProblems)}</strong></td>
      <td data-label="PIC aktif">${NUMBER_FORMAT.format(row.activePics)}</td>
    </tr>
  `;
}

function renderOfficeDetailsRow(row, state) {
  const expanded = state.expandedDate === row.dateKey;
  if (!expanded) {
    return `<tr class="aho-sla-details-row is-collapsed" aria-hidden="true"><td colspan="3"></td></tr>`;
  }

  const detailData = state.detailData;
  const hasDetail = detailData?.dateKey === row.dateKey;
  const details = hasDetail ? (detailData.items || []) : [];
  const picRows = hasDetail ? (detailData.picSummary || []) : [];
  const loadingRows = state.detailLoading && !hasDetail;
  const loadError = Boolean(state.detailError) && !hasDetail;
  const dateLabel = formatAhoOfficeDateLabel(row.dateKey);

  return `
    <tr class="aho-sla-details-row is-expanded">
      <td colspan="3">
        <div class="aho-sla-details-clip">
          <div>
            <section
              class="aho-sla-details aho-office-details"
              id="ahoOfficeDetails-${escapeHtml(row.dateKey)}"
              aria-label="Detail problem ${escapeHtml(dateLabel)}"
            >
              <header class="aho-sla-details__header">
                <span class="aho-sla-details__icon">${icon("users", { size: 18 })}</span>
                <div>
                  <h3>Ringkasan PIC · ${escapeHtml(dateLabel)}</h3>
                  <p>${NUMBER_FORMAT.format(row.totalProblems)} problem · ${NUMBER_FORMAT.format(row.activePics)} PIC aktif</p>
                </div>
              </header>

              ${loadError ? `
                <div class="aho-office-details__empty" role="alert">
                  ${escapeHtml(state.detailError)}
                  <button class="aho-office-button" type="button" data-aho-office-retry-details>Muat ulang</button>
                </div>
              ` : picRows.length ? `
                <div class="aho-office-pic-table-wrap">
                  <table class="aho-office-table aho-office-pic-table">
                    <thead>
                      <tr>
                        <th scope="col">PIC Problem</th>
                        <th scope="col">Warehouse</th>
                        <th scope="col">Office</th>
                        <th scope="col">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${picRows.map((pic) => `
                        <tr>
                          <td>${escapeHtml(pic.name)}</td>
                          <td>${NUMBER_FORMAT.format(pic.warehouse)}</td>
                          <td>${NUMBER_FORMAT.format(pic.office)}</td>
                          <td><strong>${NUMBER_FORMAT.format(pic.total)}</strong></td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
              ` : `
                <p class="aho-office-details__empty">${loadingRows ? "Memuat ringkasan PIC..." : "Tidak ada PIC pada tanggal ini."}</p>
              `}

              <header class="aho-sla-details__header aho-sla-details__header--secondary">
                <span class="aho-sla-details__icon">${icon("file-text", { size: 18 })}</span>
                <div>
                  <h3>Detail problem</h3>
                  <p>${NUMBER_FORMAT.format(row.totalProblems)} problem</p>
                </div>
              </header>

              ${state.detailRefreshError ? renderRefreshWarning(state.detailRefreshError) : ""}

              <div class="aho-sla-details__table-wrap aho-office-details__table-wrap" aria-busy="${state.detailLoading || state.detailRefreshing}">
                <table class="aho-sla-details__table aho-office-details__table">
                  <thead>
                    <tr>
                      <th scope="col">No</th>
                      <th scope="col">No. Problem</th>
                      <th scope="col">Sub module</th>
                      <th scope="col">Problem time</th>
                      <th scope="col">User Name</th>
                      <th scope="col">Dept</th>
                      <th scope="col">PIC Problem</th>
                      <th scope="col">Solving time</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${loadingRows ? renderOfficeDetailSkeletonRows() : loadError ? `
                      <tr>
                        <td colspan="8" class="aho-office-details__error">${escapeHtml(state.detailError)}</td>
                      </tr>
                    ` : details.length ? details.map((item, index) => `
                      <tr>
                        <td data-label="No">${index + 1}</td>
                        <td data-label="No. Problem">${escapeHtml(item?.noProblem || "—")}</td>
                        <td data-label="Sub module" class="aho-office-details__submodule" title="${escapeHtml(item?.information || "")}">${escapeHtml(item?.subModule || "—")}</td>
                        <td data-label="Problem time">${escapeHtml(formatAhoOfficeProblemTime(item?.problemTime))}</td>
                        <td data-label="User Name">${escapeHtml(item?.userName || "—")}</td>
                        <td data-label="Dept">${escapeHtml(item?.dept || "—")}</td>
                        <td data-label="PIC Problem">${escapeHtml(item?.picProblem || "—")}</td>
                        <td data-label="Solving time">${escapeHtml(item?.slaAho || "—")}</td>
                      </tr>
                    `).join("") : `
                      <tr>
                        <td colspan="8" class="aho-office-details__empty">Tidak ada problem pada tanggal ini.</td>
                      </tr>
                    `}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </td>
    </tr>
  `;
}

function renderOfficeDetailSkeletonRows() {
  return Array.from({ length: 5 }, (_, index) => `
    <tr class="aho-office-table__skeleton-row">
      ${Array.from({ length: 8 }, (_, cellIndex) => `
        <td><span class="skeleton aho-office-table__skeleton-bar" style="width:${40 + ((index + cellIndex) % 4) * 12}%"></span></td>
      `).join("")}
    </tr>
  `).join("");
}

function renderActivityPagination(page, totalPages, total, limit) {
  if (totalPages <= 1) return "";
  const pages = [];
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  for (let index = start; index <= end; index += 1) pages.push(index);

  return `
    <footer class="aho-sla-daily__footer aho-office-activity-footer">
      <span>Menampilkan ${NUMBER_FORMAT.format((page - 1) * limit + 1)}–${NUMBER_FORMAT.format(Math.min(page * limit, total))} dari ${NUMBER_FORMAT.format(total)} tanggal</span>
      <nav class="aho-sla-pagination" aria-label="Navigasi halaman aktivitas AHO Office">
        <button class="aho-sla-pagination__button aho-sla-pagination__previous" type="button"
          data-aho-office-activity-page="${page - 1}" aria-label="Halaman sebelumnya" ${page <= 1 ? "disabled" : ""}>
          ${icon("chevron-right", { size: 15 })}
        </button>
        ${start > 1 ? '<span class="aho-sla-pagination__gap" aria-hidden="true">…</span>' : ""}
        ${pages.map((pageNumber) => `
          <button class="aho-sla-pagination__button${pageNumber === page ? " is-active" : ""}" type="button"
            data-aho-office-activity-page="${pageNumber}" aria-label="Halaman ${pageNumber}" aria-current="${pageNumber === page ? "page" : "false"}">${pageNumber}</button>
        `).join("")}
        ${end < totalPages ? '<span class="aho-sla-pagination__gap" aria-hidden="true">…</span>' : ""}
        <button class="aho-sla-pagination__button" type="button"
          data-aho-office-activity-page="${page + 1}" aria-label="Halaman berikutnya" ${page >= totalPages ? "disabled" : ""}>
          ${icon("chevron-right", { size: 15 })}
        </button>
      </nav>
    </footer>
  `;
}

function getSelectedSummary(state) {
  return state.summaryData?.summaries?.find(
    (summary) => summary.year === state.year && summary.month === state.month
  ) || {
    year: state.year,
    month: state.month,
    totalProblems: 0,
    totalEscalations: 0,
    targetInput: 0,
    ratio: null,
    point: null,
    rows: []
  };
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}
