import { test } from "node:test";
import assert from "node:assert/strict";
import { isoToJalali, jalaliMonthLength, jalaliToIso } from "../src/utils/jalali.ts";

test("jalali → gregorian ISO (known dates)", () => {
  assert.equal(jalaliToIso({ year: 1375, month: 5, day: 10 }), "1996-07-31");
  assert.equal(jalaliToIso({ year: 1400, month: 1, day: 1 }), "2021-03-21");
  assert.equal(jalaliToIso({ year: 1403, month: 12, day: 30 }), "2025-03-20"); // 1403 is a leap year
});
test("round trip", () => {
  for (const iso of ["1996-07-31", "2000-02-29", "1985-12-01", "2021-03-21"]) {
    assert.equal(jalaliToIso(isoToJalali(iso)!), iso);
  }
});
test("month lengths and invalid input", () => {
  assert.equal(jalaliMonthLength(1400, 1), 31);
  assert.equal(jalaliMonthLength(1400, 7), 30);
  assert.equal(jalaliMonthLength(1403, 12), 30);
  assert.equal(jalaliMonthLength(1402, 12), 29);
  assert.equal(jalaliToIso({ year: 1402, month: 12, day: 30 }), "", "30 Esfand in a non-leap year");
  assert.equal(jalaliToIso({ year: 1400, month: 7, day: 31 }), "");
  assert.equal(jalaliToIso({ year: 0, month: 0, day: 0 }), "");
  assert.equal(isoToJalali("1375-13-40"), null);
  assert.equal(isoToJalali(""), null);
});
