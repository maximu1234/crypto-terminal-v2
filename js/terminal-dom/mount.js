/**
 * Стакан Терминала. Только .app, только Bybit, только одна ячейка графика.
 * Страница с несколькими стаканами сюда не входит.
 */
import { getActiveExchangeId } from "../exchanges/context.js?v=16fdeacc";
import { EXCHANGE_CHANGED_EVENT } from "../exchanges/context.js?v=16fdeacc";
import {
  getTerminalLayoutCount
} from "../terminal-multi-chart.js?v=c7259470";
import { createMarketHub } from "./market-feed.js?v=4b507474";
import { createDomView } from "./dom-view.js?v=01640235";
import { createDomTrade } from "./dom-trade.js?v=b22c8313";
import { setTerminalDomKeyHandlers } from "./keys.js?v=540d9355";
import { normalizeSymbol } from "./price-math.js?v=a12a175e";
import { getActiveTradeVolumeUsdt } from "../trade/bybit/volume-presets.js?v=3784b66c";
import { moveTerminalChartLevel, onTerminalChartLevels, withAlertLevels } from "./chart-levels.js?v=cab8163a";

const ENABLED_KEY = "scalping_dom_enabled_v1";
const LOOK_KEY = "terminal_dom_look_v1";
const WIDTH_KEY = "terminal_dom_width_v1";
const SPLITTER = 4;

