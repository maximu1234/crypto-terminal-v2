/**
 * Цены стакана считаются целыми долями 1e-8, чтобы шаг тика не плавал
 * в двоичной дроби. Так совпадает с decimal.Floor в оригинале.
 */
export const PRICE_SCALE = 8;
const FACTOR = 10 ** PRICE_SCALE;

export function parsePriceUnits(text) {
  let raw = String(text ?? "").trim();
  if (!raw) return 0;
  let sign = 1;
  if (raw[0] === "+") raw = raw.slice(1);
  if (raw[0] === "-") {
    sign = -1;
    raw = raw.slice(1);
  }
  if (!raw || /e/i.test(raw)) {
    const n = Number(raw);
    return Number.isFinite(n) ? sign * Math.round(Math.abs(n) * FACTOR) : 0;
  }
  const [whole, frac = ""] = raw.split(".");
  const padded = (frac + "0".repeat(PRICE_SCALE)).slice(0, PRICE_SCALE);
  const extra = frac.charAt(PRICE_SCALE);
  let units = Number(whole || "0") * FACTOR + Number(padded || "0");
  if (extra >= "5") units += 1;
  return sign * units;
}

export function floorUnits(units, stepUnits) {
  if (!(stepUnits > 0)) return units;
  return Math.floor(units / stepUnits) * stepUnits;
}

/**
 * Цена стыка между рядами текущего масштаба.
 * x1 двигает линию между тиками, x5 — между рядами этого шага.
 * На саму строку линия не садится.
 */
export function bookLevelUnits(topUnits, y, rowH, stepUnits, tickUnits) {
  const step = stepUnits > 0 ? stepUnits : tickUnits;
  if (!(step > 0) || !(rowH > 0) || !Number.isFinite(topUnits) || !Number.isFinite(y)) return 0;
  const raw = topUnits - ((y - 0.5) / rowH) * step;
  if (!Number.isFinite(raw)) return 0;
  const snapped = Math.round(raw / step) * step;
  return snapped > 0 ? snapped : 0;
}

/** Индекс стыка, на котором линия видна между рядами, а не сквозь строку. */
export function bookLevelRowIndex(topUnits, priceUnits, stepUnits) {
  if (!(stepUnits > 0) || !Number.isFinite(topUnits) || !(priceUnits > 0)) return null;
  const index = Math.round((topUnits - priceUnits) / stepUnits);
  return Number.isFinite(index) ? index : null;
}

export function unitsToNumber(units) {
  return units / FACTOR;
}

export function formatUnits(units, decimals) {
  const sign = units < 0 ? "-" : "";
  const show = Math.max(0, Math.min(PRICE_SCALE, decimals | 0));
  const drop = PRICE_SCALE - show;
  let abs = Math.round(Math.abs(units) / 10 ** drop);
  const base = 10 ** show;
  const whole = Math.floor(abs / base);
  if (show === 0) return sign + String(whole);
  const frac = String(abs % base).padStart(show, "0");
  return `${sign}${whole}.${frac}`;
}

export function digitsOf(stepText) {
  const raw = String(stepText ?? "");
  const dot = raw.indexOf(".");
  if (dot < 0) return 0;
  let digits = 0;
  for (let i = dot + 1; i < raw.length && digits < 10; i++) {
    digits += 1;
  }
  return digits;
}

export function groupPrice(text) {
  const dot = text.indexOf(".");
  const whole = dot < 0 ? text : text.slice(0, dot);
  const frac = dot < 0 ? "" : text.slice(dot);
  if (whole.length <= 3) return text;
  const head = whole.length % 3 || 3;
  let grouped = whole.slice(0, head);
  for (let i = head; i < whole.length; i += 3) {
    grouped += ` ${whole.slice(i, i + 3)}`;
  }
  return grouped + frac;
}

function trimFixed(value, digits) {
  const neg = value < 0;
  const text = Math.abs(value).toFixed(digits);
  const trimmed = digits === 0 ? text : text.replace(/0+$/, "").replace(/\.$/, "");
  return (neg ? "-" : "") + trimmed;
}

export function compactUsd(usd) {
  const abs = Math.abs(usd);
  if (abs >= 1_000_000) return `${trimFixed(usd / 1_000_000, 2)}M`;
  if (abs >= 10_000) return `${trimFixed(usd / 1_000, 1)}K`;
  if (abs >= 1_000) return `${trimFixed(usd / 1_000, 2)}K`;
  if (abs >= 100) return trimFixed(usd, 0);
  if (abs >= 10) return trimFixed(usd, 1);
  return trimFixed(usd, 2);
}

export function percentText(value) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function normalizeSymbol(symbol) {
  return String(symbol || "")
    .replace(/\.P$/i, "")
    .replace(/[\s/]/g, "")
    .toUpperCase();
}

export function clusterMinutes(label) {
  switch (label) {
    case "1m":
    case "1м":
      return 1;
    case "5m":
    case "5м":
      return 5;
    case "15m":
    case "15м":
      return 15;
    case "1h":
    case "1ч":
      return 60;
    case "4h":
    case "4ч":
      return 240;
    case "1d":
    case "1д":
      return 1440;
    default:
      return 5;
  }
}

export const VOLUME_FRAMES = [
  ["1м", 1],
  ["5м", 5],
  ["15м", 15],
  ["1ч", 60],
  ["4ч", 240],
  ["1д", 1440]
];

export function volumeFrameLabel(minutes) {
  for (const [label, value] of VOLUME_FRAMES) {
    if (value === minutes) return label;
  }
  return "5м";
}
