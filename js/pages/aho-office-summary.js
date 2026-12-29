import { getSession } from "../auth.js";
import {
  getAhoOfficeAnalysisCache,
  getAhoOfficeDetailsCache,
  getAhoOfficeEscalationsCache,
  getAhoOfficeSummaryCache,
  loadAhoOfficeAnalysisCached,
  loadAhoOfficeDetailsCached,
  loadAhoOfficeEscalationsCached,
  loadAhoOfficeSummaryCached
} from "../aho-office-cache.js";
import { icon } from "../icons.js";
import { renderShell } from "../shell.js";
import { initTooltips } from "../ui.js";
import {
  formatAhoOfficeDateLabel,
  formatAhoOfficeMonth,
  formatAhoOfficeProblemTime,
  isCallCenterEscalation
} from "../aho-office-data.js";
import { formatAhoSlaDuration } from "../aho-sla-data.js";

const OFFICE_ROLES = new Set(["ADMIN", "IT_OFFICE"]);
const PAGE_SIZE = 15;
const ACTIVITY_VISIBLE_ROWS = 15;
const DETAIL_VISIBLE_ROWS = 10;
const EXTRA_CARD_GAP = 14;
const CHART_MIN_HEIGHT = 170;
const ESCALATION_MIN_HEIGHT = 120;
const CHART_MAX_ESCALATIONS = 10;
const SPLIT_ACTIVITY_VISIBLE_ROWS = 10;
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
      pageTitle: "Eskalasi Aho Office",
      contentHtml: `
        <section class="aho-office-access" role="status">
          <div class="aho-office-access__icon">${icon("lock", { size: 22 })}</div>
          <div>
            <h2>Akses data terbatas</h2>
            <p>Dashboard Eskalasi Aho Office hanya tersedia untuk ADMIN dan IT_OFFICE.</p>
          </div>
        </section>
      `
    });
    return;
  }

  const now = new Date();
  const state = {
    year: now.getFullYear(),
    months: new Set([now.getMonth() + 1]),
    page: 1,
    expandedDate: "",
    summaryData: null,
    periods: [],
    detailData: null,
    detailLoading: false,
    detailRefreshing: false,
    detailError: "",
    detailRefreshError: "",
    analysisOpen: false,
    analysisData: null,
    analysisLoading: false,
    analysisError: "",
    escalationsData: null,
    escalationsLoading: false,
    escalationsError: "",
    chartSize: { width: 560, height: 150 },
    hasLoaded: false,
    loading: true,
    periodOpen: false,
    error: ""
  };

  renderShell(container, {
    activeKey: routeInfo.key,
    pageTitle: "Eskalasi Aho Office",
    contentHtml: '<div class="aho-office-page" data-aho-office-page></div>'
  });

  const page = container.querySelector("[data-aho-office-page]");
  if (!page) return;

  initTooltips(document);

  const ANALYSIS_EXIT_MS = 220;
  const DETAIL_ENTER_MS = 340;
  const DETAIL_EXIT_MS = 300;

  let pendingAnalysisEnter = false;
  let pendingDetailEnter = false;
  let analysisAnimating = false;
  let detailAnimating = false;
  let chartResizeObserver = null;

  const prefersReducedMotion = () => typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const afterPaint = (callback) => {
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => window.requestAnimationFrame(callback));
    } else {
      window.setTimeout(callback, 0);
    }
  };

  const syncChartGeometry = () => {
    const body = page.querySelector(".aho-office-chart__body");
    if (!body) return;
    const box = body.getBoundingClientRect();
    const width = Math.round(box.width);
    const height = Math.round(box.height);
    if (width < 100 || height < 60) return;
    if (state.chartSize.width === width && state.chartSize.height === height) return;
    state.chartSize = { width, height };
    const markup = renderAhoOfficeMonthlyChart(state);
    const match = markup.match(/<div class="aho-office-chart__body">([\s\S]*?)<\/div>/);
    if (match) body.innerHTML = match[1];
  };

  const observeChartBody = () => {
    if (chartResizeObserver) {
      chartResizeObserver.disconnect();
      chartResizeObserver = null;
    }
    const body = page.querySelector(".aho-office-chart__body");
    if (!body || typeof ResizeObserver === "undefined") return;
    chartResizeObserver = new ResizeObserver(() => syncChartGeometry());
    chartResizeObserver.observe(body);
  };

  const fitActivityViewport = (scrollTop = null) => {
    const detailScroll = page.querySelector(".aho-office-details__table-wrap");
    fitTableScroll(detailScroll, "tbody > tr", DETAIL_VISIBLE_ROWS);
    const expandedDetailRow = page.querySelector(
      ".aho-office-activity-table tbody > tr.aho-sla-details-row.is-expanded"
    );
    const expandedDetailHeight = expandedDetailRow
      ? expandedDetailRow.getBoundingClientRect().height
      : 0;
    const activityScroll = page.querySelector(".aho-office-activity .aho-office-table-scroll");
    if (!activityScroll) return { expandedDetailRow, activityScroll };

    const analysisCard = state.analysisOpen
      ? page.querySelector(".aho-office-analysis")
      : null;
    const analysisMonths = getSelectedMonths(state);
    const analysisDataMatches = analysisCard && state.analysisData &&
      state.analysisData.year === state.year &&
      (Array.isArray(state.analysisData.months)
        ? sameOfficeMonths(state.analysisData.months, analysisMonths)
        : state.analysisData.month === analysisMonths[0]);
    const desktopAnalysis = analysisCard &&
      !state.analysisLoading &&
      !state.analysisError &&
      analysisDataMatches &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(min-width: 901px)").matches;

    if (desktopAnalysis) {
      const activityPanel = page.querySelector(".aho-office-activity");
      if (activityPanel) {
        const analysisHeight = analysisCard.getBoundingClientRect().height;
        const splitMode = shouldShowAhoOfficeExtras(state);
        const activityVisibleRows = splitMode ? SPLIT_ACTIVITY_VISIBLE_ROWS : ACTIVITY_VISIBLE_ROWS;
        const activityRowSelector = ":scope > tbody > tr:not(.aho-sla-details-row)";
        const activityChrome = Math.max(0, activityPanel.getBoundingClientRect().height - activityScroll.getBoundingClientRect().height);
        const activityNatural = activityChrome + measureTableScrollHeight(
          activityScroll,
          activityRowSelector,
          expandedDetailHeight
        );
        const escalationPanel = page.querySelector(".aho-office-escalation");
          const escalationScroll = escalationPanel?.querySelector(".aho-office-table-scroll");
          const escalationFooter = escalationPanel?.querySelector(".aho-office-escalation__footer");
          const chartPanel = page.querySelector(".aho-office-chart");
        const escalationsReady = escalationPanel && escalationScroll &&
          !state.escalationsLoading && !state.escalationsError && state.escalationsData;

        if (escalationsReady) {
          const escalationChrome = Math.max(0, escalationPanel.getBoundingClientRect().height - escalationScroll.getBoundingClientRect().height);
          const escalationNatural = escalationChrome + measureTableScrollHeight(escalationScroll, "tbody > tr");
          const gapsWithChart = EXTRA_CARD_GAP * 2;
          const gapsNoChart = EXTRA_CARD_GAP;
          const remaining = analysisHeight - activityNatural - gapsNoChart;
          const escalationCount = Number(state.escalationsData?.total) ||
            (Array.isArray(state.escalationsData?.items) ? state.escalationsData.items.length : 0);
          const chartAllowed = escalationCount <= CHART_MAX_ESCALATIONS;
          const showChart = chartAllowed && remaining >= ESCALATION_MIN_HEIGHT + CHART_MIN_HEIGHT + gapsNoChart;
          let activityTarget = activityNatural;
          let escalationTarget;
          let chartHeight = 0;

          if (showChart) {
            const escalationBudget = Math.max(
              ESCALATION_MIN_HEIGHT,
              remaining - CHART_MIN_HEIGHT - gapsNoChart
            );
            const chartPreferred = Math.max(CHART_MIN_HEIGHT, remaining * 0.45);
            const escalationCap = Math.min(
              escalationBudget,
              Math.max(ESCALATION_MIN_HEIGHT, remaining - chartPreferred - gapsNoChart)
            );
            const maxRows = Math.min(10, escalationCount);
            let escalationRows = 5;
            for (let rows = 6; rows <= maxRows; rows++) {
              const candidate = escalationChrome + measureTableScrollHeight(
                escalationScroll,
                "tbody > tr",
                0,
                rows
              );
              if (candidate <= escalationCap + 1) escalationRows = rows;
            }
            const rowsHeight = escalationChrome + measureTableScrollHeight(
              escalationScroll,
              "tbody > tr",
              0,
              escalationRows
            );
            escalationTarget = Math.min(rowsHeight, escalationBudget);
            chartHeight = Math.max(CHART_MIN_HEIGHT, remaining - escalationTarget - gapsNoChart);
          } else {
            if (chartPanel) {
              chartPanel.hidden = true;
              chartPanel.style.height = "";
            }
            escalationTarget = Math.max(ESCALATION_MIN_HEIGHT, remaining);
          }

          const activityHeaderHeight = activityScroll.querySelector("thead")?.getBoundingClientRect().height || 0;
          const activityMin = activityChrome + activityHeaderHeight + 40;
          if (splitMode) {
            const tenRowHeight = activityChrome + measureTableScrollHeight(
              activityScroll,
              activityRowSelector,
              expandedDetailHeight,
              activityVisibleRows
            );
            if (tenRowHeight > 0) activityTarget = Math.min(activityTarget, tenRowHeight);
          }
          if (activityTarget > analysisHeight - ESCALATION_MIN_HEIGHT - gapsNoChart) {
            activityTarget = Math.max(activityMin, analysisHeight - ESCALATION_MIN_HEIGHT - gapsNoChart);
            escalationTarget = Math.max(ESCALATION_MIN_HEIGHT, analysisHeight - activityTarget - gapsNoChart);
            if (chartPanel) {
              chartPanel.hidden = true;
              chartPanel.style.height = "";
            }
            chartHeight = 0;
          }

          fitTableScroll(
            activityScroll,
            activityRowSelector,
            activityVisibleRows,
            expandedDetailHeight,
            activityTarget - activityChrome
          );
          fitTableScroll(
            escalationScroll,
            "tbody > tr",
            1000,
            0,
            escalationTarget - escalationChrome
          );
          const chartShown = chartHeight > 0 && chartPanel;
          if (chartShown) {
            chartPanel.hidden = false;
            chartPanel.style.height = `${Math.ceil(chartHeight)}px`;
          }
          if (escalationFooter) {
            escalationFooter.hidden = Boolean(chartShown);
          }
          if (chartShown) syncChartGeometry();

          const leftColumn = page.querySelector(".aho-office-left-column");
          for (let pass = 0; pass < 2; pass++) {
            const difference = analysisHeight - (leftColumn?.getBoundingClientRect().height || 0);
            if (Math.abs(difference) < 1) break;
            if (chartHeight > 0 && chartPanel && !chartPanel.hidden) {
              chartPanel.style.height = `${Math.max(CHART_MIN_HEIGHT, chartPanel.getBoundingClientRect().height + difference)}px`;
            } else {
              const currentMax = parseFloat(escalationScroll.style.maxHeight) || escalationScroll.getBoundingClientRect().height;
              escalationScroll.style.maxHeight = `${Math.max(1, Math.ceil(currentMax + difference))}px`;
            }
          }
          if (chartShown) syncChartGeometry();
        } else {
          const scrollHeight = activityScroll.getBoundingClientRect().height;
          const targetScrollHeight = Math.max(1, analysisHeight - activityChrome);
          fitTableScroll(
            activityScroll,
            activityRowSelector,
            activityVisibleRows,
            expandedDetailHeight,
            targetScrollHeight
          );
          const currentPanelHeight = activityPanel.getBoundingClientRect().height;
          const difference = analysisHeight - currentPanelHeight;
          if (Math.abs(difference) >= 1) {
            const currentMax = parseFloat(activityScroll.style.maxHeight) || scrollHeight;
            activityScroll.style.maxHeight = `${Math.max(1, Math.ceil(currentMax + difference))}px`;
          }
        }
      }
    } else {
      fitTableScroll(
        activityScroll,
        ":scope > tbody > tr:not(.aho-sla-details-row)",
        ACTIVITY_VISIBLE_ROWS,
        expandedDetailHeight
      );
    }
    if (scrollTop != null) activityScroll.scrollTop = scrollTop;
    return { expandedDetailRow, activityScroll };
  };

  const render = () => {
    if (!container.contains(page)) return;
    const previousScroll = page.querySelector(".aho-office-activity .aho-office-table-scroll");
    const activityScrollTop = resetActivityScroll ? 0 : previousScroll?.scrollTop || 0;
    const shouldRevealDetail = revealExpandedDetail && !resetActivityScroll;
    resetActivityScroll = false;
    revealExpandedDetail = false;
    page.innerHTML = renderDashboard(state, {
      analysisEntering: pendingAnalysisEnter,
      detailEntering: pendingDetailEnter
    });
    observeChartBody();
    const { expandedDetailRow } = fitActivityViewport(activityScrollTop);
    if (shouldRevealDetail && expandedDetailRow) {
      expandedDetailRow.scrollIntoView({ block: "nearest" });
    }
    if (pendingAnalysisEnter) {
      afterPaint(() => {
        page.querySelector(".aho-office-activity-layout.is-analysis-entering")
          ?.classList.remove("is-analysis-entering");
        fitActivityViewport();
        pendingAnalysisEnter = false;
        analysisAnimating = false;
      });
    }
    if (pendingDetailEnter) {
      afterPaint(() => {
        const detailRow = page.querySelector(".aho-sla-details-row.is-entering");
        detailRow?.classList.remove("is-entering");
        pendingDetailEnter = false;
        window.setTimeout(() => {
          if (!container.contains(page)) return;
          fitActivityViewport();
          if (detailRow?.isConnected) detailRow.scrollIntoView({ block: "nearest" });
          detailAnimating = false;
        }, DETAIL_ENTER_MS);
      });
    }
  };

  let outsidePeriodClick = null;
  let resetActivityScroll = false;
  let revealExpandedDetail = false;

  const detailColumnsQuery = typeof window.matchMedia === "function"
    ? window.matchMedia("(min-width: 901px)")
    : null;
  let desktopDetailColumns = detailColumnsQuery?.matches ?? true;
  if (detailColumnsQuery) {
    const onDetailColumnsChange = (event) => {
      if (event.matches === desktopDetailColumns) return;
      desktopDetailColumns = event.matches;
      if (state.analysisOpen && container.contains(page)) render();
      if (event.matches && isSplitAnalysis() && !state.escalationsData) loadEscalations();
    };
    if (typeof detailColumnsQuery.addEventListener === "function") {
      detailColumnsQuery.addEventListener("change", onDetailColumnsChange);
    } else if (typeof detailColumnsQuery.addListener === "function") {
      detailColumnsQuery.addListener(onDetailColumnsChange);
    }
  }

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

  const isSplitAnalysis = () => shouldShowAhoOfficeExtras(state);

  const getEscalationsQuery = () => ({
    year: state.year,
    months: getSelectedMonths(state)
  });

  const clearEscalations = () => {
    state.escalationsData = null;
    state.escalationsLoading = false;
    state.escalationsError = "";
  };

  const clearExpandedDate = () => {
    state.expandedDate = "";
    state.detailData = null;
    state.detailLoading = false;
    state.detailRefreshing = false;
    state.detailError = "";
    state.detailRefreshError = "";
  };

  let monthDrag = null;
  let monthPointerHandled = false;
  let lastMonthAnchor = getSelectedMonths(state)[0] || new Date().getMonth() + 1;

  const paintMonthSelection = (months) => {
    const selected = new Set(months);
    page.querySelectorAll("[data-aho-office-month]").forEach((button) => {
      const value = Number(button.getAttribute("data-aho-office-month"));
      const isSelected = selected.has(value);
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });
    const label = page.querySelector("[data-aho-office-month-selection]");
    if (label) label.textContent = officePeriodLabel(state, months);
  };

  const monthRange = (start, end) => {
    const available = availableOfficeMonths(state);
    if (!available.includes(start) || !available.includes(end)) return [start].filter((month) => available.includes(month));
    const from = Math.min(start, end);
    const to = Math.max(start, end);
    return available.filter((month) => month >= from && month <= to);
  };

  const commitMonthSelection = (months) => {
    const selected = months.length ? months : getSelectedMonths(state);
    closePeriod();
    state.months = new Set(selected);
    state.page = 1;
    resetActivityScroll = true;
    clearExpandedDate();
    state.analysisData = null;
    clearEscalations();
    render();
    if (state.analysisOpen) loadAnalysis();
    if (isSplitAnalysis()) loadEscalations();
    page.querySelector("[data-aho-office-period-toggle]")?.focus();
  };

  const getDetailQuery = (dateKey = state.expandedDate) => ({
    year: state.year,
    month: getSelectedMonths(state)[0],
    dateKey,
    page: 1,
    limit: DETAIL_LIMIT
  });

  const loadDetails = async (forceRefresh = false) => {
    if (!state.expandedDate) return;
    const query = getDetailQuery();
    const requestKey = `${query.year}|${getSelectedMonths(state).join(",")}|${query.dateKey}`;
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
      if (`${state.year}|${getSelectedMonths(state).join(",")}|${state.expandedDate}` !== requestKey) return;
      if (!result?.success) {
        throw new Error(result?.message || "Detail Eskalasi Aho Office gagal dimuat.");
      }
      state.detailData = result.data;
    } catch (error) {
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      if (`${state.year}|${getSelectedMonths(state).join(",")}|${state.expandedDate}` !== requestKey) return;
      const message = error.message || "Detail Eskalasi Aho Office gagal dimuat.";
      if (hasExistingData) state.detailRefreshError = message;
      else state.detailError = message;
      console.error("[aho-office-summary.js] Detail Eskalasi Aho Office gagal dimuat:", error);
    } finally {
      if (
        getSession()?.sessionToken === session.sessionToken &&
        container.contains(page) &&
        `${state.year}|${getSelectedMonths(state).join(",")}|${state.expandedDate}` === requestKey
      ) {
        state.detailLoading = false;
        state.detailRefreshing = false;
        revealExpandedDetail = true;
        render();
      }
    }
  };

  const getAnalysisQuery = () => ({ year: state.year, months: getSelectedMonths(state) });

  const loadAnalysis = async (forceRefresh = false) => {
    if (!state.analysisOpen) return;
    const query = getAnalysisQuery();
    const requestKey = `${query.year}|${query.months.join(",")}`;
    state.analysisLoading = true;
    state.analysisError = "";
    render();

    try {
      const result = await loadAhoOfficeAnalysisCached(session, query, { forceRefresh });
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      if (`${state.year}|${getSelectedMonths(state).join(",")}` !== requestKey) return;
      if (!result?.success) throw new Error(result?.message || "Analisis Eskalasi Aho Office gagal dimuat.");
      state.analysisData = result.data;
    } catch (error) {
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      if (`${state.year}|${getSelectedMonths(state).join(",")}` !== requestKey) return;
      state.analysisError = error.message || "Analisis Eskalasi Aho Office gagal dimuat.";
      console.error("[aho-office-summary.js] Analisis Eskalasi Aho Office gagal dimuat:", error);
    } finally {
      if (
        getSession()?.sessionToken === session.sessionToken &&
        container.contains(page) &&
        `${state.year}|${getSelectedMonths(state).join(",")}` === requestKey
      ) {
        state.analysisLoading = false;
        render();
      }
    }
  };

  const loadEscalations = async (forceRefresh = false) => {
    if (!isSplitAnalysis()) return;
    const query = getEscalationsQuery();
    const requestKey = `${query.year}|${query.months.join(",")}`;
    state.escalationsLoading = true;
    state.escalationsError = "";
    render();

    try {
      const result = await loadAhoOfficeEscalationsCached(session, query, { forceRefresh });
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      if (`${state.year}|${getSelectedMonths(state).join(",")}` !== requestKey) return;
      if (!result?.success) throw new Error(result?.message || "Detail Eskalasi Aho Office gagal dimuat.");
      state.escalationsData = result.data;
    } catch (error) {
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      if (`${state.year}|${getSelectedMonths(state).join(",")}` !== requestKey) return;
      state.escalationsError = error.message || "Detail Eskalasi Aho Office gagal dimuat.";
      console.error("[aho-office-summary.js] Detail Eskalasi Aho Office gagal dimuat:", error);
    } finally {
      if (
        getSession()?.sessionToken === session.sessionToken &&
        container.contains(page) &&
        `${state.year}|${getSelectedMonths(state).join(",")}` === requestKey
      ) {
        state.escalationsLoading = false;
        render();
      }
    }
  };

  const closeAnalysis = () => {
    state.analysisOpen = false;
    state.analysisLoading = false;
    state.analysisError = "";
    clearEscalations();
    render();
    page.querySelector("[data-aho-office-analysis-toggle]")?.focus();
  };

  const toggleAnalysis = () => {
    if (analysisAnimating) return;
    if (state.analysisOpen) {
      const layout = page.querySelector(".aho-office-activity-layout");
      if (!layout || prefersReducedMotion()) {
        closeAnalysis();
        return;
      }
      analysisAnimating = true;
      layout.classList.add("is-analysis-closing");
      window.setTimeout(() => {
        if (!container.contains(page)) return;
        closeAnalysis();
        analysisAnimating = false;
      }, ANALYSIS_EXIT_MS);
      return;
    }

    const months = getSelectedMonths(state);
    const cached = getAhoOfficeAnalysisCache(session, getAnalysisQuery());
    const matches = cached && cached.year === state.year &&
      (Array.isArray(cached.months) ? sameOfficeMonths(cached.months, months) : cached.month === months[0]);
    state.analysisOpen = true;
    state.analysisData = matches ? cached : null;
    state.analysisLoading = !matches;
    state.analysisError = "";
    const splitAnalysis = isSplitAnalysis();
    const cachedEscalations = splitAnalysis
      ? getAhoOfficeEscalationsCache(session, getEscalationsQuery())
      : null;
    const escalationMatches = cachedEscalations && cachedEscalations.year === state.year &&
      sameOfficeMonths(cachedEscalations.months, months);
    state.escalationsData = escalationMatches ? cachedEscalations : null;
    state.escalationsLoading = splitAnalysis && !escalationMatches;
    state.escalationsError = "";
    pendingAnalysisEnter = !prefersReducedMotion();
    analysisAnimating = pendingAnalysisEnter;
    render();
    loadAnalysis();
    if (splitAnalysis) loadEscalations();
    page.querySelector("[data-aho-office-analysis-close]")?.focus();
  };

  const collapseDateDetails = (dateKey) => {
    clearExpandedDate();
    render();
    page.querySelector(`[data-aho-office-details="${dateKey}"]`)?.focus();
  };

  const toggleDateDetails = (dateKey) => {
    if (detailAnimating) return;
    const willExpand = state.expandedDate !== dateKey;
    if (!willExpand) {
      const detailRow = page.querySelector(".aho-sla-details-row.is-expanded");
      if (!detailRow || prefersReducedMotion()) {
        collapseDateDetails(dateKey);
        return;
      }
      detailAnimating = true;
      detailRow.classList.add("is-collapsing");
      window.setTimeout(() => {
        if (!container.contains(page)) return;
        collapseDateDetails(dateKey);
        detailAnimating = false;
      }, DETAIL_EXIT_MS);
      return;
    }

    state.expandedDate = dateKey;
    state.detailData = getAhoOfficeDetailsCache(session, getDetailQuery(dateKey));
    state.detailLoading = !state.detailData;
    state.detailRefreshing = Boolean(state.detailData);
    state.detailError = "";
    state.detailRefreshError = "";
    pendingDetailEnter = !prefersReducedMotion();
    detailAnimating = pendingDetailEnter;
    revealExpandedDetail = true;
    render();
    loadDetails(Boolean(state.detailData));
    page.querySelector(`[data-aho-office-details="${dateKey}"]`)?.focus();
  };

  const loadSummary = async () => {
    state.loading = !state.hasLoaded;
    state.error = "";
    render();

    try {
      const result = await loadAhoOfficeSummaryCached(session);
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      if (!result?.success) {
        throw new Error(result?.message || "Data Eskalasi Aho Office tidak tersedia.");
      }
      applySummary(result.data || {});
    } catch (error) {
      if (getSession()?.sessionToken !== session.sessionToken || !container.contains(page)) return;
      state.error = error.message || "Data Eskalasi Aho Office gagal dimuat.";
      console.error("[aho-office-summary.js] Ringkasan Eskalasi Aho Office gagal dimuat:", error);
    } finally {
      if (getSession()?.sessionToken === session.sessionToken && container.contains(page)) {
        state.loading = false;
        render();
      }
    }
  };

  const applySummary = (data) => {
    if (!Array.isArray(data?.periods) || !Array.isArray(data?.summaries)) {
      throw new Error("Respons ringkasan Eskalasi Aho Office tidak valid.");
    }
    state.summaryData = data;
    state.periods = data.periods;
    state.hasLoaded = true;
    state.loading = false;
    state.error = "";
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
    closePeriod();
    state.page = 1;
    const monthsForYear = state.periods
      .filter((period) => period.year === state.year)
      .map((period) => period.month)
      .sort((a, b) => a - b);
    const retained = getSelectedMonths(state).filter((month) => monthsForYear.includes(month));
    state.months = new Set(retained.length ? retained : monthsForYear.slice(-1));
    resetActivityScroll = true;
    clearExpandedDate();
    state.analysisData = null;
    clearEscalations();
    render();
    if (state.analysisOpen) loadAnalysis();
    if (isSplitAnalysis()) loadEscalations();
    page.querySelector("[data-aho-office-year]")?.focus();
  });

  page.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const periodToggle = target?.closest("[data-aho-office-period-toggle]");
    const monthButton = target?.closest("[data-aho-office-month]");
    const detailToggle = target?.closest("[data-aho-office-details]");
    const analysisToggle = target?.closest("[data-aho-office-analysis-toggle], [data-aho-office-analysis-close]");
    const analysisRetry = target?.closest("[data-aho-office-analysis-retry]");
    const escalationRetry = target?.closest("[data-aho-office-escalation-retry]");
    const retrySummaryButton = target?.closest("[data-aho-office-refresh]");
    const retryDetailsButton = target?.closest("[data-aho-office-retry-details]");

    if (periodToggle) {
      if (state.periodOpen) closePeriod();
      else openPeriod();
      render();
      page.querySelector("[data-aho-office-period-toggle]")?.focus();
      return;
    }

    if (monthButton && !monthButton.disabled) {
      if (monthPointerHandled) return;
      const month = Number(monthButton.getAttribute("data-aho-office-month"));
      const months = event.shiftKey ? monthRange(lastMonthAnchor, month) : [month];
      lastMonthAnchor = month;
      commitMonthSelection(months);
      return;
    }

    if (target?.closest("[data-aho-page]")) {
      state.page = Number(target.closest("[data-aho-page]").getAttribute("data-aho-page")) || 1;
      render();
      return;
    }

    if (analysisToggle) {
      toggleAnalysis();
      return;
    }

    if (analysisRetry) {
      loadAnalysis(true);
      return;
    }

    if (escalationRetry) {
      loadEscalations(true);
      return;
    }

    if (detailToggle) {
      toggleDateDetails(detailToggle.getAttribute("data-aho-office-details") || "");
      return;
    }

    if (retrySummaryButton && !state.loading) {
      loadSummary();
      return;
    }

    if (retryDetailsButton) {
      loadDetails(true);
    }
  });

  const onMonthPointerMove = (event) => {
    if (!monthDrag) return;
    const fromTarget = event.target instanceof Element
      ? event.target.closest("[data-aho-office-month]")
      : null;
    const fromPoint = typeof document.elementFromPoint === "function"
      ? document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-aho-office-month]")
      : null;
    const button = fromTarget || fromPoint;
    if (!button || button.disabled) return;
    const month = Number(button.getAttribute("data-aho-office-month"));
    if (!availableOfficeMonths(state).includes(month)) return;
    monthDrag.months = monthRange(monthDrag.start, month);
    paintMonthSelection(monthDrag.months);
  };

  page.addEventListener("pointerdown", (event) => {
    const button = event.target instanceof Element
      ? event.target.closest("[data-aho-office-month]")
      : null;
    if (!button || button.disabled) return;
    const month = Number(button.getAttribute("data-aho-office-month"));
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

  page.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !state.periodOpen) return;
    closePeriod();
    render();
    page.querySelector("[data-aho-office-period-toggle]")?.focus();
  });

  const cachedData = getAhoOfficeSummaryCache(session);
  if (cachedData) {
    applySummary(cachedData);
    render();
  } else {
    loadSummary();
  }
}

