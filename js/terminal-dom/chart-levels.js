/**
 * Горизонтальные линии и лучи с графика Терминала — для стакана.
 * Страница «Стаканы» читает свои графики сама.
 */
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
      price,
      color: typeof shape.color === "string" && shape.color ? shape.color : "#3b82f6"
    });
  }
  return levels;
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
