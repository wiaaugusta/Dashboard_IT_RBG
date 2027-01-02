const MIN_FONT_PX = 12;

function measureNaturalWidth(valueEl, host) {
  const probe = document.createElement("span");
  probe.className = valueEl.className;
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.pointerEvents = "none";
  probe.style.width = "max-content";
  probe.style.maxWidth = "none";
  probe.style.minWidth = "0";
  probe.style.whiteSpace = "nowrap";
  const cs = getComputedStyle(valueEl);
  probe.style.fontSize = cs.fontSize;
  probe.style.fontFamily = cs.fontFamily;
  probe.style.fontWeight = cs.fontWeight;
  probe.style.letterSpacing = cs.letterSpacing;
  probe.style.fontVariantNumeric = cs.fontVariantNumeric;
  probe.style.fontFeatureSettings = cs.fontFeatureSettings;
  probe.style.display = "inline-flex";
  probe.style.alignItems = "baseline";
  probe.style.gap = "5px";

  const main = valueEl.querySelector(".aho-sla-stat__value-main");
  const meta = valueEl.querySelector(".aho-sla-stat__value-meta");
  if (main && meta) {
    const mainProbe = document.createElement("span");
    mainProbe.textContent = main.textContent;
    mainProbe.style.whiteSpace = "nowrap";
    const divider = document.createElement("span");
    divider.className = "aho-sla-stat__divider";
    divider.setAttribute("aria-hidden", "true");
    const metaProbe = document.createElement("span");
    metaProbe.className = "aho-sla-stat__value-meta";
    metaProbe.textContent = meta.textContent;
    probe.append(mainProbe, divider, metaProbe);
  } else {
    probe.textContent = valueEl.textContent;
  }

  host.appendChild(probe);
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  return width;
}

function fitValue(valueEl) {
  valueEl.style.fontSize = "";
  const host = valueEl.closest(".aho-sla-stat__content") || valueEl.parentElement;
  if (!host) return;
  const available = host.clientWidth;
  const base = parseFloat(getComputedStyle(valueEl).fontSize);
  if (!available || !Number.isFinite(base)) return;

  const natural = Math.max(valueEl.scrollWidth, measureNaturalWidth(valueEl, host));
  if (natural <= available + 0.5 || base <= MIN_FONT_PX) return;

  const scale = available / natural;
  const fitted = Math.max(MIN_FONT_PX, Math.floor(base * scale * 2) / 2);
  if (fitted < base - 0.1) valueEl.style.fontSize = `${fitted}px`;
}

export function bindAhoStatAutofit(root) {
  if (!root || !root.isConnected) return { fit() {}, dispose() {} };
  const values = () => root.querySelectorAll("[data-aho-autofit]");

  const fitAll = () => {
    if (!root.isConnected) return;
    values().forEach(fitValue);
  };

  fitAll();
  if (document.fonts && typeof document.fonts.ready?.then === "function") {
    document.fonts.ready.then(fitAll).catch(() => {});
  }

  let observer = null;
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(fitAll);
    observer.observe(root);
    root.querySelectorAll(".aho-sla-stat").forEach((card) => observer.observe(card));
  }

  return {
    fit: fitAll,
    dispose() {
      if (observer) observer.disconnect();
    }
  };
}
