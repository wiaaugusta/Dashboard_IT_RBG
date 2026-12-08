import { getSession } from "../auth.js";
import { loadSlaAhoOffice } from "../api.js";
import { icon } from "../icons.js";
import { renderShell } from "../shell.js";
import {
  aggregateAhoOffice,
  aggregateAhoOfficePics,
  formatAhoOfficeMonth,
  getAhoOfficePeriods
} from "../aho-office-data.js";

const OFFICE_ROLES = new Set(["ADMIN", "IT_OFFICE"]);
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
    scope: "total",
    selectedDate: "",
    items: [],
    periods: [],
    loading: true,
    error: ""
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

  page.addEventListener("change", (event) => {
    const target = event.target instanceof HTMLSelectElement ? event.target : null;
    if (!target) return;

    if (target.matches("[data-aho-office-month]")) {
      state.month = Number(target.value);
      state.selectedDate = "";
      render();
      page.querySelector("[data-aho-office-month]")?.focus();
    } else if (target.matches("[data-aho-office-year]")) {
      state.year = Number(target.value);
      state.selectedDate = "";
      render();
      page.querySelector("[data-aho-office-year]")?.focus();
    }
  });

  page.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const scopeButton = target?.closest("[data-aho-office-scope]");
    const dateButton = target?.closest("[data-aho-office-date]");
    const closeButton = target?.closest("[data-aho-office-close]");
    const retryButton = target?.closest("[data-aho-office-retry]");

    if (scopeButton) {
      state.scope = scopeButton.getAttribute("data-aho-office-scope") || "total";
      state.selectedDate = "";
      render();
      page.querySelector(`[data-aho-office-scope="${state.scope}"]`)?.focus();
      return;
    }

    if (dateButton) {
      state.selectedDate = dateButton.getAttribute("data-aho-office-date") || "";
      render();
      page.querySelector(`[data-aho-office-date="${state.selectedDate}"]`)?.focus();
      return;
    }

    if (closeButton) {
      const selectedDate = state.selectedDate;
      state.selectedDate = "";
      render();
      page.querySelector(`[data-aho-office-date="${selectedDate}"]`)?.focus();
      return;
    }

    if (retryButton) loadData(true);
  });

  render();
  loadData();

  function loadData(forceRefresh = false) {
    state.loading = true;
    state.error = "";
    render();

    loadSlaAhoOffice({ refresh: forceRefresh, sessionToken: session.sessionToken })
      .then((result) => {
        if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
        const officeItems = result?.data?.table?.items;
        if (!result?.success || !Array.isArray(officeItems)) {
          throw new Error(result?.message || "Data SLA AHO Office tidak tersedia.");
        }

        state.items = officeItems;
        state.periods = getAhoOfficePeriods(state.items);
        const currentPeriodExists = state.periods.some(
          (period) => period.year === state.year && period.month === state.month
        );
        if (!currentPeriodExists && state.periods.length) {
          const latestPeriod = state.periods[state.periods.length - 1];
          state.year = latestPeriod.year;
          state.month = latestPeriod.month;
        }
        state.loading = false;
        state.error = "";
        render();
      })
      .catch((error) => {
        if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
        state.items = [];
        state.periods = [];
        state.loading = false;
        state.error = error.message || "Data SLA AHO Office gagal dimuat.";
        console.error("[aho-office-summary.js] Data SLA AHO Office gagal dimuat:", error);
        render();
      });
  }
}

