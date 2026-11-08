import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeFullName, validateAvatarFile, validateBirthDateIso, validateFullName } from "../src/utils/profileValidation.ts";

test("full name: required, trimmed, whitespace-only rejected", () => {
  assert.equal(validateFullName(""), "نام و نام خانوادگی الزامی است.");
  assert.equal(validateFullName("   \t "), "نام و نام خانوادگی الزامی است.");
  assert.ok(validateFullName("ab"));
  assert.equal(validateFullName("  علی   رضایی "), null);
  assert.equal(normalizeFullName("  علی   رضایی "), "علی رضایی");
  assert.ok(validateFullName("x".repeat(256)));
});

test("birth date: empty ok, malformed/impossible/future rejected, past ok", () => {
  const today = new Date(2026, 10, 8);
  assert.equal(validateBirthDateIso("", today), null);
  assert.ok(validateBirthDateIso("1375-05-10", today), "a Jalali-looking year (<1900) must not be sent to the Gregorian API");
  assert.equal(validateBirthDateIso("1996-07-31", today), null);
  assert.ok(validateBirthDateIso("2000/01/01", today));
  assert.ok(validateBirthDateIso("2001-02-30", today));
  assert.ok(validateBirthDateIso("2026-11-09", today), "tomorrow is in the future");
  assert.equal(validateBirthDateIso("2026-11-08", today), null);
  assert.ok(validateBirthDateIso("1800-01-01", today));
});

test("avatar: type and size", () => {
  assert.equal(validateAvatarFile({ type: "image/png", size: 1000 }), null);
  assert.ok(validateAvatarFile({ type: "application/pdf", size: 1000 }));
  assert.ok(validateAvatarFile({ type: "image/jpeg", size: 2 * 1024 * 1024 + 1 }));
  assert.equal(validateAvatarFile({ type: "image/webp", size: 2 * 1024 * 1024 }), null);
  assert.ok(validateAvatarFile({ type: "image/png", size: 0 }));
});
