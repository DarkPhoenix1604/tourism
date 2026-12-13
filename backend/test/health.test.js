import { test } from "node:test";
import assert from "node:assert/strict";
import { createHealthHandler, healthHandler } from "../src/lib/health.js";
import { mockReq, mockRes } from "./helpers.js";

test("health handler returns 200 with ok shape", () => {
  const res = mockRes();
  healthHandler(mockReq(), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, "ok");
  assert.equal(typeof res.body.uptimeSeconds, "number");
  assert.ok(res.body.uptimeSeconds >= 0);
  assert.deepEqual(Object.keys(res.body).sort(), ["status", "uptimeSeconds"]);
});

test("health uptime is measured from the injected start time", () => {
  const res = mockRes();
  createHealthHandler(Date.now() - 65_000)(mockReq(), res);
  assert.ok(res.body.uptimeSeconds >= 65 && res.body.uptimeSeconds <= 66);
});
