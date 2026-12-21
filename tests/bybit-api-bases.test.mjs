import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("worker Bybit API bases match the shared list", () => {
  const shared = fs.readFileSync(
    path.join(ROOT, "shared/bybit-api-bases.json"),
    "utf8"
  );
  const worker = fs.readFileSync(
    path.join(ROOT, "alert-worker/bybit-api-bases.json"),
    "utf8"
  );
  assert.equal(worker, shared);
});
