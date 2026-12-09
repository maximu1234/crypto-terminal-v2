/**
 * Кнопка у бейджа стопа. Один раз: стоп закрыл сделку —
 * открыть тот же объём в обратную сторону.
 * Стоп и тейк ставят автонастройки, не цены закрытой сделки.
 * Bybit, только .app. BingX этот модуль не читает.
 */
import { openWidgetMarketPosition } from "./market-entry.js?v=a3b0db0a";
import { getCachedPosition } from "./positions-cache.js?v=bb80aa1a";
import {
  stopFlipAddFill,
  stopFlipPlanFromPosition,
  stopFlipReverseOrder
} from "./stop-flip-math.js?v=b5a422e7";

const STORAGE_KEY = "bybit_stop_flip_v1";

const plans = new Map();
let listening = false;

load();

export function isStopFlipAvailable() {
  return globalThis.window?.cryptoTerminalDesktop?.isDesktop === true;
}

export function isStopFlipArmed(symbol) {
  const name = normalizeSymbol(symbol);
  const plan = plans.get(name);
  if (!plan) return false;
  const position = getCachedPosition(name);
  const liveSide = position?.side === "Sell" ? "Sell" : position?.side === "Buy" ? "Buy" : "";
  return !liveSide || liveSide === plan.side;
}

export function toggleStopFlip(symbol) {
  ensureStopFlipWatcher();
  const name = normalizeSymbol(symbol);
  if (!name) return false;
  if (plans.has(name)) {
    plans.delete(name);
    save();
    return false;
  }
  const plan = stopFlipPlanFromPosition(name, getCachedPosition(name));
  if (!plan) return false;
  plans.set(name, plan);
  save();
  return true;
}

export function ensureStopFlipWatcher() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("bybit-stop-loss-close", onStopLossClose);
  window.addEventListener("trade-open-positions-changed", refreshPlans);
}

async function onStopLossClose(event) {
  const fill = event?.detail || {};
  const name = normalizeSymbol(fill.symbol);
  const current = plans.get(name);
  if (!current) return;
  const execTime = Number(fill.execTime);
  if (execTime > 0 && Date.now() - execTime > 20000) {
    plans.delete(name);
    save();
    return;
  }
  const next = stopFlipAddFill(current, fill);
  const order = stopFlipReverseOrder(next);
  if (!order) {
    plans.set(name, next);
    save();
    return;
  }
  plans.delete(name);
  save();
  try {
    await openReverse(order);
  } catch (error) {
    window.alert(error?.message || "Не удалось перевернуть позицию");
  }
}

async function openReverse(order) {
  await openWidgetMarketPosition({
    symbol: order.symbol,
    side: order.side,
    volumeUsdt: order.volumeUsdt,
    forceOpen: true
  });
}

function refreshPlans() {
  let changed = false;
  for (const [symbol, plan] of plans) {
    const position = getCachedPosition(symbol);
    const liveSide = position?.side === "Sell" ? "Sell" : position?.side === "Buy" ? "Buy" : "";
    if (liveSide && liveSide !== plan.side) {
      plans.delete(symbol);
      changed = true;
      continue;
    }
    /* Частичный стоп уже посчитан. Размер позиции уменьшается,
       а цена стопа может исчезнуть из кэша. Не сбрасывать объём. */
    if ((Number(plan.filledQty) || 0) > 0) continue;
    const size = Math.abs(Number(position?.size));
    if (position && size > 0 && !(Number(position.stopLoss) > 0)) {
      plans.delete(symbol);
      changed = true;
      continue;
    }
    const next = stopFlipPlanFromPosition(symbol, position);
    if (!next) continue;
    next.filledQty = next.qty === plan.qty ? Number(plan.filledQty) || 0 : 0;
    next.closePrice = plan.closePrice || 0;
    plans.set(symbol, next);
    changed = true;
  }
  if (changed) save();
}

function load() {
  const stored = readAll();
  plans.clear();
  for (const [symbol, plan] of Object.entries(stored)) {
    if (!plan?.side || !(Number(plan.qty) > 0) || !(Number(plan.stopLoss) > 0)) continue;
    plans.set(normalizeSymbol(symbol), {
      symbol: normalizeSymbol(symbol),
      side: plan.side === "Sell" ? "Sell" : "Buy",
      qty: Number(plan.qty),
      avg: Number(plan.avg),
      stopLoss: Number(plan.stopLoss),
      takeProfit: Number(plan.takeProfit) || 0,
      filledQty: 0,
      closePrice: 0
    });
  }
}

function save() {
  const stored = {};
  for (const [symbol, plan] of plans) {
    stored[symbol] = {
      side: plan.side,
      qty: plan.qty,
      avg: plan.avg,
      stopLoss: plan.stopLoss,
      takeProfit: plan.takeProfit
    };
  }
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    /* ignore */
  }
}

function readAll() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function normalizeSymbol(symbol) {
  return String(symbol || "")
    .replace(/\.P$/i, "")
    .replace(/[\s/]/g, "")
    .toUpperCase();
}