function renderDashboard(state, motion = {}) {
  const summary = state.loading || state.error
    ? null
    : getViewSummary(state);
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
          <div class="aho-office-header__icon" aria-hidden="true">${icon("monitor-down", { size: 23, strokeWidth: 1.7 })}</div>
          <div>
            <span class="aho-office-header__eyebrow">RINGKASAN OPERASIONAL</span>
            <h1>Eskalasi Aho Office</h1>
            <p>Monitoring problem dan eskalasi bulanan</p>
          </div>
        </div>
        <div class="aho-office-header__actions">
          ${renderPeriodPicker(state, availableYears, availableMonths)}
        </div>
      </header>

      ${state.error ? renderErrorState(state.error) : ""}
      <section class="aho-office-stats" aria-label="Ringkasan Eskalasi Aho Office" aria-busy="${state.loading}">
        ${renderStatCard("file-warning", "Total problem", summary ? NUMBER_FORMAT.format(summary.totalProblems) : "—", "problems", "", state.loading, state.loading ? "" : getOfficeStatNoteHtml(state, "totalProblems"))}
        ${renderStatCard("trending-up", "Total eskalasi", summary ? NUMBER_FORMAT.format(summary.totalEscalations) : "—", "escalations", "", state.loading, state.loading ? "" : getOfficeStatNoteHtml(state, "totalEscalations"))}
        ${renderInputTargetCard(summary, state)}
        ${renderRatioCard(summary, state)}
      </section>

      ${state.loading ? `
        <div class="aho-office-content" aria-busy="true">
          ${renderActivitySkeleton(state)}
        </div>
      ` : ""}
      ${!state.loading && !state.error ? `
        <div class="aho-office-content">
          ${renderActivityTable(summary, state, motion)}
        </div>
      ` : ""}
    </div>
  `;
}

function renderPeriodPicker(state, availableYears, availableMonths) {
  const label = state.loading
    ? "Memuat periode..."
    : officePeriodLabel(state);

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
            <p>Klik untuk satu bulan, atau tahan dan geser untuk rentang bulan.</p>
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
            const selected = state.months.has(month.value);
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
        <p class="aho-office-period__selection" data-aho-office-month-selection aria-live="polite">
          ${escapeHtml(label)}
        </p>
      </div>
    </div>
  `;
}

