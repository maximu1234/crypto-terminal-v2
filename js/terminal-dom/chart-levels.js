/**
 * Горизонтальные линии, лучи и ценовые алерты с графика — уровни стакана.
 * Тяга линии в стакане пишет цену в тот же рисунок.
 * Алерт в стакане только рисуется: его двигают на графике.
 * Страница «Стаканы» читает свои графики сама.
 */
import {
  ALERT_LINE_COLOR,
  alertPriceForDisplay,
  getActiveAlerts,
  isOscillatorAlert
} from "../alerts.js?v=50d9f30e";
const bound = new WeakSet();
const listeners = new Set();
let tools = null;

export function attachTerminalChartDrawings(next) {
  if (!next) return;
  tools = next;
  if (!bound.has(next)) {
    bound.add(next);
    next.addAfterRedrawListener?.(() => notify());
  }
  notify();
}

export function onTerminalChartLevels(fn) {
  listeners.add(fn);
  fn(currentLevels());
  return () => listeners.delete(fn);
}

export function chartLevelsFromDrawings(drawings, hidden) {
  if (hidden) return [];
  const levels = [];
  for (const shape of drawings || []) {
    if (shape?.type !== "hline" && shape?.type !== "hray") continue;
    const price = Number(shape.price);
    if (!Number.isFinite(price) || price <= 0) continue;
    levels.push({
      id: shape.id,
      price,
      color: typeof shape.color === "string" && shape.color ? shape.color : "#3b82f6"
    });
  }
  return levels;
}

function symbolKey(symbol) {
  return String(symbol || "")
    .replace(/\.P$/i, "")
    .replace(/[\s/]/g, "")
    .toUpperCase();
}

export function chartLevelsFromAlerts(alerts, symbol) {
  const key = symbolKey(symbol);
  if (!key) return [];
  const levels = [];
  for (const alert of alerts || []) {
    if (!alert || isOscillatorAlert(alert)) continue;
    if (symbolKey(alert.symbol) !== key) continue;
    const price = Number(alertPriceForDisplay(alert));
    if (!Number.isFinite(price) || price <= 0) continue;
    const id = String(alert.shapeId || alert.id || "").trim();
    if (!id) continue;
    levels.push({
      id: `alert:${id}`,
      price,
      color: ALERT_LINE_COLOR,
      dash: true,
      locked: true
    });
  }
  return levels;
}

export function withAlertLevels(levels, symbol) {
  const base = Array.isArray(levels) ? levels : [];
  return base.concat(chartLevelsFromAlerts(getActiveAlerts(), symbol));
}

export function applyChartLevelPrice(drawings, id, price) {
  const next = Number(price);
  if (id == null || id === "" || !Number.isFinite(next) || next <= 0) return null;
  const shape = (drawings || []).find((item) => item && item.id === id);
  if (!shape || (shape.type !== "hline" && shape.type !== "hray")) return null;
  const changed = Number(shape.price) !== next;
  if (changed) {
    shape.price = next;
    shape.updatedAt = Date.now();
  }
  return { shape, changed };
}

export function moveChartLevelOnTools(tools, move) {
  const id = move?.id;
  const price = Number(move?.price);
  if (!tools || id == null || id === "" || !(price > 0)) return false;
  const delegate = tools.getStyleBarDelegate?.();
  const applied = applyChartLevelPrice(delegate?.getDrawings?.(), id, price);
  if (!applied) return false;
  if (move.persist) {
    delegate.saveDrawings?.();
    if (typeof tools.forceRedraw === "function") tools.forceRedraw();
    else delegate.redraw?.();
  } else if (applied.changed) {
    if (typeof tools.scheduleDragRedraw === "function") tools.scheduleDragRedraw();
    else if (typeof tools.forceRedraw === "function") tools.forceRedraw();
    else delegate.redraw?.();
  }
  return true;
}

export function moveTerminalChartLevel(move) {
  return moveChartLevelOnTools(tools, move);
}

function currentLevels() {
  return chartLevelsFromDrawings(
    tools?.getStyleBarDelegate?.().getDrawings?.(),
    tools?.getDrawingsHidden?.()
  );
}

function notify() {
  const levels = currentLevels();
  for (const fn of listeners) fn(levels);
}