function renderDashboard(state) {
  const summary = state.loading || state.error
    ? null
    : aggregateAhoOffice(state.items, state.year, state.month, state.scope);
  const selectedDay = summary?.rows.find((row) => row.key === state.selectedDate) || null;
  const availableYears = Array.from(new Set([
    ...state.periods.map((period) => period.year),
    state.year
  ])).sort((a, b) => a - b);

  return `
    <div class="aho-office-dashboard">
      <header class="aho-office-header">
        <div class="aho-office-header__title">
          <div class="aho-office-header__icon" aria-hidden="true">${icon("aho", { size: 23, strokeWidth: 1.7 })}</div>
          <div>
            <h1>AHO Office</h1>
            <p>Monitoring problem dan eskalasi bulanan</p>
          </div>
        </div>
        <div class="aho-office-period" aria-label="Filter periode">
          <label>
            <span>Bulan</span>
            <select data-aho-office-month aria-label="Pilih bulan" ${state.loading ? "disabled" : ""}>
              ${MONTHS.map((month) => `
                <option value="${month.value}" ${month.value === state.month ? "selected" : ""}>
                  ${month.label}
                </option>
              `).join("")}
            </select>
          </label>
          <label>
            <span>Tahun</span>
            <select data-aho-office-year aria-label="Pilih tahun" ${state.loading ? "disabled" : ""}>
              ${availableYears.map((year) => `
                <option value="${year}" ${year === state.year ? "selected" : ""}>${year}</option>
              `).join("")}
            </select>
          </label>
        </div>
      </header>

      <div class="aho-office-scopes" role="group" aria-label="Lingkup problem">
        ${renderScopeButton("total", "Total", state.scope)}
        ${renderScopeButton("warehouse", "Warehouse", state.scope)}
        ${renderScopeButton("office", "Office", state.scope)}
      </div>

      ${state.error ? renderErrorState(state.error) : ""}
      <section class="aho-office-stats" aria-label="Ringkasan SLA AHO Office" aria-busy="${state.loading}">
        ${renderStatCard("ticket", "Total problem", summary ? NUMBER_FORMAT.format(summary.totalProblems) : "—", "problems", "Tercatat pada bulan terpilih", state.loading)}
        ${renderStatCard("trending-up", "Total eskalasi", summary ? NUMBER_FORMAT.format(summary.totalEscalations) : "—", "escalations", "Security Level IT Call Center", state.loading)}
        ${renderStatCard("database", "Target inputan", summary ? NUMBER_FORMAT.format(summary.targetInput) : "—", "input", "1 eskalasi per 500 inputan", state.loading)}
        ${renderRatioCard(summary, state)}
      </section>

      ${state.loading ? renderLoadingState() : ""}
      ${!state.loading && !state.error ? `
        <div class="aho-office-content">
          ${renderActivityTable(summary, state)}
          ${renderDatePanel(selectedDay, state)}
        </div>
      ` : ""}
    </div>
  `;
}

function renderScopeButton(value, label, activeScope) {
  const selected = value === activeScope;
  return `
    <button
      class="aho-office-scopes__tab ${selected ? "is-active" : ""}"
      type="button"
      aria-pressed="${selected}"
      aria-controls="ahoOfficeActivity"
      data-aho-office-scope="${value}"
    >${label}</button>
  `;
}

function renderStatCard(iconName, label, value, modifier, note, loading) {
  return `
    <article class="aho-office-stat aho-office-stat--${modifier}" aria-busy="${loading}">
      <span class="aho-office-stat__icon" aria-hidden="true">${icon(iconName, { size: 24, strokeWidth: 1.9 })}</span>
      <div class="aho-office-stat__content">
        <span>${label}</span>
        <strong>${escapeHtml(value)}</strong>
        <small>${note}</small>
      </div>
    </article>
  `;
}

function renderRatioCard(summary, state) {
  const ratio = summary?.ratio;
  const point = summary?.point;
  const aboveTarget = ratio != null && ratio > 0.002;
  const tone = ratio == null ? "neutral" : aboveTarget ? "danger" : "ok";
  const scoreTone = point == null ? "neutral" : point >= 4 ? "ok" : point >= 2 ? "warn" : "danger";
  const displayedRatio = ratio == null ? "—" : `${PERCENT_FORMAT.format(ratio * 100)}%`;

  return `
    <article class="aho-office-stat aho-office-stat--ratio aho-office-stat--${tone}" aria-busy="${state.loading}">
      <span class="aho-office-stat__icon" aria-hidden="true">${icon("gauge", { size: 24, strokeWidth: 1.9 })}</span>
      <div class="aho-office-stat__content">
        <span>Rasio eskalasi</span>
        <strong>${escapeHtml(displayedRatio)}</strong>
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
      <button class="aho-office-button" type="button" data-aho-office-retry>
        ${icon("refresh", { size: 16 })}<span>Muat ulang</span>
      </button>
    </section>
  `;
}

function renderLoadingState() {
  return `
    <section class="aho-office-loading" role="status" aria-live="polite">
      <span class="aho-office-loading__spinner" aria-hidden="true"></span>
      <span>Memuat data SLA AHO Office...</span>
    </section>
  `;
}

