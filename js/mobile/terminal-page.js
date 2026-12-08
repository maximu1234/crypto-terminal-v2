/**
 * Phone terminal shell. Desktop and iPad stay on /terminal.html.
 */
import {
  isDominanceSymbol
} from "../dominance-series.js?v=bcc36c21";
import {
  mountMobileReadOnlyChart
} from "./chart-lite.js?v=6bf90da9";
import {
  mountMobileTerminalCoins
} from "./terminal-coins.js?v=7b28436e";
import {
  initMobileTradeLite,
  listCachedPositions,
  refreshPositions,
  fetchOpenOrders,
  cancelOpenOrder,
  openMarket,
  closeMarket,
  placePending,
  moveStop,
  moveOrder
} from "./trade-lite.js?v=ea58216f";
import {
  initMobileAlertsLite,
  createMobilePriceAlert
} from "./alerts-lite.js?v=eb8ac89d";
import {
  openMobileAccount
} from "./account.js?v=36a2ba23";
import {
  mountMobileRsiPane
} from "./terminal/rsi-pane.js?v=21a8d860";
import {
  mountMobileTradeLayer,
  pendingKinds,
  stopKindAllowed
} from "./terminal/trade-layer.js?v=8c6d4f93";

const STORAGE_SYMBOL = "mc-mobile-terminal-symbol-v1";
const STORAGE_TF = "mc-mobile-terminal-tf-v1";
const STORAGE_USDT = "mc-mobile-terminal-usdt-v1";
const DEFAULT_SYMBOL = "BTCUSDT";

const TF_OPTIONS = [
  { id: "1", label: "1m" },
  { id: "5", label: "5m" },
  { id: "15", label: "15m" },
  { id: "60", label: "1h" },
  { id: "240", label: "4h" },
  { id: "D", label: "1D" },
  { id: "W", label: "W" }
];

const DRAW_TOOLS = [
  { id: "trendline", label: "Линия" },
  { id: "channel", label: "Канал" },
  { id: "fib", label: "Фибо" },
  { id: "long", label: "Long" },
  { id: "short", label: "Short" }
];

function normalizeSymbol(raw) {
  return String(raw || "").replace(/\.P$/i, "").trim().toUpperCase();
}

function normalizeTf(value) {
  const id = String(value || "");
  return TF_OPTIONS.some((row) => row.id === id) ? id : "60";
}

function tfLabel(id) {
  return TF_OPTIONS.find((row) => row.id === id)?.label || id;
}

function loadSymbol() {
  try {
    return normalizeSymbol(localStorage.getItem(STORAGE_SYMBOL)) || DEFAULT_SYMBOL;
  } catch {
    return DEFAULT_SYMBOL;
  }
}

function loadTf() {
  try {
    return normalizeTf(localStorage.getItem(STORAGE_TF));
  } catch {
    return "60";
  }
}

function loadUsdt() {
  try {
    const n = Number(localStorage.getItem(STORAGE_USDT));
    return Number.isFinite(n) && n > 0 ? n : 50;
  } catch {
    return 50;
  }
}

