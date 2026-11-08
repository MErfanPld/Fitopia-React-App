import { test } from "node:test";
import assert from "node:assert/strict";
import { filterUsageHistory } from "../src/utils/tokenHistory.ts";

const t = (id: number, status: string, used_at: string | null = null) =>
  ({ id, token_code: "12345", gym: 1, status, issued_at: "2026-11-01T10:00:00Z", valid_until: "2026-11-01T10:15:00Z", used_at }) as never;

test("history keeps only used tokens, newest first; expired/active hidden", () => {
  const list = [t(1, "expired"), t(2, "used", "2026-11-02T10:00:00Z"), t(3, "active"), t(4, "used", "2026-11-05T10:00:00Z"), t(5, "cancelled")];
  const h = filterUsageHistory(list);
  assert.deepEqual(h.map((x) => x.id), [4, 2]);
});
test("old tokens are not assumed expired: a used token from long ago stays", () => {
  const h = filterUsageHistory([t(9, "used", "2020-01-01T00:00:00Z")]);
  assert.equal(h.length, 1);
});
test("empty", () => assert.deepEqual(filterUsageHistory([]), []));
