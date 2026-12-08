/**
 * Файл JSON со страницы rsi-touch-flip-screener → патчи настроек тикеров.
 * Общие поля прогона (бюджет, сторона, ТФ RSI) одинаковы для всех строк.
 * Период RSI, уровни и стек берутся из best.combo каждой монеты.
 */

const SHARED_KEYS = [
  "rsiTf",
  "tradeSide",
  "budget",
  "sizeMode",
  "sizeMult",
  "commissionPct",
  "cycleSlEnabled",
  "cycleSlPct",
  "compoundEnabled"
];

const COMBO_KEYS = ["rsiLen", "osLevel", "obLevel", "maxStack"];

function sharedFromConfig(config) {
  if (!config || typeof config !== "object") {
    return {};
  }
  const patch = {};
  for (const key of SHARED_KEYS) {
    if (config[key] !== undefined) {
      patch[key] = config[key];
    }
  }
  return patch;
}

function comboPatch(combo) {
  if (!combo || typeof combo !== "object") {
    return null;
  }
  const patch = {};
  for (const key of COMBO_KEYS) {
    const n = Number(combo[key]);
    if (!Number.isFinite(n)) {
      return null;
    }
    patch[key] = n;
  }
  return patch;
}

function tickerSymbol(raw) {
  const symbol = String(raw || "")
    .replace(/\.P$/i, "")
    .trim()
    .toUpperCase();
  return /^[A-Z0-9]{2,40}$/.test(symbol) ? symbol : "";
}

function rowsOf(raw) {
  if (Array.isArray(raw)) {
    return raw;
  }
  if (!raw || typeof raw !== "object") {
    return [];
  }
  const rows = [];
  for (const [key, row] of Object.entries(raw)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      continue;
    }
    if (!row || typeof row !== "object") {
      continue;
    }
    rows.push({ ...row, symbol: row.symbol || key });
  }
  return rows;
}

/**
 * @param {unknown} raw
 * @returns {{ patches: Record<string, object>, skipped: number, error: string }}
 */
export function rsiTouchFlipPatchesFromScreenerExport(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : null;
  if (!src) {
    return {
      patches: {},
      skipped: 0,
      error: "Не удалось разобрать JSON"
    };
  }
  if (src.rows == null) {
    return {
      patches: {},
      skipped: 0,
      error: "В файле нет таблицы rows"
    };
  }

  const shared = sharedFromConfig(src.config);
  const patches = {};
  let skipped = 0;

  for (const row of rowsOf(src.rows)) {
    const symbol = tickerSymbol(row?.symbol);
    const combo = comboPatch(row?.best?.combo);
    if (!symbol || !combo) {
      skipped += 1;
      continue;
    }
    patches[symbol] = { ...shared, ...combo };
  }

  if (!Object.keys(patches).length) {
    return {
      patches,
      skipped,
      error: "В файле нет подобранных параметров"
    };
  }

  return { patches, skipped, error: "" };
}
