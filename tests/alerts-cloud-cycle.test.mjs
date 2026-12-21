import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(
  dirname(fileURLToPath(import.meta.url)),
  ".."
);

function src(rel) {
  return readFileSync(join(root, rel), "utf8");
}

test("ensureCloudReady lives outside auth-ui", () => {
  const auth = src("js/auth-ui.js");
  const ready = src("js/cloud-ready.js");
  assert.match(ready, /export function ensureCloudReady/);
  assert.doesNotMatch(auth, /function ensureCloudReady/);
  assert.match(auth, /from "\.\/cloud-ready\.js/);
  assert.match(auth, /export async function startAuthUiInit/);
});

test("registry-sync does not import auth-ui or alerts.js", () => {
  const sync = src("js/alerts-cloud/registry-sync.js");
  assert.doesNotMatch(sync, /auth-ui\.js/);
  assert.doesNotMatch(sync, /\.\.\/alerts\.js/);
  assert.match(sync, /from "\.\.\/cloud-ready\.js/);
  assert.match(sync, /from "\.\/registry-api\.js/);
});

test("alerts.js binds the registry API and does not import registry-sync", () => {
  const alerts = src("js/alerts.js");
  assert.match(alerts, /bindAlertsRegistryApi/);
  assert.doesNotMatch(alerts, /alerts-cloud\/registry-sync\.js/);
});
