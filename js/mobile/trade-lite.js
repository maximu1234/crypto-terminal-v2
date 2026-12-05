/**
 * Mobile trade helpers — Bybit web shell only, no book/overlay/drawings.
 */
import {
  installWebTradingShell
} from "../trade-web/client.js?v=0026ba55";
import {
  setActiveExchangeId
} from "../market-api.js?v=b9cb1463";
import {
  loadTradeExchangeModules
} from "../trade/module-router.js?v=1edd2e01";
import {
  getAllCachedPositions,
  syncTradePositionsCache,
  initTradePositionsCache
} from "../trade-positions-cache.js?v=81fd714a";

function tradingApi() {
  return window.cryptoTerminalDesktop?.trading || null;
}

export async function initMobileTradeLite() {
  if (window.cryptoTerminalDesktop?.isDesktop) {
    return { ok: false, reason: "desktop" };
  }
  installWebTradingShell();
  setActiveExchangeId("bybit");
  await loadTradeExchangeModules("bybit");
  /*
   * Stream bridge + mark-price live both gate on trade-page (same as desktop
   * web). Mobile shell never got the class, so positions stayed REST-only.
   */
  document.body.classList.add("trade-page");
  try {
    const { initExchangeTradingGate } = await import(
      "../exchange-trading-gate.js?v=c08d80b7"
    );
    await initExchangeTradingGate();
  } catch (err) {
    console.warn("[mobile trade] gate", err);
  }
  try {
    const { initTradePositionsLive } = await import(
      "../trade-positions-live.js?v=a502123c"
    );
    initTradePositionsLive();
  } catch {
    /* optional */
  }
  initTradePositionsCache();
  try {
    await syncTradePositionsCache();
  } catch (err) {
    console.warn("[mobile trade] sync positions", err);
  }
  window.__tradeAppReady = true;
  window.dispatchEvent(new CustomEvent("trade-app-ready"));
  return { ok: true };
}

export function listCachedPositions() {
  return getAllCachedPositions() || [];
}

export async function refreshPositions() {
  await syncTradePositionsCache();
  return listCachedPositions();
}

export async function fetchOpenOrders(symbol) {
  const api = tradingApi();
  if (!api?.getOpenOrders) {
    return [];
  }
  const sym = String(symbol || "").replace(/\.P$/i, "").trim().toUpperCase();
  const res = await api.getOpenOrders(sym || undefined);
  if (Array.isArray(res)) {
    return res;
  }
  if (Array.isArray(res?.orders)) {
    return res.orders;
  }
  if (Array.isArray(res?.list)) {
    return res.list;
  }
  return [];
}

export async function cancelOpenOrder(order) {
  const api = tradingApi();
  if (!api?.cancelOrder) {
    throw new Error("cancelOrder unavailable");
  }
  const symbol = String(order?.symbol || "").replace(/\.P$/i, "").toUpperCase();
  const orderId = order?.orderId || order?.id;
  return api.cancelOrder(symbol, orderId, order);
}

export async function openMarket(symbol, side, volumeUsdt, stops = {}) {
  const { openWidgetMarketPosition } = await import(
    "../trade-market-entry.js?v=61dfcb1d"
  );
  const slUsd = Number(stops.slUsd);
  const tpUsd = Number(stops.tpUsd);
  return openWidgetMarketPosition({
    symbol: String(symbol || "").replace(/\.P$/i, "").toUpperCase(),
    side,
    volumeUsdt: Number(volumeUsdt),
    autoSlUsd: Number.isFinite(slUsd) && slUsd > 0 ? slUsd : 0,
    autoTpUsd: Number.isFinite(tpUsd) && tpUsd > 0 ? tpUsd : 0
  });
}

export async function placePending(symbol, kind, price, volumeUsdt, markPrice) {
  const api = tradingApi();
  if (!api?.placeOrder) {
    throw new Error("placeOrder unavailable");
  }
  const mark = Number(markPrice);
  return api.placeOrder({
    symbol: String(symbol || "").replace(/\.P$/i, "").toUpperCase(),
    kind,
    price: Number(price),
    volumeUsdt: Number(volumeUsdt),
    markPrice: Number.isFinite(mark) && mark > 0 ? mark : Number(price)
  });
}

export async function moveStop(symbol, kind, price, position) {
  const api = tradingApi();
  if (!api?.setPositionStop) {
    throw new Error("setPositionStop unavailable");
  }
  const sym = String(symbol || "").replace(/\.P$/i, "").toUpperCase();
  return api.setPositionStop(sym, kind, Number(price), {
    side: position?.side,
    positionSide: position?.positionSide,
    position
  });
}

export async function moveOrder(order, price) {
  const api = tradingApi();
  if (!api?.amendOrder) {
    throw new Error("amendOrder unavailable");
  }
  const symbol = String(order?.symbol || "").replace(/\.P$/i, "").toUpperCase();
  const qty = order?.qty || order?.leavesQty || order?.quantity;
  const trigger = Number(order?.triggerPrice);
  const orderKind =
    order?.orderKind ||
    (Number.isFinite(trigger) && trigger > 0 ? "stop" : "limit");
  return api.amendOrder({
    symbol,
    orderId: order?.orderId || order?.id,
    price: Number(price),
    orderKind,
    qty,
    quantity: qty
  });
}

export async function closeMarket(symbol) {
  const api = tradingApi();
  if (!api?.closePosition) {
    throw new Error("closePosition unavailable");
  }
  const sym = String(symbol || "").replace(/\.P$/i, "").toUpperCase();
  return api.closePosition(sym);
}

export function hasTradingKeys() {
  const st = window.cryptoTerminalDesktop?.trading;
  return !!(st && window.cryptoTerminalDesktop?.webTrading);
}