function renderStatCard(iconName, label, value, modifier, note, loading, noteHtml = "") {
  return `
    <article class="aho-office-stat aho-office-stat--${modifier}" aria-busy="${loading}">
      <span class="aho-office-stat__icon" aria-hidden="true">${icon(iconName, { size: 24, strokeWidth: 1.9 })}</span>
      <div class="aho-office-stat__content">
        <span>${label}</span>
        <strong>${loading
          ? '<span class="skeleton aho-office-skeleton-value" aria-hidden="true"></span>'
          : escapeHtml(value)}</strong>
        ${noteHtml || `<small>${note}</small>`}
      </div>
    </article>
  `;
}

function getOfficeStatNoteHtml(state, key) {
  const months = getSelectedMonths(state);
  if (months.length > 1) {
    const label = `Periode ${formatAhoOfficeMonth(months[0])}–${formatAhoOfficeMonth(months[months.length - 1])} ${state.year}`;
    return `<small class="aho-office-stat__trend is-muted"><span class="aho-office-stat__trend-value">${escapeHtml(label)}</span></small>`;
  }
  const month = months[0];
  if (!month) return "";
  const prevYear = month === 1 ? state.year - 1 : state.year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevSummary = (state.summaryData?.summaries || [])
    .find((item) => item.year === prevYear && item.month === prevMonth);
  const current = state.summaryData?.summaries?.find(
    (item) => item.year === state.year && item.month === month
  )?.[key];
  const previous = prevSummary?.[key];
  if (current == null || previous == null) return "";
  const diff = current - previous;
  const prevLabel = formatAhoOfficeMonth(prevMonth);
  if (Math.abs(diff) < 1e-9) {
    return `<small class="aho-office-stat__trend is-flat"><span class="aho-office-stat__trend-value">Sama dgn ${escapeHtml(prevLabel)}</span></small>`;
  }
  const percent = Math.abs((diff / (previous || 1)) * 100);
  const formatted = percent >= 100 ? Math.round(percent) : Math.round(percent * 10) / 10;
  const isUp = diff > 0;
  return `<small class="aho-office-stat__trend is-${isUp ? "up" : "down"}"><span class="aho-office-stat__trend-value">${isUp ? "↑" : "↓"} ${escapeHtml(NUMBER_FORMAT.format(formatted))}%</span> <span class="aho-office-stat__trend-compare">vs ${escapeHtml(prevLabel)}</span></small>`;
}

