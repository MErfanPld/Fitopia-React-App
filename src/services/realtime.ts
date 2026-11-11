/**
 * Realtime client for Fitopia-API Channels (docs/REALTIME.md in the API repo).
 *  1) POST /realtime/ticket/ (Bearer) → {ticket, expires_in:60}
 *  2) wss://<host>/ws/user/?ticket=…  → {event, data}
 * REST stays the source of truth: events only tell the UI to refetch.
 */
export type RealtimeEventName =
  | "connection.ready"
  | "token.created"
  | "token.approved"
  | "token.rejected"
  | "token.expired"
  | "credits.updated"
  | "access.changed"
  | "subscription.updated";

export interface RealtimeMessage {
  event: RealtimeEventName | string;
  data: Record<string, unknown>;
}
export type RealtimeHandler = (m: RealtimeMessage) => void;
export type RealtimeStatus = "idle" | "connecting" | "open" | "closed";

export function wsUrlFor(ticket: string, base: string, loc: { origin: string }): string {
  const origin = /^https?:\/\//.test(base) ? base.replace(/\/api\/?$/, "") : loc.origin;
  const u = new URL(origin);
  u.protocol = u.protocol === "https:" ? "wss:" : "ws:";
  u.pathname = "/ws/user/";
  u.search = `?ticket=${encodeURIComponent(ticket)}`;
  return u.toString();
}

/** Backoff 1s,2s,4s… capped at 30s, with jitter. */
export function backoffDelay(attempt: number, rnd = Math.random): number {
  const base = Math.min(30_000, 1000 * 2 ** Math.max(0, attempt));
  return Math.round(base * (0.75 + rnd() * 0.5));
}

export interface RealtimeDeps {
  /** POST /realtime/ticket/ → ticket string, or null when the server reports realtime is disabled */
  getTicket: () => Promise<string | null>;
  /** API base ("/api" or "https://host/api") — decides the ws host */
  apiBase: string;
  origin: string;
  createSocket?: (url: string) => WebSocket;
  setTimer?: (fn: () => void, ms: number) => number;
  clearTimer?: (id: number) => void;
}

export class RealtimeClient {
  private ws: WebSocket | null = null;
  private handlers = new Set<RealtimeHandler>();
  private statusHandlers = new Set<(s: RealtimeStatus) => void>();
  private attempt = 0;
  private timer: number | null = null;
  private stopped = true;
  private recent = new Map<string, number>();
  status: RealtimeStatus = "idle";
  /** consecutive failed attempts since the last successful open */
  private failures = 0;
  private everOpened = false;
  private gaveUpAt = 0;
  /** server without WebSocket support (never opened): stop after this many failures to avoid console spam */
  static MAX_COLD_FAILURES = 3;
  static RESUME_AFTER_MS = 5 * 60_000;

  private deps: RealtimeDeps;
  constructor(deps: RealtimeDeps) {
    this.deps = deps;
  }

  private setStatus(s: RealtimeStatus) {
    this.status = s;
    this.statusHandlers.forEach((h) => h(s));
  }

  subscribe(h: RealtimeHandler): () => void {
    this.handlers.add(h);
    return () => this.handlers.delete(h);
  }
  onStatus(h: (s: RealtimeStatus) => void): () => void {
    this.statusHandlers.add(h);
    return () => this.statusHandlers.delete(h);
  }

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    void this.connect();
  }

  stop(): void {
    this.stopped = true;
    if (this.timer != null) (this.deps.clearTimer ?? ((id) => clearTimeout(id)))(this.timer);
    this.timer = null;
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      try {
        ws.close();
      } catch {
        /* ignore */
      }
    }
    this.setStatus("closed");
  }

  /** Same event within 1.5s with identical payload is delivered once (reconnect replays / double sends). */
  private isDuplicate(m: RealtimeMessage, now = Date.now()): boolean {
    const key = `${m.event}:${JSON.stringify(m.data)}`;
    for (const [k, t] of this.recent) if (now - t > 1500) this.recent.delete(k);
    if (this.recent.has(key)) return true;
    this.recent.set(key, now);
    return false;
  }

  handleRaw(raw: string): void {
    let m: RealtimeMessage;
    try {
      const p = JSON.parse(raw);
      if (!p || typeof p.event !== "string") return;
      m = { event: p.event, data: p.data && typeof p.data === "object" ? p.data : {} };
    } catch {
      return;
    }
    if (m.event !== "connection.ready" && this.isDuplicate(m)) return;
    this.handlers.forEach((h) => h(m));
  }

  /** Called on `online` / tab-visible: retries once if we gave up and enough time has passed. */
  resume(now = Date.now()): void {
    if (this.stopped || this.gaveUpAt === 0 || this.ws) return;
    if (now - this.gaveUpAt < RealtimeClient.RESUME_AFTER_MS) return;
    this.gaveUpAt = 0;
    this.failures = 0;
    void this.connect();
  }

  private schedule() {
    if (this.stopped) return;
    this.failures++;
    // never connected at all → the server most likely has no WebSocket endpoint; stop hammering it
    if (!this.everOpened && this.failures >= RealtimeClient.MAX_COLD_FAILURES) {
      this.gaveUpAt = Date.now();
      this.setStatus("closed");
      return;
    }
    const ms = backoffDelay(this.attempt++);
    this.timer = (this.deps.setTimer ?? ((fn, t) => setTimeout(fn, t) as unknown as number))(() => void this.connect(), ms);
  }

  private async connect(): Promise<void> {
    if (this.stopped) return;
    this.setStatus("connecting");
    let ticket: string | null;
    try {
      ticket = await this.deps.getTicket();
    } catch {
      this.setStatus("closed");
      this.schedule();
      return;
    }
    if (this.stopped) return;
    if (!ticket) {
      // server says realtime is off (no WebSocket endpoint deployed): never open a socket → no console errors.
      // resume() re-checks at most every 5 minutes.
      this.gaveUpAt = Date.now();
      this.setStatus("closed");
      return;
    }
    const ws = (this.deps.createSocket ?? ((u) => new WebSocket(u)))(wsUrlFor(ticket, this.deps.apiBase, { origin: this.deps.origin }));
    this.ws = ws;
    ws.onopen = () => {
      this.attempt = 0;
      this.failures = 0;
      this.everOpened = true;
      this.setStatus("open");
    };
    ws.onmessage = (e) => this.handleRaw(String(e.data));
    ws.onerror = () => {
      /* onclose follows */
    };
    ws.onclose = (e) => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.setStatus("closed");
      // 4401 = ticket rejected/expired → fetch a fresh one (normal path of connect())
      void e;
      this.schedule();
    };
  }
}