function renderActivityTable(summary, state) {
  const rows = summary?.rows || [];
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
          <table class="aho-office-table aho-office-activity-table">
            <thead>
              <tr>
                <th scope="col">Tanggal</th>
                <th scope="col">Total problem</th>
                <th scope="col">PIC aktif</th>
                <th scope="col"><span class="aho-office-sr-only">Tindakan</span></th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((row) => `
                <tr class="${row.key === state.selectedDate ? "is-selected" : ""}">
                  <td>${escapeHtml(row.label)}</td>
                  <td><strong class="aho-office-count">${NUMBER_FORMAT.format(row.totalProblems)}</strong></td>
                  <td>${NUMBER_FORMAT.format(row.activePics)}</td>
                  <td class="aho-office-activity-table__action">
                    <button
                      class="aho-office-detail-button ${row.key === state.selectedDate ? "is-selected" : ""}"
                      type="button"
                      data-aho-office-date="${escapeHtml(row.key)}"
                      aria-pressed="${row.key === state.selectedDate}"
                      aria-label="Lihat ringkasan ${NUMBER_FORMAT.format(row.totalProblems)} problem pada ${escapeHtml(row.label)}"
                    >Lihat detail ${icon("chevron-right", { size: 15 })}</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="aho-office-empty">
          <span aria-hidden="true">${icon("inbox", { size: 22 })}</span>
          <strong>Belum ada problem pada periode ini</strong>
          <p>Pilih bulan, tahun, atau lingkup lain untuk melihat data.</p>
        </div>
      `}
    </section>
  `;
}

function renderDatePanel(selectedDay, state) {
  if (!selectedDay) {
    return `
      <aside class="aho-office-panel aho-office-date-panel" aria-label="Detail aktivitas tanggal">
        <div class="aho-office-date-panel__empty">
          <span class="aho-office-date-panel__empty-icon" aria-hidden="true">${icon("users", { size: 24 })}</span>
          <strong>Pilih tanggal untuk melihat ringkasan PIC</strong>
          <p>Ringkasan jumlah problem per PIC dan rincian problem akan tampil di sini.</p>
        </div>
      </aside>
    `;
  }

  const picRows = aggregateAhoOfficePics(selectedDay.items);
  const details = selectedDay.items;
  return `
    <aside class="aho-office-panel aho-office-date-panel" aria-labelledby="ahoOfficeDateTitle">
      <header class="aho-office-panel__header aho-office-date-panel__header">
        <span class="aho-office-panel__icon aho-office-panel__icon--blue" aria-hidden="true">${icon("calendar", { size: 20 })}</span>
        <div>
          <h2 id="ahoOfficeDateTitle">${escapeHtml(selectedDay.label)}</h2>
          <p>${NUMBER_FORMAT.format(selectedDay.totalProblems)} problem · ${NUMBER_FORMAT.format(selectedDay.activePics)} PIC aktif</p>
        </div>
        <button class="aho-office-icon-button" type="button" data-aho-office-close aria-label="Tutup detail tanggal">
          ${icon("close", { size: 17 })}
        </button>
      </header>

      <section class="aho-office-subpanel" aria-labelledby="ahoOfficePicTitle">
        <header class="aho-office-subpanel__header">
          <span aria-hidden="true">${icon("users", { size: 17 })}</span>
          <h3 id="ahoOfficePicTitle">Ringkasan PIC</h3>
          <span class="aho-office-subpanel__count">${NUMBER_FORMAT.format(picRows.length)}</span>
        </header>
        ${picRows.length ? `
          <div class="aho-office-table-scroll">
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
        ` : '<div class="aho-office-subpanel__empty">Tidak ada PIC pada tanggal ini.</div>'}
      </section>

      <section class="aho-office-subpanel aho-office-problem-details" aria-labelledby="ahoOfficeProblemTitle">
        <header class="aho-office-subpanel__header">
          <span aria-hidden="true">${icon("file-text", { size: 17 })}</span>
          <h3 id="ahoOfficeProblemTitle">Detail problem</h3>
          <span class="aho-office-subpanel__count">${NUMBER_FORMAT.format(details.length)}</span>
        </header>
        <div class="aho-office-table-scroll">
          <table class="aho-office-table aho-office-problem-table">
            <thead>
              <tr>
                <th scope="col">No. Problem</th>
                <th scope="col">Problem</th>
                <th scope="col">Dept</th>
                <th scope="col">Unit</th>
                <th scope="col">Sub module</th>
                <th scope="col">PIC Problem</th>
                <th scope="col">Faktor Problem</th>
              </tr>
            </thead>
            <tbody>
              ${details.map((item) => `
                <tr>
                  <td>${escapeHtml(item?.noProblem || "—")}</td>
                  <td>${escapeHtml(item?.information || "—")}</td>
                  <td>${escapeHtml(item?.dept || "—")}</td>
                  <td>${escapeHtml(item?.unit || "—")}</td>
                  <td>${escapeHtml(item?.subModule || "—")}</td>
                  <td>${escapeHtml(item?.picProblem || "—")}</td>
                  <td>${escapeHtml(item?.faktorProblem || "—")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    </aside>
  `;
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
