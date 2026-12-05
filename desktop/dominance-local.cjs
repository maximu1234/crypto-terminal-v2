/**
 * Пакет BTC.D / OTHERS.D для окна .app.
 * Приложение собирает ряд само, чтобы график не зависел от выкладки сайта.
 */
const fs = require("fs");
const path = require("path");

function dominanceModulePath() {
  const dev = path.join(__dirname, "..", "api", "dominance.js");
  if (fs.existsSync(dev)) {
    return dev;
  }
  return path.join(process.resourcesPath || "", "api", "dominance.js");
}

function loadLocalDominancePack() {
  const file = dominanceModulePath();
  if (!fs.existsSync(file)) {
    throw new Error("Модуль доминации не найден");
  }
  return require(file).loadDominancePack();
}

async function dominanceHttpResult() {
  try {
    const pack = await loadLocalDominancePack();
    return {
      status: 200,
      body: JSON.stringify(pack),
      cacheControl: "public, max-age=300"
    };
  } catch (err) {
    return {
      status: 502,
      body: JSON.stringify({
        ok: false,
        message: err?.message || "Не удалось загрузить доминацию"
      }),
      cacheControl: "no-store"
    };
  }
}

module.exports = {
  dominanceModulePath,
  loadLocalDominancePack,
  dominanceHttpResult
};