function renderInputTargetCard(summary, state) {
  const totalInput = Number(summary?.totalProblems) || 0;
  const targetInput = Number(summary?.targetInput) || 0;
  const shortage = Math.max(0, targetInput - totalInput);
  const percent = targetInput > 0
    ? Math.min(100, Math.round((totalInput / targetInput) * 100))
    : (totalInput > 0 ? 100 : 0);
  const badgeValue = shortage > 0 ? `-${NUMBER_FORMAT.format(shortage)}` : `+${NUMBER_FORMAT.format(Math.max(0, totalInput - targetInput))}`;
  const badgeTone = shortage > 0 ? "danger" : "ok";

  return `
    <article class="aho-office-stat aho-office-stat--input aho-office-stat--input-target" aria-busy="${state.loading}">
      <span class="aho-office-stat__icon" aria-hidden="true">${icon("target", { size: 24, fill: "currentColor", color: "none" })}</span>
      <div class="aho-office-stat__content aho-office-stat__content--input">
        <span>Target inputan</span>
        <strong>${state.loading
          ? '<span class="skeleton aho-office-skeleton-value" aria-hidden="true"></span>'
          : `${escapeHtml(NUMBER_FORMAT.format(totalInput))}<span class="aho-office-input-target"> / ${escapeHtml(NUMBER_FORMAT.format(targetInput))}</span>`}</strong>
        <div class="aho-office-input-meta">
          <span class="aho-office-input-bar" aria-hidden="true"><span class="aho-office-input-bar__fill" style="width:${percent}%"></span></span>
          <span class="aho-office-input-badge aho-office-input-badge--${badgeTone}">${escapeHtml(badgeValue)} ${icon(shortage > 0 ? "alert" : "check-circle", { size: 10, strokeWidth: 2.4 })}</span>
        </div>
        <small>Kekurangan input: ${escapeHtml(NUMBER_FORMAT.format(shortage))} data</small>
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
        <strong>Data Eskalasi Aho Office belum dapat ditampilkan</strong>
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

function renderRibbonButton(state) {
  const open = Boolean(state.analysisOpen);
  return `
    <button
      class="aho-office-ribbon"
      type="button"
      data-aho-office-analysis-toggle
      aria-expanded="${open}"
      aria-controls="ahoOfficeAnalysis"
      aria-label="${open ? "Tutup analisis data AHO" : "Buka analisis data AHO"}"
    >
      <span class="aho-office-ribbon__shape" aria-hidden="true">
        <svg class="aho-office-ribbon__svg" viewBox="0 0 124 40" preserveAspectRatio="none" focusable="false">
          <defs>
            <linearGradient id="ahoRibbonBody" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#60A5FA" />
              <stop offset="52%" stop-color="#2563EB" />
              <stop offset="100%" stop-color="#173EA8" />
            </linearGradient>
          </defs>
          <path d="M18 0 L124 0 L124 40 L18 40 L0 20 Z" fill="url(#ahoRibbonBody)" />
        </svg>
      </span>
      <span class="aho-office-ribbon__content">
        ${icon("users", { size: 13, color: "#ffffff", strokeWidth: 2.2 })}
        <span class="aho-office-ribbon__text">Detail</span>
      </span>
    </button>
  `;
}

function renderAchHeader(state) {
  return `<th scope="col" class="aho-office-activity-table__ach">
    <span>Ach solving time</span>
    ${renderRibbonButton(state)}
  </th>`;
}

function renderActivitySkeleton(state) {
  const monthlyMode = getSelectedMonths(state).length > 1;
  const skeletonWidths = monthlyMode
    ? [60, 54, 32, 28, 28, 34]
    : [60, 54, 32, 28, 34];
  const skeletonRows = Array.from({ length: 7 }, (_, index) => `
    <tr class="aho-office-table__skeleton-row">
      ${skeletonWidths.map((width, column) => `
        <td><span class="skeleton aho-office-table__skeleton-bar" style="width:${column > 1 ? width + (index % 3) * 8 : width}%"></span></td>
      `).join("")}
    </tr>
  `).join("");

  return `
    <section class="aho-office-panel aho-office-activity aho-office-activity--loading" id="ahoOfficeActivity"
      aria-labelledby="ahoOfficeActivityTitle" aria-busy="true" role="status">
      <header class="aho-office-panel__header">
        <span class="aho-office-panel__icon aho-office-panel__icon--blue" aria-hidden="true">${icon("calendar", { size: 20 })}</span>
        <div>
          <h2 id="ahoOfficeActivityTitle">Aktivitas problem per ${monthlyMode ? "bulan" : "tanggal"}</h2>
          <p>Memuat ${escapeHtml(officePeriodLabel(state))} dari Master Eskalasi Aho Office...</p>
        </div>
      </header>
      <div class="aho-office-activity__table-area">
        <div class="aho-office-table-scroll">
          <table class="aho-office-table aho-office-activity-table${monthlyMode ? " aho-office-activity-table--monthly" : ""}">
            <thead>
              <tr>
                <th scope="col">No</th>
                <th scope="col">${monthlyMode ? "Bulan" : "Tanggal"}</th>
                <th scope="col">Total problem</th>
                ${monthlyMode ? `<th scope="col">Total eskalasi</th>` : ""}
                <th scope="col">PIC Problem</th>
                ${renderAchHeader(state)}
              </tr>
            </thead>
            <tbody>${skeletonRows}</tbody>
          </table>
        </div>
      </div>
      <span class="aho-office-sr-only">Memuat data Eskalasi Aho Office.</span>
    </section>
  `;
}

function renderActivityTable(summary, state, motion = {}) {
  const allRows = summary?.rows || [];
  const monthlyMode = getSelectedMonths(state).length > 1;
  const splitMode = shouldShowAhoOfficeExtras(state);
  const pageCount = Math.ceil(allRows.length / PAGE_SIZE);
  const page = Math.min(Math.max(state.page, 1), Math.max(pageCount, 1));
  const start = (page - 1) * PAGE_SIZE;
  const rows = allRows.slice(start, start + PAGE_SIZE);
  const rangeLabel = allRows.length
    ? `Menampilkan ${start + 1}–${Math.min(start + PAGE_SIZE, allRows.length)} dari ${allRows.length} ${monthlyMode ? "bulan" : "tanggal"}`
    : "";

  return `
    <div class="aho-office-activity-layout${state.analysisOpen ? " is-analysis-open" : ""}${motion.analysisEntering ? " is-analysis-entering" : ""}">
      <div class="aho-office-left-column">
      <section class="aho-office-panel aho-office-activity" id="ahoOfficeActivity" aria-labelledby="ahoOfficeActivityTitle">
        <header class="aho-office-panel__header${splitMode ? " aho-office-activity-header--split" : ""}">
          <span class="aho-office-panel__icon aho-office-panel__icon--blue" aria-hidden="true">${icon("calendar", { size: 20 })}</span>
        <div>
          <h2 id="ahoOfficeActivityTitle">Aktivitas problem per ${monthlyMode ? "bulan" : "tanggal"}</h2>
          <p>${escapeHtml(officePeriodLabel(state))} · ${NUMBER_FORMAT.format(summary?.totalProblems || 0)} problem</p>
        </div>
      </header>

      <div class="aho-office-activity__table-area">
        <div class="aho-office-table-scroll">
          <table class="aho-office-table aho-office-activity-table${monthlyMode ? " aho-office-activity-table--monthly" : ""} aho-sla-table">
            <thead>
              <tr>
                <th scope="col">No</th>
                <th scope="col">${monthlyMode ? "Bulan" : "Tanggal"}</th>
                <th scope="col">Total problem</th>
                ${monthlyMode ? `<th scope="col">Total eskalasi</th>` : ""}
                <th scope="col">PIC Problem</th>
                ${renderAchHeader(state)}
              </tr>
            </thead>
            ${allRows.length ? `
              <tbody>
                ${rows.map((row, index) => `
                  ${renderActivityRow(row, state, start + index + 1)}
                  ${monthlyMode ? "" : renderOfficeDetailsRow(row, state, motion)}
                `).join("")}
              </tbody>
            ` : ""}
          </table>
        </div>
      </div>

      ${allRows.length ? `
        <footer class="mpc-table__footer${monthlyMode ? " aho-office-activity-footer--monthly" : ""}${splitMode ? " aho-office-activity-footer--split" : ""}">
          ${monthlyMode ? "" : `<div class="mpc-table__count" aria-live="polite">${rangeLabel}</div>`}
          <div class="mpc-table__footer-right">
            ${pageCount > 1 ? renderPagination(page, pageCount) : ""}
          </div>
        </footer>
      ` : `
        <div class="aho-office-empty">
          <span aria-hidden="true">${icon("inbox", { size: 22 })}</span>
          <strong>Belum ada problem pada periode ini</strong>
          <p>Pilih bulan atau tahun lain yang tersedia untuk melihat data.</p>
        </div>
      `}
      </section>
      ${renderAhoOfficeEscalationCard(state)}
      ${renderAhoOfficeMonthlyChart(state)}
      </div>
      ${renderAnalysisPanel(state)}
    </div>
  `;
}

function renderAnalysisBars(items, tone) {
  if (!items?.length) {
    return `<p class="aho-office-analysis__empty">Tidak ada data pada periode ini.</p>`;
  }
  const max = Math.max(...items.map((item) => Number(item.count) || 0), 1);
  return `
    <ul class="aho-office-analysis__bars aho-office-analysis__bars--${tone}">
      ${items.map((item) => `
        <li>
          <span class="aho-office-analysis__bar-label">${escapeHtml(item.name)}</span>
          <span class="aho-office-analysis__bar-cell"><span class="aho-office-analysis__bar-track"><span class="aho-office-analysis__bar-fill" style="width:${Math.max(4, Math.round((Number(item.count) || 0) / max * 100))}%"></span></span></span>
          <strong>${NUMBER_FORMAT.format(Number(item.count) || 0)}</strong>
        </li>
      `).join("")}
    </ul>
  `;
}

function getAnalysisPicTotals(pics) {
  const rows = Array.isArray(pics) ? pics : [];
  const sum = (key) => rows.reduce((total, row) => total + (Number(row?.[key]) || 0), 0);
  const durations = rows
    .map((row) => Number(row?.achSolvingTime))
    .filter((value) => Number.isFinite(value));
  return {
    warehouse: sum("warehouse"),
    office: sum("office"),
    total: sum("total"),
    achSolvingTime: durations.length
      ? durations.reduce((total, value) => total + value, 0) / durations.length
      : null
  };
}

function renderAhoOfficeEscalationCard(state) {
  if (!shouldShowAhoOfficeExtras(state)) return "";
  const data = state.escalationsData;
  const months = getSelectedMonths(state);
  const matches = data && data.year === state.year && sameOfficeMonths(data.months, months);
  const items = matches && Array.isArray(data.items) ? data.items : [];
  let content;

  if (state.escalationsLoading) {
    content = `
      <table class="aho-office-table aho-office-escalation__table">
        <thead><tr>
          <th scope="col">No</th><th scope="col">No. Problem</th>
          <th scope="col">Problem time</th><th scope="col">User Name</th><th scope="col">Dept</th>
          <th scope="col">PIC Problem</th><th scope="col">Solving time</th>
        </tr></thead>
        <tbody>${renderOfficeDetailSkeletonRows(7)}</tbody>
      </table>`;
  } else if (state.escalationsError) {
    content = `
      <div class="aho-office-escalation__empty" role="alert">
        ${escapeHtml(state.escalationsError)}
        <button class="aho-office-button" type="button" data-aho-office-escalation-retry>Muat ulang</button>
      </div>`;
  } else if (!items.length) {
    content = `<div class="aho-office-escalation__empty">Tidak ada eskalasi pada periode ini.</div>`;
  } else {
    content = `
      <table class="aho-office-table aho-office-escalation__table">
        <thead><tr>
          <th scope="col">No</th><th scope="col">No. Problem</th>
          <th scope="col">Problem time</th><th scope="col">User Name</th><th scope="col">Dept</th>
          <th scope="col">PIC Problem</th><th scope="col">Solving time</th>
        </tr></thead>
        <tbody>
          ${items.map((item, index) => `
            <tr>
              <td data-label="No">${index + 1}</td>
              <td data-label="No. Problem" class="aho-office-escalation__problem" data-tooltip="${escapeHtml(item?.information || "")}" data-tooltip-variant="gray-wide" data-tooltip-offset-x="20" data-tooltip-boundary=".aho-office-escalation" aria-label="${escapeHtml([item?.noProblem, item?.information].filter(Boolean).join(": "))}">${escapeHtml(item?.noProblem || "—")}</td>
              <td data-label="Problem time">${escapeHtml(formatAhoOfficeProblemTime(item?.problemTime))}</td>
              <td data-label="User Name">${escapeHtml(item?.userName || "—")}</td>
              <td data-label="Dept">${escapeHtml(item?.dept || "—")}</td>
              <td data-label="PIC Problem">${escapeHtml(item?.picProblem || "—")}</td>
              <td data-label="Solving time">${item?.slaAho ? escapeHtml(formatAhoSlaDuration(item.slaAho)) : "—"}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>`;
  }

  return `
    <section class="aho-office-panel aho-office-escalation" id="ahoOfficeEscalation"
      aria-labelledby="ahoOfficeEscalationTitle">
      <header class="aho-office-panel__header aho-office-escalation__header">
        <span class="aho-office-panel__icon aho-office-panel__icon--danger" aria-hidden="true">${icon("alert-circle", { size: 20 })}</span>
        <div>
          <h2 id="ahoOfficeEscalationTitle">Detail Eskalasi</h2>
          <p>${matches ? NUMBER_FORMAT.format(data.total || items.length) : "—"} eskalasi · ${months.length} bulan</p>
        </div>
      </header>
      <div class="aho-office-escalation__table-area">
        <div class="aho-office-table-scroll">${content}</div>
      </div>
      <footer class="mpc-table__footer aho-office-activity-footer--split aho-office-escalation__footer" hidden></footer>
    </section>`;
}

function getAhoOfficeMonthlyChartData(state) {
  return MONTHS.map((month) => {
    const summary = (state.summaryData?.summaries || [])
      .find((item) => item.year === state.year && item.month === month.value);
    return {
      label: month.label,
      problems: Number(summary?.totalProblems) || 0,
      escalations: Number(summary?.totalEscalations) || 0
    };
  });
}

function renderAhoOfficeMonthlyChart(state) {
  if (!shouldShowAhoOfficeExtras(state)) return "";
  const escalationCount = Number(state.escalationsData?.total) ||
    (Array.isArray(state.escalationsData?.items) ? state.escalationsData.items.length : 0);
  if (escalationCount > CHART_MAX_ESCALATIONS) return "";

  const data = getAhoOfficeMonthlyChartData(state);
  const maxProblems = Math.max(...data.map((item) => item.problems), 0);
  const niceMax = Math.max(5, Math.ceil(maxProblems / 5) * 5);
  const maxEscalations = Math.max(...data.map((item) => item.escalations), 1);
  const width = Math.max(240, Number(state.chartSize?.width) || 560);
  const height = Math.max(90, Number(state.chartSize?.height) || 150);
  const left = 40;
  const right = 10;
  const top = 14;
  const bottom = Math.max(20, Math.min(30, height * 0.2));
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const baseline = top + plotHeight;
  const labelY = Math.min(height - 5, baseline + bottom * 0.62);
  const step = plotWidth / data.length;
  const barWidth = Math.max(4, Math.min(step * 0.44, 30));
  const barRadius = Math.max(1, Math.min(4, barWidth * 0.25));
  const labelFont = Math.max(6.5, Math.min(9, step * 0.2));
  const showValues = plotHeight >= 95;
  const yForProblems = (value) => baseline - (Math.max(0, value) / niceMax) * plotHeight;
  const yForEscalations = (value) => baseline - (Math.max(0, value) / maxEscalations) * plotHeight;
  const tickCount = 4;
  const grid = Array.from({ length: tickCount + 1 }, (_, index) => {
    const value = niceMax - (niceMax / tickCount) * index;
    const y = yForProblems(value);
    return `
      <line x1="${left}" y1="${y.toFixed(1)}" x2="${width - right}" y2="${y.toFixed(1)}" class="aho-office-chart__grid" />
      <text x="${left - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" class="aho-office-chart__tick">${NUMBER_FORMAT.format(Math.round(value))}</text>`;
  }).join("");

  const geometry = data.map((item, index) => {
    const rawX = left + step * index + (step - barWidth) / 2;
    const x = Math.max(left, Math.min(width - right - barWidth, rawX));
    const rawTop = yForProblems(item.problems);
    const barTop = Math.max(top, Math.min(baseline - 6, rawTop));
    const barHeight = baseline - barTop;
    const radius = Math.max(1, Math.min(3.5, barHeight / 2 - 0.5));
    const pointX = x + barWidth / 2;
    const pointY = Math.max(barTop + radius, Math.min(baseline - radius, yForEscalations(item.escalations)));
    return { item, x, barTop, barHeight, radius, pointX, pointY };
  });

  const bars = geometry.map(({ item, x, barTop, barHeight }, index) => `
    <rect x="${x.toFixed(1)}" y="${barTop.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" rx="${barRadius.toFixed(1)}" class="aho-office-chart__bar" />
    ${showValues ? `<text x="${(x + barWidth / 2).toFixed(1)}" y="${(barTop - 4).toFixed(1)}" text-anchor="middle" class="aho-office-chart__value">${NUMBER_FORMAT.format(item.problems)}</text>` : ""}
    <text x="${(left + step * index + step / 2).toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" class="aho-office-chart__label" style="font-size:${labelFont.toFixed(1)}px">${escapeHtml(item.label)}</text>
  `).join("");
  const linePoints = geometry.map(({ pointX, pointY }) =>
    `${pointX.toFixed(1)},${pointY.toFixed(1)}`).join(" ");
  const points = geometry.map(({ pointX, pointY, radius }) => `
    <circle cx="${pointX.toFixed(1)}" cy="${pointY.toFixed(1)}" r="${radius.toFixed(1)}" class="aho-office-chart__point" />
  `).join("");

  return `
    <section class="aho-office-panel aho-office-chart" id="ahoOfficeMonthlyChart"
      aria-labelledby="ahoOfficeChartTitle" hidden>
      <header class="aho-office-panel__header aho-office-chart__header">
        <span class="aho-office-panel__icon aho-office-panel__icon--blue" aria-hidden="true">${icon("bar-chart-2", { size: 15 })}</span>
        <h2 id="ahoOfficeChartTitle">Rekap Problem Bulanan</h2>
        <div class="aho-office-chart__legend" aria-hidden="true">
          <span><i class="aho-office-chart__dot aho-office-chart__dot--problem"></i>Total Problem</span>
          <span><i class="aho-office-chart__dot aho-office-chart__dot--escalation"></i>Eskalasi</span>
        </div>
      </header>
      <div class="aho-office-chart__body">
        <svg viewBox="0 0 ${width.toFixed(1)} ${height.toFixed(1)}" role="img" aria-label="Grafik total problem dan eskalasi per bulan ${state.year}" preserveAspectRatio="none">
          ${grid}
          <line x1="${left}" y1="${baseline}" x2="${width - right}" y2="${baseline}" class="aho-office-chart__axis" />
          ${bars}
          <polyline points="${linePoints}" class="aho-office-chart__line" />
          ${points}
        </svg>
      </div>
    </section>`;
}

function renderAnalysisPanel(state) {
  if (!state.analysisOpen) return "";
  const period = officeAnalysisPeriodLabel(state);
  let content;
  if (state.analysisLoading) {
    content = `
      <div class="aho-office-analysis__skeleton" aria-hidden="true">
        ${Array.from({ length: 5 }, () => '<span class="skeleton aho-office-analysis__skeleton-row"></span>').join("")}
      </div>`;
  } else if (state.analysisError) {
    content = `
      <div class="aho-office-analysis__error" role="alert">
        <span>${icon("alert-circle", { size: 16 })}</span>
        <span>${escapeHtml(state.analysisError)}</span>
        <button class="aho-office-button" type="button" data-aho-office-analysis-retry>Muat ulang</button>
      </div>`;
  } else {
    const data = state.analysisData;
    const months = getSelectedMonths(state);
    const dataMatches = data && data.year === state.year &&
      (Array.isArray(data.months)
        ? sameOfficeMonths(data.months, months)
        : data.month === months[0]);
    if (!dataMatches) {
      content = `<div class="aho-office-analysis__empty">Data analisis belum tersedia.</div>`;
    } else {
      const pics = Array.isArray(data.pics) ? data.pics : [];
      const totals = getAnalysisPicTotals(pics);
      content = `
        <h3 class="aho-office-analysis__title">
          <span class="aho-office-analysis__title-icon aho-office-analysis__title-icon--pic" aria-hidden="true">${icon("usersThree", { size: 14, strokeWidth: 2 })}</span>
          Ringkasan PIC
        </h3>
        <table class="aho-office-analysis__table">
          <thead>
            <tr>
              <th scope="col">PIC Problem</th>
              <th scope="col">WH</th>
              <th scope="col">Office</th>
              <th scope="col">Total Problem</th>
              <th scope="col">Solving Time</th>
            </tr>
          </thead>
          <tbody>
            ${pics.length ? pics.map((pic) => `
              <tr>
                <td data-label="PIC Problem">${escapeHtml(pic.name)}</td>
                <td data-label="WH">${NUMBER_FORMAT.format(pic.warehouse)}</td>
                <td data-label="Office">${NUMBER_FORMAT.format(pic.office)}</td>
                <td data-label="Total Problem"><strong>${NUMBER_FORMAT.format(pic.total)}</strong></td>
                <td data-label="Solving Time">${pic.achSolvingTime == null ? "—" : escapeHtml(formatAhoSlaDuration(pic.achSolvingTime))}</td>
              </tr>
            `).join("") : `
              <tr><td colspan="5" class="aho-office-analysis__empty">Tidak ada PIC pada periode ini.</td></tr>
            `}
          </tbody>
          ${pics.length ? `
            <tfoot>
              <tr class="aho-office-analysis__total-row">
                <td data-label="Total">Total</td>
                <td data-label="WH">${NUMBER_FORMAT.format(totals.warehouse)}</td>
                <td data-label="Office">${NUMBER_FORMAT.format(totals.office)}</td>
                <td data-label="Total Problem"><strong>${NUMBER_FORMAT.format(totals.total)}</strong></td>
                <td data-label="Solving Time">${totals.achSolvingTime == null ? "—" : escapeHtml(formatAhoSlaDuration(totals.achSolvingTime))}</td>
              </tr>
            </tfoot>
          ` : ""}
        </table>
        <section class="aho-office-analysis__section aho-office-analysis__section--unit">
          <div class="aho-office-analysis__section-header">
            <span class="aho-office-analysis__title-icon aho-office-analysis__title-icon--unit" aria-hidden="true">${icon("layers", { size: 14, strokeWidth: 2 })}</span>
            <h3 class="aho-office-analysis__title">Top Unit</h3>
          </div>
          ${renderAnalysisBars(data.topSubModules, "blue")}
        </section>
        <section class="aho-office-analysis__section aho-office-analysis__section--factor">
          <div class="aho-office-analysis__section-header">
            <span class="aho-office-analysis__title-icon aho-office-analysis__title-icon--factor" aria-hidden="true">${icon("alert", { size: 14, strokeWidth: 2 })}</span>
            <h3 class="aho-office-analysis__title">Faktor Problem</h3>
          </div>
          ${renderAnalysisBars(data.faktorProblems, "orange")}
        </section>
      `;
    }
  }

  return `
    <aside class="aho-office-analysis" id="ahoOfficeAnalysis" aria-label="Analisis data Eskalasi Aho Office ${escapeHtml(period)}">
      <header class="aho-office-analysis__header">
        <span class="aho-office-analysis__icon" aria-hidden="true">${icon("bar-chart-2", { size: 18 })}</span>
        <div>
          <h2>Analisis data AHO</h2>
          <p>${escapeHtml(period)}</p>
        </div>
        <button class="aho-office-analysis__close" type="button" data-aho-office-analysis-close aria-label="Tutup analisis data AHO">${icon("close", { size: 18 })}</button>
      </header>
      <div class="aho-office-analysis__body">${content}</div>
    </aside>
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
      ? '<span class="mpc-table__page-ellipsis" aria-hidden="true">…</span>'
      : "";
    previousPage = page;
    return `${gap}
      <button
        class="mpc-table__page-button${page === currentPage ? " is-active" : ""}"
        type="button"
        data-aho-page="${page}"
        aria-label="Halaman ${page}"
        aria-current="${page === currentPage ? "page" : "false"}"
      >${page}</button>
    `;
  }).join("");

  return `
    <div class="mpc-table__page-actions" role="navigation" aria-label="Navigasi halaman aktivitas">
      <button
        class="mpc-table__page-button"
        type="button"
        data-aho-page="${Math.max(1, currentPage - 1)}"
        aria-label="Halaman sebelumnya"
        ${currentPage === 1 ? "disabled" : ""}
      >‹</button>
      ${pageButtons}
      <button
        class="mpc-table__page-button"
        type="button"
        data-aho-page="${Math.min(pageCount, currentPage + 1)}"
        aria-label="Halaman berikutnya"
        ${currentPage === pageCount ? "disabled" : ""}
      >›</button>
    </div>
  `;
}

function renderActivityRow(row, state, number) {
  if (row.month != null) {
    const monthLabel = `${formatAhoOfficeMonth(row.month)} ${state.year}`;
    return `
      <tr>
        <td data-label="No" class="aho-office-activity-table__number">${number}</td>
        <td data-label="Bulan">
          <span class="aho-office-month-label">
            <span class="aho-office-month-name">${escapeHtml(monthLabel)}</span>
            ${Number(row.totalEscalations) > 0 ? icon("trending-up", { size: 15, strokeWidth: 1.9, className: "aho-office-escalation-icon" }) : ""}
          </span>
        </td>
        <td data-label="Total problem"><strong class="aho-office-count">${NUMBER_FORMAT.format(row.totalProblems)}</strong></td>
        <td data-label="Total eskalasi"><span class="aho-office-count">${NUMBER_FORMAT.format(row.totalEscalations)}</span></td>
        <td data-label="PIC Problem">${NUMBER_FORMAT.format(row.activePics)}</td>
        <td data-label="Ach solving time">${row.achSolvingTime == null ? "—" : escapeHtml(formatAhoSlaDuration(row.achSolvingTime))}</td>
      </tr>
    `;
  }

  const expanded = state.expandedDate === row.dateKey;
  const dateLabel = formatAhoOfficeDateLabel(row.dateKey);

  return `
    <tr class="${expanded ? "is-selected is-expanded" : ""}">
      <td data-label="No" class="aho-office-activity-table__number">${number}</td>
      <td data-label="Tanggal">
        <button
          class="aho-sla-date-toggle"
          type="button"
          data-aho-office-details="${escapeHtml(row.dateKey)}"
          aria-expanded="${expanded}"
          aria-controls="ahoOfficeDetails-${escapeHtml(row.dateKey)}"
          aria-label="Tampilkan detail ${NUMBER_FORMAT.format(row.totalProblems)} problem pada ${escapeHtml(dateLabel)}"
        >
          <span>${escapeHtml(dateLabel)}</span>
          ${Number(row.totalEscalations) > 0 ? icon("trending-up", { size: 15, strokeWidth: 1.9, className: "aho-office-escalation-icon" }) : ""}
        </button>
      </td>
      <td data-label="Total problem"><strong class="aho-office-count">${NUMBER_FORMAT.format(row.totalProblems)}</strong></td>
      <td data-label="PIC Problem">${NUMBER_FORMAT.format(row.activePics)}</td>
      <td data-label="Ach solving time">${row.achSolvingTime == null ? "—" : escapeHtml(formatAhoSlaDuration(row.achSolvingTime))}</td>
    </tr>
  `;
}

function hasDesktopDetailColumns() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
  return window.matchMedia("(min-width: 901px)").matches;
}

function shouldShowAhoOfficeExtras(state) {
  return Boolean(
    state?.analysisOpen &&
    getSelectedMonths(state).length > 1 &&
    hasDesktopDetailColumns()
  );
}

function renderOfficeDetailsRow(row, state, motion = {}) {
  const expanded = state.expandedDate === row.dateKey;
  if (!expanded) {
    return `<tr class="aho-sla-details-row is-collapsed" aria-hidden="true"><td colspan="5"></td></tr>`;
  }

  const compactDetail = Boolean(state.analysisOpen && hasDesktopDetailColumns());
  const detailColspan = compactDetail ? 7 : 8;
  const detailData = state.detailData;
  const hasDetail = detailData?.dateKey === row.dateKey;
  const details = hasDetail ? (detailData.items || []) : [];
  const loadingRows = state.detailLoading && !hasDetail;
  const loadError = Boolean(state.detailError) && !hasDetail;
  const dateLabel = formatAhoOfficeDateLabel(row.dateKey);

  return `
    <tr class="aho-sla-details-row is-expanded${motion.detailEntering ? " is-entering" : ""}">
      <td colspan="5">
        <div class="aho-sla-details-clip">
          <div>
            <section
              class="aho-sla-details aho-office-details"
              id="ahoOfficeDetails-${escapeHtml(row.dateKey)}"
              aria-label="Detail problem ${escapeHtml(dateLabel)}"
            >
              <header class="aho-sla-details__header">
                <span class="aho-sla-details__icon">${icon("file-text", { size: 18 })}</span>
                <div>
                  <h3>Detail problem · ${escapeHtml(dateLabel)}</h3>
                  <p>${NUMBER_FORMAT.format(row.totalProblems)} problem</p>
                </div>
              </header>

              ${loadError ? `
                <div class="aho-office-details__empty" role="alert">
                  ${escapeHtml(state.detailError)}
                  <button class="aho-office-button" type="button" data-aho-office-retry-details>Muat ulang</button>
                </div>
              ` : `
              ${state.detailRefreshError ? renderRefreshWarning(state.detailRefreshError) : ""}

              <div class="aho-sla-details__table-wrap aho-office-details__table-wrap" aria-busy="${state.detailLoading || state.detailRefreshing}">
                <table class="aho-sla-details__table aho-office-details__table${compactDetail ? " is-analysis-compact" : ""}">
                  <thead>
                    <tr>
                      <th scope="col">No</th>
                      <th scope="col">No. Problem</th>
                      ${compactDetail ? "" : `<th scope="col">Sub module</th>`}
                      <th scope="col">Problem time</th>
                      <th scope="col">User Name</th>
                      <th scope="col">Dept</th>
                      <th scope="col">PIC Problem</th>
                      <th scope="col">Solving time</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${loadingRows ? renderOfficeDetailSkeletonRows(detailColspan) : details.length ? details.map((item, index) => {
                      const isEsc = isCallCenterEscalation(item?.securityLevel);
                      return `
                      <tr class="${isEsc ? "aho-office-row--escalation" : ""}">
                        <td data-label="No">${index + 1}</td>
                        <td data-label="No. Problem">${escapeHtml(item?.noProblem || "—")}</td>
                        ${compactDetail ? "" : `<td data-label="Sub module" class="aho-office-details__submodule" data-tooltip="${escapeHtml(item?.information || "")}" data-tooltip-variant="gray" aria-label="${escapeHtml([item?.subModule, item?.information].filter(Boolean).join(": "))}">${escapeHtml(item?.subModule || "—")}</td>`}
                        <td data-label="Problem time">${escapeHtml(formatAhoOfficeProblemTime(item?.problemTime))}</td>
                        <td data-label="User Name">${escapeHtml(item?.userName || "—")}</td>
                        <td data-label="Dept">${escapeHtml(item?.dept || "—")}</td>
                        <td data-label="PIC Problem">${escapeHtml(item?.picProblem || "—")}</td>
                        <td data-label="Solving time">${escapeHtml(item?.slaAho ? formatAhoSlaDuration(item.slaAho) : "—")}</td>
                      </tr>
                    `;}).join("") : `
                      <tr>
                        <td colspan="${detailColspan}" class="aho-office-details__empty">Tidak ada problem pada tanggal ini.</td>
                      </tr>
                    `}
                  </tbody>
                </table>
              </div>
              `}
            </section>
          </div>
        </div>
      </td>
    </tr>
  `;
}

function renderOfficeDetailSkeletonRows(cellCount = 8) {
  return Array.from({ length: 5 }, (_, index) => `
    <tr class="aho-office-table__skeleton-row">
      ${Array.from({ length: cellCount }, (_, cellIndex) => `
        <td><span class="skeleton aho-office-table__skeleton-bar" style="width:${40 + ((index + cellIndex) % 4) * 12}%"></span></td>
      `).join("")}
    </tr>
  `).join("");
}

function measureTableScrollHeight(scroll, rowSelector, extraHeight = 0, maxRows = Infinity) {
  if (!scroll) return 0;
  const table = scroll.querySelector("table");
  const head = table?.querySelector("thead");
  if (!head) return 0;
  const rows = Array.from(table.querySelectorAll(rowSelector) || []).slice(0, maxRows);
  const headerHeight = head.getBoundingClientRect().height;
  const bodyHeight = rows.reduce((total, row) => {
    const style = getComputedStyle(row);
    return total
      + row.getBoundingClientRect().height
      + (parseFloat(style.marginTop) || 0)
      + (parseFloat(style.marginBottom) || 0);
  }, 0);
  const style = getComputedStyle(scroll);
  const boxExtra = ["borderTopWidth", "borderBottomWidth", "paddingTop", "paddingBottom"]
    .reduce((total, prop) => total + (parseFloat(style[prop]) || 0), 0);
  return headerHeight + bodyHeight + extraHeight + boxExtra + 1;
}

function fitTableScroll(scroll, rowSelector, visibleRows = ACTIVITY_VISIBLE_ROWS, extraHeight = 0, targetHeight = null) {
  if (!scroll) return;
  const table = scroll.querySelector("table");
  const head = table?.querySelector("thead");
  const rows = Array.from(table?.querySelectorAll(rowSelector) || []);
  if (!head || !rows.length) return;
  const headerHeight = head.getBoundingClientRect().height;
  const style = getComputedStyle(scroll);
  const boxExtra = ["borderTopWidth", "borderBottomWidth", "paddingTop", "paddingBottom"]
    .reduce((total, prop) => total + (parseFloat(style[prop]) || 0), 0);
  const bodyHeight = rows
    .slice(0, visibleRows)
    .reduce((total, row) => {
      const rowStyle = getComputedStyle(row);
      return total
        + row.getBoundingClientRect().height
        + (parseFloat(rowStyle.marginTop) || 0)
        + (parseFloat(rowStyle.marginBottom) || 0);
    }, 0);
  if (headerHeight && (bodyHeight || targetHeight != null)) {
    const height = targetHeight != null
      ? Math.max(headerHeight + boxExtra, targetHeight)
      : headerHeight + bodyHeight + extraHeight + boxExtra + 1;
    scroll.style.maxHeight = `${Math.ceil(height)}px`;
  }
}

function getSelectedMonths(state) {
  return Array.from(state.months || []).sort((a, b) => a - b);
}

function availableOfficeMonths(state) {
  return Array.from(new Set(
    (state.periods || [])
      .filter((period) => period.year === state.year)
      .map((period) => period.month)
  )).sort((a, b) => a - b);
}

function sameOfficeMonths(a, b) {
  const left = Array.isArray(a) ? a.slice().sort((x, y) => x - y) : [];
  const right = Array.isArray(b) ? b.slice().sort((x, y) => x - y) : [];
  return left.length === right.length && left.every((month, index) => month === right[index]);
}

function officePoint(totalEscalations, totalProblems) {
  if (!totalProblems) return null;
  if (totalEscalations * 500 < totalProblems) return 5;
  if (totalEscalations * 250 < totalProblems * 3) return 4;
  if (totalEscalations * 250 === totalProblems * 3) return 3;
  if (totalEscalations * 1000 <= totalProblems * 17) return 2;
  return 1;
}

function officePeriodLabel(state, months = getSelectedMonths(state)) {
  if (!months.length) return `— ${state.year}`;
  if (months.length === 1) return `${formatAhoOfficeMonth(months[0])} ${state.year}`;
  const available = availableOfficeMonths(state);
  if (available.length && sameOfficeMonths(months, available)) return `Semua bulan · ${state.year}`;
  return `${months.length} bulan · ${state.year}`;
}

function officeAnalysisPeriodLabel(state, months = getSelectedMonths(state)) {
  if (!months.length) return `— ${state.year}`;
  if (months.length === 1) return `${formatAhoOfficeMonth(months[0])} ${state.year}`;
  return `${formatAhoOfficeMonth(months[0])}–${formatAhoOfficeMonth(months[months.length - 1])} ${state.year}`;
}

function getSelectedSummaries(state) {
  const months = getSelectedMonths(state);
  return (state.summaryData?.summaries || [])
    .filter((summary) => summary.year === state.year && months.includes(summary.month))
    .sort((a, b) => a.month - b.month);
}

function getCombinedSummary(state) {
  const months = getSelectedMonths(state);
  const summaries = getSelectedSummaries(state);
  const totalProblems = summaries.reduce((sum, item) => sum + (item.totalProblems || 0), 0);
  const totalEscalations = summaries.reduce((sum, item) => sum + (item.totalEscalations || 0), 0);
  const rows = summaries.map((item) => {
    const times = (item.rows || [])
      .map((row) => row.achSolvingTime)
      .filter((value) => value != null);
    const averageTime = times.length
      ? Math.round((times.reduce((sum, value) => sum + value, 0) / times.length) * 10) / 10
      : null;
    return {
      month: item.month,
      monthKey: `${item.year}-${String(item.month).padStart(2, "0")}`,
      totalProblems: item.totalProblems || 0,
      totalEscalations: item.totalEscalations || 0,
      activePics: item.activePics ?? Math.max(0, ...(item.rows || []).map((row) => row.activePics || 0)),
      achSolvingTime: item.achSolvingTime ?? averageTime
    };
  });

  return {
    year: state.year,
    months,
    totalProblems,
    totalEscalations,
    targetInput: summaries.reduce((sum, item) => sum + (item.targetInput || 0), 0),
    ratio: totalProblems ? totalEscalations / totalProblems : null,
    point: officePoint(totalEscalations, totalProblems),
    rows
  };
}

function getSelectedSummary(state) {
  return getSelectedSummaries(state)[0] || {
    year: state.year,
    month: getSelectedMonths(state)[0] || new Date().getMonth() + 1,
    totalProblems: 0,
    totalEscalations: 0,
    targetInput: 0,
    ratio: null,
    point: null,
    rows: []
  };
}

function getViewSummary(state) {
  return getSelectedMonths(state).length > 1 ? getCombinedSummary(state) : getSelectedSummary(state);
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
