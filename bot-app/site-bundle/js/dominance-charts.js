/**
 * Графики BTC.D и OTHERS.D для списка Терминала.
 * Свечи приходят с /api/dominance, не с биржи.
 */
import {
  BTC_DOMINANCE_SYMBOL,
  DOMINANCE_SYMBOLS,
  OTHERS_DOMINANCE_SYMBOL,
  calmIsolatedSpikes,
  candlesFromPoints,
  dominanceChange24,
  dominanceLevelText,
  isDominanceSymbol
} from "./dominance-series.js?v=bcc36c21";

export { isDominanceSymbol };

const CACHE_MS = 10 * 60 * 1000;

let pack = null;
let packAt = 0;
let pending = null;
const listeners = new Set();

function withRecentHours(daily, hourly) {
  if (!hourly?.length) {
    return daily || [];
  }
  const cut = hourly[0][0];
  return (daily || []).filter((row) => row[0] < cut).concat(hourly);
}

function seriesFor(symbol, tf) {
  const fine = tf !== "D" && tf !== "W";
  const btc = symbol === BTC_DOMINANCE_SYMBOL;
  const daily = btc ? pack?.btc : pack?.others;
  const hourly = btc ? pack?.btcHourly : pack?.othersHourly;
  const rows = fine && hourly?.length > 24
    ? hourly
    : withRecentHours(daily, hourly);
  if (symbol === OTHERS_DOMINANCE_SYMBOL) {
    return calmIsolatedSpikes(rows);
  }
  return rows;
}

export function dominanceListRows(query) {
  const q = String(query || "").trim().toUpperCase();
  return DOMINANCE_SYMBOLS
    .filter((symbol) => !q || symbol.includes(q))
    .map((symbol) => {
      const points = seriesFor(symbol, "60");
      const last = points?.[points.length - 1]?.[1];
      return {
        symbol,
        listPin: true,
        change24: dominanceChange24(points),
        volume24: 0,
        levelText: points?.length
          ? dominanceLevelText(symbol, last)
          : "…"
      };
    });
}

function notify() {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      /* список перерисуется следующим заходом */
    }
  }
}

function loadPack() {
  if (pack && Date.now() - packAt < CACHE_MS) {
    return Promise.resolve(pack);
  }
  if (!pending) {
    pending = fetch("/api/dominance", { cache: "no-store" })
      .then(async (response) => {
        const text = await response.text();
        const trimmed = text.trim();
        let data = null;
        if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
          data = JSON.parse(trimmed);
        }
        if (!response.ok || !data?.ok) {
          throw new Error(
            data?.message ||
              trimmed.slice(0, 180) ||
              "Не удалось загрузить доминацию"
          );
        }
        pack = data;
        packAt = Date.now();
        notify();
        return pack;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

export function watchDominanceList(fn) {
  listeners.add(fn);
  if (pack) {
    fn();
  }
  void loadPack();
  return () => listeners.delete(fn);
}

export async function loadDominanceHistory(symbol, tf, options = {}) {
  const name = String(symbol || "").trim().toUpperCase();
  try {
    await loadPack();
  } catch (error) {
    console.error("dominance:", error);
    return [];
  }
  let candles = candlesFromPoints(seriesFor(name, tf), tf);
  const endMs = Number(options.endMs);
  if (endMs > 0) {
    const endSec = endMs / 1000;
    candles = candles.filter((bar) => bar.time < endSec);
  }
  return candles;
}
