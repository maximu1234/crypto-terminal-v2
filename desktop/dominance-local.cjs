/**
 * Пакет BTC.D / OTHERS.D для окна .app.
 * Сайт ещё не отдаёт /api/dominance, поэтому локальный сервер
 * не проксирует этот путь, а собирает ряд сам.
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

module.exports = {
  dominanceModulePath,
  loadLocalDominancePack
};