export function mountTerminalDom() {
  if (!window.cryptoTerminalDesktop?.isDesktop) return;
  if (!document.body.classList.contains("terminal-page")) return;

  const hub = createMarketHub();
  let symbol = readSymbol();
  let view = null;
  let column = null;
  let timer = 0;
  let accountKey = "";
  let vDown = false;
  let cDown = false;
  let resizeDrag = null;
  let resizeObserver = null;
  let chartLevels = [];
  let drawingLevels = [];

  const trade = createDomTrade(() => symbol);

  function enabled() {
    try {
      return localStorage.getItem(ENABLED_KEY) === "1";
    } catch {
      return false;
    }
  }

  function singleCell() {
    if (document.body.classList.contains("coins-multi-chart-on")) return false;
    try {
      return getTerminalLayoutCount() <= 1;
    } catch {
      return true;
    }
  }

  function bybit() {
    return getActiveExchangeId() === "bybit";
  }

  function live() {
    return !!(column && bybit() && singleCell() && enabled());
  }

  function apply() {
    const show = enabled() && bybit() && singleCell();
    if (!show) {
      hideColumn();
      hub.stop();
      setTerminalDomKeyHandlers(null);
      return;
    }
    const wasOpen = !!column?.isConnected;
    ensureToggle();
    ensureColumn();
    hub.start();
    if (!wasOpen) retarget(symbol);
    else hub.setForeground([symbol]);
    setTerminalDomKeyHandlers({ down: onKeyDown, up: onKeyUp, blur: releaseMods });
  }

  function ensureColumn() {
    if (column?.isConnected) return;
    const panes = document.getElementById("charts-stack-panes");
    const host = panes?.parentElement;
    if (!panes || !host) return;
    column = document.createElement("aside");
    column.className = "terminal-dom-column";
    column.style.width = `${readWidth() + SPLITTER}px`;
    const handle = document.createElement("div");
    handle.className = "terminal-dom-resize";
    handle.title = "Ширина стакана";
    const body = document.createElement("div");
    body.className = "terminal-dom-body";
    column.append(handle, body);
    panes.insertAdjacentElement("afterend", column);
    view = createDomView(body, {
      onCommand: (command) => {
        void trade.handle(command, activeStake());
      },
      onBookWidth: (book) => {
        const min = Math.ceil(book + 16 + SPLITTER);
        column.style.minWidth = `${min}px`;
        if (column.getBoundingClientRect().width < min) {
          column.style.width = `${min}px`;
        }
      },
      onLook: saveLook,
      onChartLevelMove: (move) => {
        moveTerminalChartLevel(move);
      },
      frame: () => hub.get(symbol).frame
    });
    view.applyLook(readLook());
    view.setChartLevels(chartLevels);
    handle.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      resizeDrag = {
        x: event.clientX,
        book: column.getBoundingClientRect().width - SPLITTER
      };
      handle.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    handle.addEventListener("pointermove", (event) => {
      if (!resizeDrag) return;
      const next = clamp(resizeDrag.book + (resizeDrag.x - event.clientX), 220, 1400);
      column.style.width = `${Math.round(next + SPLITTER)}px`;
    });
    const endResize = () => {
      if (!resizeDrag) return;
      resizeDrag = null;
      try {
        localStorage.setItem(WIDTH_KEY, String(Math.round(column.getBoundingClientRect().width - SPLITTER)));
      } catch {
        /* ignore */
      }
      view?.redraw();
    };
    handle.addEventListener("pointerup", endResize);
    handle.addEventListener("pointercancel", endResize);
    if (!timer) timer = window.setInterval(tick, 33);
    resizeObserver?.disconnect();
    resizeObserver = new ResizeObserver(() => view?.redraw());
    resizeObserver.observe(body);
  }

  function hideColumn() {
    releaseMods();
    resizeObserver?.disconnect();
    resizeObserver = null;
    view?.destroy();
    view = null;
    column?.remove();
    column = null;
  }

  function retarget(next) {
    const name = normalizeSymbol(next) || symbol;
    if (!name) return;
    symbol = name;
    const look = view?.captureLook() || readLook();
    delete look.scale;
    delete look.scaleSet;
    hub.retainSymbols([symbol]);
    const session = hub.get(symbol);
    view?.attach(session);
    view?.applyLook(look);
    hub.setForeground([symbol]);
    accountKey = "";
    paintChartLevels();
  }

  function paintChartLevels() {
    chartLevels = withAlertLevels(drawingLevels, symbol);
    view?.setChartLevels(chartLevels);
  }

  function tick() {
    if (!live()) return;
    const session = hub.get(symbol);
    const account = trade.readAccount();
    const key = accountSignature(account);
    if (key !== accountKey) {
      accountKey = key;
      hub.setAccount(symbol, account);
    }
    view?.pulse();
  }

  function onKeyDown(event) {
    if (!live()) return false;
    if (typing(event)) return false;
    if (event.metaKey || event.ctrlKey || event.altKey) return false;
    const frame = hub.get(symbol).frame;
    if (!frame?.bookReady) return event.code === "KeyV" || event.code === "KeyC";
    if (event.code === "KeyV") {
      if (!vDown) {
        vDown = true;
        view?.setStopArmed(true);
      }
      return true;
    }
    if (event.code === "KeyC") {
      if (!cDown) {
        cDown = true;
        view?.setProtectArmed(true);
      }
      return true;
    }
    if (event.repeat) return event.code === "KeyT" || event.code === "KeyY" || event.code === "Space";
    if (event.code === "KeyT" || event.code === "KeyY") {
      void trade.handle({
        type: "market",
        side: event.code === "KeyT" ? "Buy" : "Sell"
      }, activeStake());
      return true;
    }
    if (event.code === "Space") {
      void trade.handle({ type: "close" }, 0);
      return true;
    }
    return false;
  }

  function onKeyUp(event) {
    if (event.code === "KeyV" && vDown) {
      releaseStop();
      return true;
    }
    if (event.code === "KeyC" && cDown) {
      releaseProtect();
      return true;
    }
    return false;
  }

  function releaseStop() {
    vDown = false;
    view?.setStopArmed(false);
  }

  function releaseProtect() {
    cDown = false;
    view?.setProtectArmed(false);
  }

  function activeStake() {
    return getActiveTradeVolumeUsdt(symbol) || 0;
  }

  function releaseMods() {
    releaseStop();
    releaseProtect();
  }

  function saveLook() {
    try {
      localStorage.setItem(LOOK_KEY, JSON.stringify(view?.captureLook() || {}));
    } catch {
      /* ignore */
    }
  }

  function ensureToggle() {
    const wrap = document.querySelector("#header #header-controls .coins-layout-picker-wrap");
    if (!wrap || wrap.querySelector("#scalping-dom-header-toggle")) return;
    const label = document.createElement("label");
    label.className = "terminal-dom-toggle";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.id = "scalping-dom-header-toggle";
    input.checked = enabled();
    const text = document.createElement("span");
    text.textContent = "Стакан";
    label.append(input, text);
    const sep = document.createElement("span");
    sep.className = "terminal-dom-toggle-sep";
    wrap.insertBefore(sep, wrap.firstChild);
    wrap.insertBefore(label, wrap.firstChild);
    input.addEventListener("change", () => {
      try {
        localStorage.setItem(ENABLED_KEY, input.checked ? "1" : "0");
      } catch {
        /* ignore */
      }
      apply();
    });
  }

  const header = document.querySelector("#header");
  const observer = new MutationObserver(() => ensureToggle());
  if (header) observer.observe(header, { childList: true, subtree: true });
  ensureToggle();
  const toggleWait = window.setInterval(() => {
    ensureToggle();
    if (document.getElementById("scalping-dom-header-toggle")) {
      window.clearInterval(toggleWait);
    }
  }, 200);

  window.addEventListener("coins-chart-symbol-changed", (event) => {
    const next = normalizeSymbol(event.detail?.symbol);
    if (!next || next === symbol) return;
    symbol = next;
    if (live()) retarget(symbol);
  });
  window.addEventListener(EXCHANGE_CHANGED_EVENT, apply);
  window.addEventListener("resize", () => {
    if (document.body.classList.contains("coins-multi-chart-on") || getTerminalLayoutCount() > 1) {
      if (column) apply();
    } else if (enabled() && bybit() && !column) {
      apply();
    }
  });
  window.addEventListener("trade-cached-orders", () => {
    trade.bump();
    accountKey = "";
  });
  window.addEventListener("trade-open-positions-changed", () => {
    accountKey = "";
  });
  window.addEventListener("trade-position-updated", () => {
    accountKey = "";
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseMods();
  });

  onTerminalChartLevels((levels) => {
    drawingLevels = levels;
    paintChartLevels();
  });
  window.addEventListener("price-alerts-changed", paintChartLevels);
  apply();
}

function readSymbol() {
  const text = document.getElementById("current-symbol")?.textContent || "";
  return normalizeSymbol(text) || "BTCUSDT";
}

function readLook() {
  try {
    const raw = localStorage.getItem(LOOK_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function readWidth() {
  const width = Number(localStorage.getItem(WIDTH_KEY));
  return width >= 220 && width <= 1400 ? width : 330;
}

function accountSignature(account) {
  const orders = (account.orders || [])
    .map((order) => `${order.id}:${order.units}:${order.qty}:${order.role}`)
    .join("|");
  return `${account.positionQty}:${account.averageUnits}:${orders}`;
}

function typing(event) {
  const target = event.target;
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
