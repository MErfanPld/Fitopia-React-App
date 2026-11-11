import { test } from "node:test";
import assert from "node:assert/strict";
import { RealtimeClient, backoffDelay, wsUrlFor } from "../src/services/realtime.ts";

test("ws url: absolute https API → wss on API host; relative → page origin", () => {
  assert.equal(wsUrlFor("T1", "https://api.fitopia-app.com/api", { origin: "https://my.fitopia-app.com" }), "wss://api.fitopia-app.com/ws/user/?ticket=T1");
  assert.equal(wsUrlFor("a b", "/api", { origin: "http://localhost:3000" }), "ws://localhost:3000/ws/user/?ticket=a%20b");
});
test("backoff grows and is capped at ~30s", () => {
  const fixed = () => 0.5;
  assert.equal(backoffDelay(0, fixed), 1000);
  assert.equal(backoffDelay(3, fixed), 8000);
  assert.ok(backoffDelay(20, fixed) <= 30_000 * 1.25);
});

class FakeWS {
  static all: FakeWS[] = [];
  onopen: (() => void) | null = null; onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null; onerror: (() => void) | null = null;
  closed = false;
  url: string;
  constructor(url: string) { this.url = url; FakeWS.all.push(this); }
  close() { this.closed = true; }
}

function make() {
  FakeWS.all = [];
  const timers: Array<() => void> = [];
  let tickets = 0;
  const c = new RealtimeClient({
    apiBase: "/api", origin: "http://x",
    getTicket: async () => `T${++tickets}`,
    createSocket: (u) => new FakeWS(u) as unknown as WebSocket,
    setTimer: (fn) => (timers.push(fn), timers.length),
    clearTimer: () => {},
  });
  return { c, timers };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test("delivers events, dedupes identical bursts, ignores garbage", async () => {
  const { c } = make();
  const got: string[] = [];
  c.subscribe((m) => got.push(m.event));
  c.start(); await tick();
  const ws = FakeWS.all[0];
  ws.onopen!();
  const msg = JSON.stringify({ event: "token.approved", data: { token_id: 1 } });
  ws.onmessage!({ data: msg }); ws.onmessage!({ data: msg });
  ws.onmessage!({ data: "not json" }); ws.onmessage!({ data: JSON.stringify({ nope: 1 }) });
  ws.onmessage!({ data: JSON.stringify({ event: "token.approved", data: { token_id: 2 } }) });
  assert.deepEqual(got, ["token.approved", "token.approved"]);
  c.stop();
});

test("reconnects with a fresh ticket after close; stop() prevents reconnect and closes socket", async () => {
  const { c, timers } = make();
  c.start(); await tick();
  FakeWS.all[0].onopen!();
  FakeWS.all[0].onclose!({ code: 4401 });
  assert.equal(timers.length, 1);
  timers[0](); await tick();
  assert.equal(FakeWS.all.length, 2);
  assert.ok(FakeWS.all[1].url.includes("ticket=T2"));
  c.stop();
  assert.ok(FakeWS.all[1].closed);
  assert.equal(c.status, "closed");
  FakeWS.all[1].onclose?.({ code: 1000 });
  assert.equal(timers.length, 1, "no reconnect scheduled after stop");
});

test("unsubscribed handlers are not called (no leaks)", async () => {
  const { c } = make();
  let n = 0;
  const off = c.subscribe(() => n++);
  c.start(); await tick();
  off();
  FakeWS.all[0].onmessage!({ data: JSON.stringify({ event: "credits.updated", data: {} }) });
  assert.equal(n, 0);
  c.stop();
});

test("server without websocket: gives up after 3 cold failures, resumes only after 5 min", async () => {
  const { c, timers } = make();
  c.start(); await tick();
  FakeWS.all[0].onclose!({ code: 1006 });          // failure 1 → retry scheduled
  timers[0](); await tick();
  FakeWS.all[1].onclose!({ code: 1006 });          // failure 2 → retry scheduled
  timers[1](); await tick();
  FakeWS.all[2].onclose!({ code: 1006 });          // failure 3 → give up
  assert.equal(timers.length, 2, "no 3rd retry scheduled");
  assert.equal(FakeWS.all.length, 3);
  c.resume(Date.now() + 10_000); await tick();
  assert.equal(FakeWS.all.length, 3, "too early to resume");
  c.resume(Date.now() + 6 * 60_000); await tick();
  assert.equal(FakeWS.all.length, 4, "resumed after 5 minutes");
  c.stop();
});

test("a connection that opened once keeps reconnecting (never gives up)", async () => {
  const { c, timers } = make();
  c.start(); await tick();
  FakeWS.all[0].onopen!();
  for (let i = 0; i < 5; i++) {
    FakeWS.all[i].onclose!({ code: 1006 });
    timers[i](); await tick();
  }
  assert.equal(FakeWS.all.length, 6);
  c.stop();
});

test("server reports realtime disabled: no socket is ever opened", async () => {
  FakeWS.all = [];
  const c = new RealtimeClient({ apiBase: "/api", origin: "http://x", getTicket: async () => null,
    createSocket: (u) => new FakeWS(u) as unknown as WebSocket, setTimer: () => 1, clearTimer: () => {} });
  c.start(); await tick();
  assert.equal(FakeWS.all.length, 0);
  assert.equal(c.status, "closed");
  c.resume(Date.now() + 1000); await tick();
  assert.equal(FakeWS.all.length, 0);
  c.stop();
});
