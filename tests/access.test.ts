import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveAccessReason } from "../src/utils/accessReason.ts";

const base = { isAuthenticated: true, hasAccess: false, subscription: null, mySubscription: null, now: Date.parse("2026-11-08T00:00:00Z") };

test("anonymous → login_required", () => assert.equal(resolveAccessReason({ ...base, isAuthenticated: false }), "login_required"));
test("has_access wins", () => assert.equal(resolveAccessReason({ ...base, hasAccess: true }), "ok"));
test("no subscription at all", () => assert.equal(resolveAccessReason(base), "no_subscription"));
test("expired subscription (end_date passed)", () =>
  assert.equal(resolveAccessReason({ ...base, subscription: { status: "active", end_date: "2026-11-01T00:00:00Z", gym_access: true } }), "expired_subscription"));
test("gym not in plan", () =>
  assert.equal(resolveAccessReason({ ...base, subscription: { status: "active", end_date: "2027-01-01T00:00:00Z", gym_access: false } }), "gym_not_in_plan"));
test("no credits left", () =>
  assert.equal(resolveAccessReason({ ...base, subscription: { status: "active", end_date: "2027-01-01T00:00:00Z", gym_access: true }, mySubscription: { tokens_remaining: 0 } }), "no_credits"));
