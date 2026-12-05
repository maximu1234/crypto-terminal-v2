/**
 * Дневная и часовая история BTC.D и OTHERS.D.
 * Источник — публичные графики CoinMarketCap.
 * OTHERS.D — доля рынка всего, что вне десятки крупнейших, в процентах.
 * Десятка берётся из сегодняшних топ-15, чтобы поймать ротацию у границы.
 * Капитализации монет сдвинуты относительно официальной BTC.D, иначе
 * на резком движении хвост ложно обваливается.
 */

const CMC = "https://api.coinmarketcap.com/data-api/v3";
const USD = "2781";
const TOP_TRACKED = 15;
const TOP_EXCLUDED = 10;
const CACHE_MS = 30 * 60 * 1000;

let cache = null;

function cmcError(data) {
  const code = data?.status?.error_code;
  if (code == null || String(code) === "0") {
    return "";
  }
  return data.status.error_message || "CoinMarketCap error";
}

async function cmc(path) {
  const response = await fetch(`${CMC}${path}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Multichart"
    }
  });
  if (!response.ok) {
    throw new Error(`CoinMarketCap HTTP ${response.status}`);
  }
  const data = await response.json();
  const message = cmcError(data);
  if (message) {
    throw new Error(message);
  }
  return data.data;
}

function uniqueSorted(rows) {
  const byTime = new Map();
  for (const row of rows) {
    const ts = Number(row?.[0]);
    const value = Number(row?.[1]);
    if (ts > 0 && Number.isFinite(value)) {
      byTime.set(ts, value);
    }
  }
  return [...byTime.entries()].sort((a, b) => a[0] - b[0]);
}

function quoteUsd(row) {
  const quotes = row?.quote || [];
  return quotes.find((item) => String(item.name) === USD) || quotes[0] || null;
}

function seriesFromQuotes(quotes, read) {
  const rows = [];
  for (const row of quotes || []) {
    const ts = Math.floor(Date.parse(row?.timestamp) / 1000);
    const value = read(row);
    if (ts > 0 && Number.isFinite(value) && value > 0) {
      rows.push([ts, value]);
    }
  }
  return uniqueSorted(rows);
}

function chartMarketCaps(points) {
  const rows = [];
  const source = points && typeof points === "object" ? points : {};
  for (const [key, row] of Object.entries(source)) {
    const ts = Number(key);
    const cap = Number(row?.v?.[2]);
    if (ts > 0 && cap > 0) {
      rows.push([ts, cap]);
    }
  }
  return uniqueSorted(rows);
}

function valueAtOrBefore(series, ts) {
  let lo = 0;
  let hi = series.length - 1;
  let found = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (series[mid][0] <= ts) {
      found = series[mid];
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

const CAP_ALIGN_SEC = 36 * 3600;

function buildOthers(dominanceRows, coins) {
  const btcCaps = (coins || []).find((coin) => coin.id === 1)?.caps || [];
  const out = [];
  for (const [ts, btcDominance] of dominanceRows || []) {
    if (!(btcDominance > 0) || !(btcDominance < 100)) {
      continue;
    }
    const btcPoint = valueAtOrBefore(btcCaps, ts);
    if (!btcPoint || !(btcPoint[1] > 0)) {
      continue;
    }
    const caps = [];
    for (const coin of coins || []) {
      const point = valueAtOrBefore(coin.caps, ts);
      if (!point || !(point[1] > 0)) {
        continue;
      }
      if (Math.abs(point[0] - btcPoint[0]) > CAP_ALIGN_SEC) {
        continue;
      }
      caps.push(point[1]);
    }
    if (caps.length < TOP_EXCLUDED) {
      continue;
    }
    caps.sort((a, b) => b - a);
    let top = 0;
    for (let i = 0; i < TOP_EXCLUDED; i += 1) {
      top += caps[i];
    }
    const others = 100 - (top / btcPoint[1]) * btcDominance;
    if (others > 0 && others < 100) {
      out.push([ts, others]);
    }
  }
  return calmIsolatedSpikes(out);
}

function calmIsolatedSpikes(rows) {
  if (!rows || rows.length < 3) {
    return rows || [];
  }
  const out = rows.map((row) => [row[0], row[1]]);
  for (let i = 1; i < rows.length - 1; i += 1) {
    const prev = rows[i - 1][1];
    const cur = rows[i][1];
    const next = rows[i + 1][1];
    if (Math.abs(prev - next) > 0.8) {
      continue;
    }
    if (Math.abs(cur - prev) < 1 || Math.abs(cur - next) < 1) {
      continue;
    }
    out[i][1] = (prev + next) / 2;
  }
  return out;
}

async function loadDominancePack() {
  if (cache && Date.now() - cache.at < CACHE_MS) {
    return cache.pack;
  }
  const now = Math.floor(Date.now() / 1000);
  const dailyStart = now - 2100 * 86400;
  const hourlyStart = now - 90 * 86400;
  const [dailyQuotes, hourlyQuotes, listing] = await Promise.all([
    cmc(`/global-metrics/quotes/historical?convertId=${USD}&interval=1d&timeStart=${dailyStart}&timeEnd=${now}`),
    cmc(`/global-metrics/quotes/historical?convertId=${USD}&interval=1h&timeStart=${hourlyStart}&timeEnd=${now}`),
    cmc("/cryptocurrency/listing?start=1&limit=15&sortBy=market_cap&sortType=desc&convert=USD&cryptoType=all&tagType=all&audited=false")
  ]);
  const ids = (listing?.cryptoCurrencyList || [])
    .slice(0, TOP_TRACKED)
    .map((row) => row.id)
    .filter((id) => id != null);
  const charts = await Promise.all(ids.map(async (id) => {
    const [year, month] = await Promise.all([
      cmc(`/cryptocurrency/detail/chart?id=${id}&range=1Y&convertId=${USD}`),
      cmc(`/cryptocurrency/detail/chart?id=${id}&range=1M&convertId=${USD}`)
    ]);
    return {
      id,
      year: chartMarketCaps(year?.points),
      month: chartMarketCaps(month?.points)
    };
  }));
  const yearCoins = charts
    .filter((row) => row.year.length)
    .map((row) => ({ id: row.id, caps: row.year }));
  const monthCoins = charts
    .filter((row) => row.month.length)
    .map((row) => ({ id: row.id, caps: row.month }));
  const dailyBtc = seriesFromQuotes(
    dailyQuotes?.quotes,
    (row) => Number(row?.btcDominance)
  );
  const hourlyBtc = seriesFromQuotes(
    hourlyQuotes?.quotes,
    (row) => Number(row?.btcDominance)
  );
  const pack = {
    ok: true,
    btc: dailyBtc,
    btcHourly: hourlyBtc,
    others: buildOthers(dailyBtc, yearCoins),
    othersHourly: buildOthers(hourlyBtc, monthCoins)
  };
  if (!pack.btc.length || !pack.others.length) {
    throw new Error("Пустая история доминации");
  }
  cache = { at: Date.now(), pack };
  return pack;
}

async function handler(req, res) {
  try {
    const pack = await loadDominancePack();
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=1800");
    res.end(JSON.stringify(pack));
  } catch (error) {
    res.statusCode = 502;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({
      ok: false,
      message: error?.message || "Не удалось загрузить доминацию"
    }));
  }
}

handler.loadDominancePack = loadDominancePack;
handler.buildOthers = buildOthers;
handler.calmIsolatedSpikes = calmIsolatedSpikes;
handler.chartMarketCaps = chartMarketCaps;

if (require.main === module) {
  loadDominancePack().then((pack) => {
    if (process.argv.includes("--full")) {
      process.stdout.write(JSON.stringify(pack));
      return;
    }
    process.stdout.write(JSON.stringify({
      ok: true,
      btc: pack.btc.length,
      btcLast: pack.btc[pack.btc.length - 1],
      btcHourly: pack.btcHourly.length,
      others: pack.others.length,
      othersLast: pack.others[pack.others.length - 1],
      othersHourly: pack.othersHourly.length,
      othersHourlyLast: pack.othersHourly[pack.othersHourly.length - 1]
    }));
  }).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = handler;
