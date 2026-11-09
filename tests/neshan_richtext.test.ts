import { test } from "node:test";
import assert from "node:assert/strict";
import { googleMapsDirectionsUrl, googleMapsPointUrl, neshanPointUrl, neshanRouteUrl, validCoord } from "../src/utils/neshanLinks.ts";
import { parseDescription } from "../src/utils/richText.ts";

test("neshan: valid coords only, never invented", () => {
  assert.deepEqual(validCoord("35.7", "51.4"), { lat: 35.7, lng: 51.4 });
  for (const [a, b] of [[null, 1], [undefined, undefined], ["x", "y"], [0, 0], [91, 10], [10, 181], [NaN, 5], ["", ""]]) {
    assert.equal(validCoord(a, b), null, String([a, b]));
  }
});
test("neshan: url templates", () => {
  const d = { lat: 35.7, lng: 51.4 };
  assert.equal(neshanPointUrl(d), "https://nshn.ir/?lat=35.7&lng=51.4");
  assert.equal(neshanRouteUrl(d, { lat: 35.6, lng: 51.3 }), "https://nshn.ir?origin=35.6,51.3&destination=35.7,51.4&vehicle=d");
  assert.equal(neshanRouteUrl(d, null), neshanPointUrl(d), "no real origin → point link");
  assert.equal(googleMapsDirectionsUrl(d), "https://www.google.com/maps/dir/?api=1&destination=35.7,51.4&travelmode=driving");
  assert.equal(googleMapsDirectionsUrl(d, { lat: 35.6, lng: 51.3 }), "https://www.google.com/maps/dir/?api=1&origin=35.6,51.3&destination=35.7,51.4&travelmode=driving");
  assert.equal(googleMapsPointUrl(d), "https://www.google.com/maps/search/?api=1&query=35.7,51.4");
});

test("description: paragraphs, headings, lists; empty → []", () => {
  assert.deepEqual(parseDescription(""), []);
  assert.deepEqual(parseDescription(null), []);
  assert.deepEqual(parseDescription("   \n  "), []);
  const b = parseDescription("## درباره\nسالن مجهز.\nبا مربی.\n\n- ایروبیک\n- یوگا\n\n1. اول\n2. دوم");
  assert.deepEqual(b.map((x) => x.type), ["heading", "paragraph", "list", "list"]);
  assert.equal((b[1] as { text: string }).text, "سالن مجهز. با مربی.");
  assert.deepEqual((b[2] as { items: string[] }).items, ["ایروبیک", "یوگا"]);
  assert.equal((b[3] as { ordered: boolean }).ordered, true);
});
test("description: HTML is never passed through (XSS)", () => {
  const raw = '<h2>عنوان</h2><p>متن <b>درشت</b></p><script>alert(1)</script><img src=x onerror=alert(1)><ul><li>یک</li><li>دو</li></ul>';
  const b = parseDescription(raw);
  const all = JSON.stringify(b);
  assert.ok(!/[<>]/.test(all), all);
  assert.ok(!all.includes("alert"), all);
  assert.deepEqual(b.map((x) => x.type), ["heading", "paragraph", "list"]);
});