export async function mountMobileTerminalPage(root) {
  let symbol = loadSymbol();
  let tf = loadTf();
  let chartMount = null;
  let rsiRangeUnsub = null;
  let tradeLayer = null;
  let drawApi = null;
  let activeTool = "";
  let sheetPrice = 0;
  let coinsUnmount = null;

  root.innerHTML = `
    <div class="mterm">
      <div class="mterm-bar">
        <button type="button" class="mterm-symbol" data-open="coins"></button>
        <button type="button" class="mterm-tf" data-open="tf">${tfLabel(tf)}</button>
        <button type="button" class="mterm-rsi" data-act="rsi" aria-pressed="false">RSI</button>
      </div>
      <div class="mterm-stage">
        <div class="mterm-price" id="mterm-price"></div>
        <div class="mterm-rsi-pane" id="mterm-rsi" hidden></div>
      </div>
      <div class="mterm-style" id="mterm-style">
        <div id="draw-style-bar" class="draw-style-float hidden">
          <button type="button" class="float-color-btn draw-color-btn" id="draw-color-btn" title="Цвет">
            <span class="color-stripe draw-color-stripe" id="draw-color-stripe"></span>
          </button>
          <button type="button" class="float-width-btn draw-width-btn" id="draw-width-btn" title="Толщина">
            <span class="width-line-preview draw-width-preview" id="draw-width-preview"></span>
            <span class="draw-width-label" id="draw-width-label">1px</span>
          </button>
          <form class="draw-position-risk hidden" id="draw-position-risk-wrap" action="#">
            <span class="draw-position-risk-label">Стоп $</span>
            <input type="number" class="draw-position-risk-input" id="draw-position-risk-usd" min="0" step="any" inputmode="decimal" enterkeyhint="done" autocomplete="off"/>
          </form>
          <button type="button" class="float-settings draw-settings-btn" id="draw-settings-btn" title="Настройки">Настройки</button>
          <button type="button" class="float-delete draw-delete-one-btn" id="draw-delete-one" title="Удалить">Удалить</button>
        </div>
        <div id="draw-color-popover" class="draw-popover draw-color-popover hidden"></div>
        <div id="draw-width-popover" class="draw-popover draw-width-popover hidden">
          <button type="button" class="width-option active" data-width="1">1px</button>
          <button type="button" class="width-option" data-width="2">2px</button>
          <button type="button" class="width-option" data-width="3">3px</button>
          <button type="button" class="width-option" data-width="4">4px</button>
        </div>
        <div id="draw-text-size-popover" class="draw-popover draw-text-size-popover hidden"></div>
        <div id="draw-settings-popover" class="draw-popover draw-settings-popover hidden"></div>
        <div id="draw-template-menu" class="draw-popover draw-template-menu hidden"></div>
        <button type="button" class="draw-style-drag" id="style-bar-drag" hidden></button>
        <button type="button" class="draw-template-btn" id="draw-template-btn" hidden></button>
        <button type="button" class="draw-text-size-btn" id="draw-text-size-btn" hidden></button>
        <span class="draw-text-size-label" id="draw-text-size-label" hidden></span>
        <button type="button" class="draw-lock-btn" id="draw-lock-btn" hidden></button>
      </div>
      <div class="mterm-tools" id="mterm-tools"></div>
      <div class="mterm-dock">
        <label class="mterm-vol">USDT
          <input id="mterm-usdt" type="number" inputmode="decimal" min="1" step="1" value="${loadUsdt()}"/>
        </label>
        <button type="button" class="mterm-buy" data-act="long">Long</button>
        <button type="button" class="mterm-sell" data-act="short">Short</button>
        <button type="button" class="mterm-close" data-act="close">Закрыть</button>
        <button type="button" class="mterm-list" data-open="orders">Позиции</button>
      </div>
      <div class="mterm-sheet hidden" id="mterm-sheet-coins">
        <div class="mterm-sheet-head"><span>Монеты</span><button type="button" data-close="coins">Закрыть</button></div>
        <div id="mterm-coins" class="mterm-sheet-body"></div>
      </div>
      <div class="mterm-sheet hidden" id="mterm-sheet-orders">
        <div class="mterm-sheet-head"><span>Позиции</span><button type="button" data-close="orders">Закрыть</button></div>
        <div id="mterm-orders" class="mterm-sheet-body"></div>
      </div>
      <div class="mterm-sheet hidden" id="mterm-sheet-place">
        <div class="mterm-sheet-head"><span id="mterm-place-title">Заявка</span><button type="button" data-close="place">Закрыть</button></div>
        <div id="mterm-place" class="mterm-sheet-body"></div>
      </div>
      <div class="mterm-tf-menu hidden" id="mterm-tf-menu"></div>
    </div>
  `;

  const priceHost = root.querySelector("#mterm-price");
  const rsiHost = root.querySelector("#mterm-rsi");
  const toolsEl = root.querySelector("#mterm-tools");
  const symbolBtn = root.querySelector(".mterm-symbol");
  const usdtInput = root.querySelector("#mterm-usdt");
  const rsi = mountMobileRsiPane(
    rsiHost,
    () => chartMount?.getCandles?.() || [],
    (time) => {
      const x = chartMount?.chart?.timeScale?.()?.timeToCoordinate?.(time);
      return Number.isFinite(x) ? x : null;
    }
  );

  for (const tool of DRAW_TOOLS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mterm-tool";
    button.dataset.tool = tool.id;
    button.textContent = tool.label;
    toolsEl.append(button);
  }

  const tfMenu = root.querySelector("#mterm-tf-menu");
  for (const row of TF_OPTIONS) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.tf = row.id;
    button.textContent = row.label;
    tfMenu.append(button);
  }

  function volumeUsdt() {
    const n = Number(usdtInput?.value);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function markPrice() {
    return chartMount?.lastClose?.() || 0;
  }

  function showSheet(name, open) {
    root.querySelector(`#mterm-sheet-${name}`)?.classList.toggle("hidden", !open);
    if (name === "place" && !open) {
      tradeLayer?.clearAim();
    }
  }

  async function reloadOrders() {
    const positions = listCachedPositions();
    let orders = [];
    try {
      orders = await fetchOpenOrders(symbol);
    } catch {
      orders = [];
    }
    tradeLayer?.setData(positions, orders);
    return orders;
  }

  function formatPx(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) {
      return "—";
    }
    const digits = n >= 1000 ? 2 : n >= 1 ? 4 : 6;
    return n.toLocaleString("en-US", { maximumFractionDigits: digits });
  }

  function openPositions() {
    return listCachedPositions().filter((row) => {
      const size = Number(row?.size);
      return Number.isFinite(size) && size > 0 && String(row?.side || "").trim();
    });
  }

  function sheetNote(text) {
    const note = document.createElement("p");
    note.className = "mterm-sheet-empty";
    note.textContent = text;
    return note;
  }

  function sheetHeading(text) {
    const heading = document.createElement("div");
    heading.className = "mterm-sheet-section";
    heading.textContent = text;
    return heading;
  }

  async function renderOrdersSheet() {
    const box = root.querySelector("#mterm-orders");
    if (!box) {
      return;
    }
    box.textContent = "Загрузка…";
    try {
      await refreshPositions();
    } catch {
      /* show the last cache */
    }
    let orders = [];
    let ordersError = "";
    try {
      orders = await fetchOpenOrders(symbol);
    } catch (err) {
      ordersError = err?.message || "Нет связи с биржей";
    }
    const positions = openPositions();
    tradeLayer?.setData(positions, orders);
    box.replaceChildren();
    box.append(sheetHeading("Открытые"));
    if (!positions.length) {
      box.append(sheetNote("Нет открытых позиций"));
    }
    for (const row of positions) {
      const sym = normalizeSymbol(row.symbol);
      const long = row.side === "Buy" || /long/i.test(String(row.side || ""));
      const pnl = Number(row.pnl);
      const line = document.createElement("div");
      line.className = "mterm-pos-row";
      const main = document.createElement("button");
      main.type = "button";
      main.className = "mterm-pos-main";
      const name = document.createElement("span");
      name.className = "mterm-pos-sym";
      name.textContent = sym;
      const side = document.createElement("span");
      side.className = `mterm-pos-side ${long ? "is-long" : "is-short"}`;
      side.textContent = long ? "Long" : "Short";
      const meta = document.createElement("span");
      meta.className = "mterm-pos-meta";
      meta.textContent = `вход ${formatPx(row.avgPrice ?? row.entryPrice)}`;
      main.append(name, side, meta);
      if (Number.isFinite(pnl)) {
        const pnlEl = document.createElement("span");
        pnlEl.className = `mterm-pos-pnl ${pnl >= 0 ? "is-up" : "is-down"}`;
        const sign = pnl > 0 ? "+" : "";
        pnlEl.textContent = `${sign}${pnl.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
        main.append(pnlEl);
      }
      main.addEventListener("click", () => {
        void selectSymbol(sym);
      });
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "Закрыть";
      closeBtn.addEventListener("click", async () => {
        try {
          await closeMarket(sym);
          await refreshPositions();
          await renderOrdersSheet();
        } catch (err) {
          window.alert(err?.message || "Не удалось закрыть позицию");
        }
      });
      line.append(main, closeBtn);
      box.append(line);
    }
    box.append(sheetHeading(`Отложенные · ${symbol}`));
    if (ordersError) {
      box.append(sheetNote(ordersError));
    } else if (!orders.length) {
      box.append(sheetNote("Нет отложенных ордеров"));
    }
    for (const order of orders) {
      const row = document.createElement("div");
      row.className = "mterm-order-row";
      const label = document.createElement("span");
      const price = order.triggerPrice || order.price || "—";
      label.textContent = `${order.side || ""} · ${order.orderType || order.type || ""} · ${price}`;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Отмена";
      button.addEventListener("click", async () => {
        try {
          await cancelOpenOrder(order);
          await renderOrdersSheet();
        } catch (err) {
          window.alert(err?.message || "Не удалось отменить");
        }
      });
      row.append(label, button);
      box.append(row);
    }
  }

  async function selectSymbol(next) {
    symbol = normalizeSymbol(next);
    try {
      localStorage.setItem(STORAGE_SYMBOL, symbol);
    } catch {
      /* ignore */
    }
    symbolBtn.textContent = symbol;
    syncIndexTradeControls();
    showSheet("orders", false);
    showSheet("coins", false);
    await mountChart();
  }

  function syncIndexTradeControls() {
    const index = isDominanceSymbol(symbol);
    for (const selector of [".mterm-buy", ".mterm-sell", ".mterm-close", ".mterm-vol"]) {
      const node = root.querySelector(selector);
      if (node) {
        node.hidden = index;
      }
    }
  }

  function openPlaceSheet(price) {
    sheetPrice = price;
    const title = root.querySelector("#mterm-place-title");
    if (title) {
      title.textContent = price.toLocaleString("en-US", { maximumFractionDigits: 8 });
    }
    const box = root.querySelector("#mterm-place");
    box.replaceChildren();
    for (const kind of pendingKinds(price, markPrice())) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mterm-place-kind";
      button.textContent = kind.label;
      button.addEventListener("click", () => {
        void submitPending(kind.id);
      });
      box.append(button);
    }
    const position = listCachedPositions().find((row) => {
      return normalizeSymbol(row?.symbol) === symbol;
    });
    if (position) {
      for (const kind of [
        { id: "sl", label: "Стоп-лосс" },
        { id: "tp", label: "Тейк-профит" }
      ]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "mterm-place-kind";
        button.textContent = kind.label;
        button.addEventListener("click", () => {
          void submitStop(position, kind.id);
        });
        box.append(button);
      }
    }
    const alertBtn = document.createElement("button");
    alertBtn.type = "button";
    alertBtn.className = "mterm-place-kind";
    alertBtn.textContent = "Алерт";
    alertBtn.addEventListener("click", () => {
      void submitAlert();
    });
    box.append(alertBtn);
    showSheet("place", true);
  }

  async function submitPending(kind) {
    const volume = volumeUsdt();
    if (!(volume > 0)) {
      window.alert("Укажите объём USDT");
      return;
    }
    try {
      const result = await placePending(symbol, kind, sheetPrice, volume, markPrice());
      if (result?.ok === false) {
        window.alert(result.message || "Биржа отклонила заявку");
        return;
      }
      showSheet("place", false);
      await reloadOrders();
    } catch (err) {
      window.alert(err?.message || "Не удалось выставить заявку");
    }
  }

  async function submitStop(position, kind) {
    const mark = Number(position?.markPrice) || markPrice();
    const side = position?.side || position?.positionSide;
    const problem = stopKindAllowed(kind, side, sheetPrice, mark);
    if (problem) {
      window.alert(problem);
      return;
    }
    try {
      const result = await moveStop(symbol, kind, sheetPrice, position);
      if (result?.ok === false) {
        window.alert(result.message || "Биржа отклонила стоп");
        return;
      }
      showSheet("place", false);
      await refreshPositions();
      await reloadOrders();
    } catch (err) {
      window.alert(err?.message || "Не удалось поставить стоп");
    }
  }

  async function submitAlert() {
    const result = await createMobilePriceAlert(symbol, sheetPrice, tf);
    if (!result?.ok) {
      if (result?.reason === "login") {
        showSheet("place", false);
        await openMobileAccount("Алерт сохранится в аккаунт. Войдите по ссылке из письма, затем создайте его ещё раз.");
        return;
      }
      window.alert(result?.reason === "telegram"
        ? "В аккаунте не подключён Telegram. Подключите его на сайте и создайте алерт ещё раз."
        : "Не удалось создать алерт");
      return;
    }
    showSheet("place", false);
  }

  function bindRsiToChart() {
    rsiRangeUnsub?.();
    rsiRangeUnsub = null;
    const chart = chartMount?.chart;
    if (!chart?.subscribeAfterDraw) {
      rsi.paint();
      return;
    }
    const onDraw = () => {
      if (rsi.isVisible()) {
        rsi.paint();
      }
    };
    chart.subscribeAfterDraw(onDraw);
    rsiRangeUnsub = () => chart.unsubscribeAfterDraw?.(onDraw);
    rsi.paint();
  }

  async function mountChart() {
    rsiRangeUnsub?.();
    rsiRangeUnsub = null;
    tradeLayer?.destroy();
    tradeLayer = null;
    try {
      drawApi?.destroy?.();
    } catch {
      /* ignore */
    }
    drawApi = null;
    chartMount?.destroy?.();
    chartMount = await mountMobileReadOnlyChart(priceHost, symbol, tf);
    if (!chartMount) {
      return;
    }
    const chartEl = priceHost.querySelector(".mobile-chart-canvas-host") || priceHost;
    try {
      const { initDrawings } = await import("../drawings.js?v=16bd2b40");
      drawApi = initDrawings({
        chart: chartMount.chart,
        series: chartMount.series,
        wrapEl: chartEl,
        getSymbol: () => symbol,
        getTf: () => tf,
        getCandles: () => chartMount?.getCandles?.() || [],
        uiRoot: root.querySelector(".mterm"),
        bindToolbar: false,
        mountStyleBar: true,
        storageKeySuffix: "phone",
        drawPriceAlerts: true,
        alertSource: "mobile"
      });
    } catch (err) {
      console.warn("[mobile drawings]", err);
    }
    tradeLayer = mountMobileTradeLayer(chartEl, {
      chart: chartMount.chart,
      series: chartMount.series,
      symbol: () => symbol,
      drawToolActive: () => !!activeTool,
      drawingAt: (x, y) => {
        try {
          return !!drawApi?.hitTestAtClient?.(x, y);
        } catch {
          return false;
        }
      },
      onLongPress: openPlaceSheet,
      onClose: async (sym) => {
        try {
          await closeMarket(sym || symbol);
          await refreshPositions();
          await reloadOrders();
        } catch (err) {
          window.alert(err?.message || "Не удалось закрыть позицию");
        }
      },
      onCancel: async (order) => {
        try {
          await cancelOpenOrder(order);
          await reloadOrders();
        } catch (err) {
          window.alert(err?.message || "Не удалось отменить");
        }
      },
      onMoveStop: async (position, kind, price) => {
        const mark = numMark(position) || markPrice();
        const side = position?.side || position?.positionSide;
        const problem = stopKindAllowed(kind, side, price, mark);
        if (problem) {
          window.alert(problem);
          return;
        }
        const result = await moveStop(symbol, kind, price, position);
        if (result?.ok === false) {
          throw new Error(result.message || "Биржа отклонила стоп");
        }
        await refreshPositions();
        await reloadOrders();
      },
      onMoveOrder: async (order, price) => {
        const result = await moveOrder(order, price);
        if (result?.ok === false) {
          throw new Error(result.message || "Биржа отклонила перенос");
        }
        await reloadOrders();
      }
    });
    activeTool = "";
    toolsEl.querySelectorAll(".mterm-tool").forEach((node) => {
      node.classList.remove("is-on");
    });
    bindRsiToChart();
    await reloadOrders();
  }

  function numMark(position) {
    const n = Number(position?.markPrice);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  symbolBtn.textContent = symbol;
  syncIndexTradeControls();
  usdtInput?.addEventListener("change", () => {
    try {
      localStorage.setItem(STORAGE_USDT, String(volumeUsdt() || 50));
    } catch {
      /* ignore */
    }
  });

  function onDrawingVolume(event) {
    const eventSymbol = String(event?.detail?.symbol || "").replace(/\.P$/i, "").trim().toUpperCase();
    if (eventSymbol && eventSymbol !== symbol) {
      return;
    }
    const volume = Math.round(Number(event?.detail?.volumeUsdt) * 100) / 100;
    if (!(volume > 0) || !usdtInput) {
      return;
    }
    usdtInput.value = String(volume);
    try {
      localStorage.setItem(STORAGE_USDT, String(volume));
    } catch {
      /* ignore */
    }
  }
  window.addEventListener("trade-apply-position-volume", onDrawingVolume);

  root.addEventListener("click", async (event) => {
    const open = event.target.closest?.("[data-open]")?.getAttribute("data-open");
    const close = event.target.closest?.("[data-close]")?.getAttribute("data-close");
    const act = event.target.closest?.("[data-act]")?.getAttribute("data-act");
    const tool = event.target.closest?.("[data-tool]")?.getAttribute("data-tool");
    const nextTf = event.target.closest?.("[data-tf]")?.getAttribute("data-tf");

    if (open === "coins") {
      showSheet("coins", true);
    }
    if (open === "orders") {
      showSheet("orders", true);
      await renderOrdersSheet();
    }
    if (open === "tf") {
      tfMenu.classList.toggle("hidden");
    }
    if (close) {
      showSheet(close, false);
    }
    if (nextTf) {
      tf = normalizeTf(nextTf);
      try {
        localStorage.setItem(STORAGE_TF, tf);
      } catch {
        /* ignore */
      }
      root.querySelector(".mterm-tf").textContent = tfLabel(tf);
      tfMenu.classList.add("hidden");
      await mountChart();
    }
    if (tool) {
      const button = event.target.closest("[data-tool]");
      const next = activeTool === tool ? "" : tool;
      activeTool = next;
      try {
        drawApi?.setTool?.(next || null);
      } catch (err) {
        console.warn("[mobile tool]", err);
      }
      toolsEl.querySelectorAll(".mterm-tool").forEach((node) => {
        node.classList.toggle("is-on", node === button && !!next);
      });
    }
    if (act === "rsi") {
      const on = !rsi.isVisible();
      rsi.setVisible(on);
      event.target.closest("[data-act]")?.setAttribute("aria-pressed", on ? "true" : "false");
    }
    if ((act === "long" || act === "short") && !isDominanceSymbol(symbol)) {
      const volume = volumeUsdt();
      if (!(volume > 0)) {
        window.alert("Укажите объём USDT");
        return;
      }
      try {
        await openMarket(symbol, act === "long" ? "Buy" : "Sell", volume, {});
        await refreshPositions();
        await reloadOrders();
      } catch (err) {
        window.alert(err?.message || "Не удалось открыть сделку");
      }
    }
    if (act === "close" && !isDominanceSymbol(symbol)) {
      try {
        await closeMarket(symbol);
        await refreshPositions();
        await reloadOrders();
      } catch (err) {
        window.alert(err?.message || "Не удалось закрыть позицию");
      }
    }
  });

  await initMobileAlertsLite();
  const trade = await initMobileTradeLite();
  if (!trade?.ok) {
    console.warn("[mobile trade]", trade?.reason || "off");
  }

  coinsUnmount = await mountMobileTerminalCoins(root.querySelector("#mterm-coins"), {
    getActiveSymbol: () => symbol,
    onPickSymbol: (next) => selectSymbol(next)
  });

  await mountChart();
  const poll = setInterval(() => {
    rsi.paint();
    void reloadOrders();
  }, 4000);

  const stop = () => {
    clearInterval(poll);
    rsiRangeUnsub?.();
    window.removeEventListener("trade-apply-position-volume", onDrawingVolume);
    coinsUnmount?.();
    tradeLayer?.destroy();
    try {
      drawApi?.destroy?.();
    } catch {
      /* ignore */
    }
    chartMount?.destroy?.();
  };
  window.addEventListener("pagehide", stop, { once: true });
}
