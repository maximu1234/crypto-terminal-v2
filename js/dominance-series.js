/** BTC.D и OTHERS.D — не биржевые пары. Свечи собираются из точек индекса. */

export const BTC_DOMINANCE_SYMBOL = "BTC.D";
export const OTHERS_DOMINANCE_SYMBOL = "OTHERS.D";

/** Порядок в списке монет. Новые индексы добавлять сюда. */
export const DOMINANCE_SYMBOLS = [
  BTC_DOMINANCE_SYMBOL,
  OTHERS_DOMINANCE_SYMBOL
];

const DOMINANCE_SYMBOL_SET = new Set(DOMINANCE_SYMBOLS);

/** Соседи ближе этого — однодневный выброс, а не разворот. */
export const OTHERS_SPIKE_NEIGHBOR_PP = 0.8;
/** Точка должна оторваться от обоих соседей хотя бы на столько. */
export const OTHERS_SPIKE_JUMP_PP = 1;

export function isDominanceSymbol(symbol) {
  return DOMINANCE_SYMBOL_SET.has(
    String(symbol || "").trim().toUpperCase()
  );
}

export function dominanceSymbolOrder(symbol) {
  return DOMINANCE_SYMBOLS.indexOf(
    String(symbol || "").trim().toUpperCase()
  );
}

/**
 * Однодневный скачок OTHERS.D между близкими соседями заменяется их средним.
 * Сырой ряд с сервера не меняется: это только вид графика.
 */
export function calmIsolatedSpikes(rows) {
  if (!rows || rows.length < 3) {
    return rows || [];
  }
  const out = rows.map((row) => [row[0], row[1]]);
  for (let i = 1; i < rows.length - 1; i += 1) {
    const prev = rows[i - 1][1];
    const cur = rows[i][1];
    const next = rows[i + 1][1];
    if (Math.abs(prev - next) > OTHERS_SPIKE_NEIGHBOR_PP) {
      continue;
    }
    if (
      Math.abs(cur - prev) < OTHERS_SPIKE_JUMP_PP ||
      Math.abs(cur - next) < OTHERS_SPIKE_JUMP_PP
    ) {
      continue;
    }
    out[i][1] = (prev + next) / 2;
  }
  return out;
}

function weekBucket(ts) {
  const date = new Date(ts * 1000);
  const mondayOffset = (date.getUTCDay() + 6) % 7;
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() - mondayOffset
  ) / 1000;
}

function barSeconds(tf) {
  switch (String(tf || "")) {
    case "1":
      return 60;
    case "5":
      return 300;
    case "15":
      return 900;
    case "60":
      return 3600;
    case "240":
      return 14400;
    case "W":
      return 7 * 86400;
    default:
      return 86400;
  }
}

function bucketOf(ts, tf) {
  if (tf === "W") {
    return weekBucket(ts);
  }
  const bar = barSeconds(tf);
  return Math.floor(ts / bar) * bar;
}

/**
 * Точки [unixSec, value] → свечи. Несколько точек в одном баре дают
 * настоящие high/low. Одна точка за бар открывается от прошлого закрытия,
 * иначе свеча без тела не видна.
 */
export function candlesFromPoints(points, tf) {
  const buckets = new Map();
  const frame = String(tf || "D");
  for (const row of points || []) {
    const ts = Number(row?.[0]);
    const value = Number(row?.[1]);
    if (!(ts > 0) || !Number.isFinite(value)) {
      continue;
    }
    const time = bucketOf(ts, frame);
    const bar = buckets.get(time);
    if (!bar) {
      buckets.set(time, {
        time,
        open: value,
        high: value,
        low: value,
        close: value,
        volume: 0,
        samples: 1
      });
      continue;
    }
    bar.high = Math.max(bar.high, value);
    bar.low = Math.min(bar.low, value);
    bar.close = value;
    bar.samples += 1;
  }
  const candles = [...buckets.values()].sort((a, b) => a.time - b.time);
  for (let i = 1; i < candles.length; i += 1) {
    const bar = candles[i];
    if (bar.samples !== 1) {
      continue;
    }
    const prev = candles[i - 1].close;
    bar.open = prev;
    bar.high = Math.max(prev, bar.close);
    bar.low = Math.min(prev, bar.close);
  }
  return candles.map(({ samples, ...bar }) => bar);
}

export function dominanceLevelText(symbol, value) {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return "…";
  }
  if (String(symbol || "").toUpperCase() === OTHERS_DOMINANCE_SYMBOL) {
    return `${n.toFixed(2)}%`;
  }
  return `${n.toFixed(1)}%`;
}

export function dominanceChange24(points) {
  const rows = points || [];
  if (rows.length < 2) {
    return 0;
  }
  const last = rows[rows.length - 1];
  const lastValue = Number(last[1]);
  const target = Number(last[0]) - 86400;
  let prevValue = null;
  for (const row of rows) {
    if (Number(row[0]) <= target) {
      prevValue = Number(row[1]);
    } else {
      break;
    }
  }
  if (!(prevValue > 0)) {
    prevValue = Number(rows[rows.length - 2][1]);
  }
  if (!(prevValue > 0) || !Number.isFinite(lastValue)) {
    return 0;
  }
  return ((lastValue - prevValue) / prevValue) * 100;
}
