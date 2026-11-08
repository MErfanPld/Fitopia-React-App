import { test } from "node:test";
import assert from "node:assert/strict";
import { isSafeRedirect } from "../src/utils/safeRedirect.ts";
import { MAX_POLLS, pollDelayMs } from "../src/utils/paymentPolling.ts";
import { parseGymScope } from "../src/utils/gymScope.ts";

const O = "https://my.fitopia-app.com";
test("gateway redirect: https only, no script/data schemes", () => {
  assert.ok(isSafeRedirect("https://www.zarinpal.com/pg/StartPay/A0001", O));
  assert.ok(!isSafeRedirect("javascript:alert(1)", O));
  assert.ok(!isSafeRedirect("data:text/html,x", O));
  assert.ok(!isSafeRedirect("http://evil.example/pay", O));
  assert.ok(!isSafeRedirect("", O));
  assert.ok(!isSafeRedirect(undefined, O));
});
test("poll delays are bounded", () => {
  assert.equal(pollDelayMs(0), 1500);
  assert.equal(pollDelayMs(100), 8000);
  assert.ok(MAX_POLLS > 0 && MAX_POLLS <= 10);
});
test("gym scope: plan / mine / invalid", () => {
  assert.deepEqual(parseGymScope(new URLSearchParams("plan=7")), { scope: { kind: "plan", planId: 7 }, invalid: false });
  assert.deepEqual(parseGymScope(new URLSearchParams("access=mine")), { scope: { kind: "mine" }, invalid: false });
  assert.equal(parseGymScope(new URLSearchParams("plan=abc")).invalid, true);
  assert.equal(parseGymScope(new URLSearchParams("plan=0")).invalid, true);
  assert.equal(parseGymScope(new URLSearchParams("plan=-3")).invalid, true);
  assert.deepEqual(parseGymScope(new URLSearchParams("")), { scope: null, invalid: false });
});
