import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import policy from "../lib/demo-policy.json";
import type { Secrets } from "./agora";

const provider = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn() }));
vi.mock("cloudflare:workers", () => ({
  DurableObject: class {
    constructor(public ctx: unknown, public env: unknown) {}
  },
}));
vi.mock("./agora", () => ({ startAgent: provider.start, stopAgent: provider.stop }));
vi.mock("./avatar", () => ({ santaVideoAvailable: () => false, VIDEO_MAX_SECONDS: 120 }));
import { Family } from "./family";

function fixture() {
  const values = new Map<string, unknown>();
  const storage = {
    get: async (key: string) => structuredClone(values.get(key)),
    put: async (key: string, value: unknown) => { values.set(key, structuredClone(value)); },
    setAlarm: vi.fn(), deleteAlarm: vi.fn(), deleteAll: async () => values.clear(),
  };
  const quotaFetch = vi.fn(async (_request: Request) => Response.json({ ok: true }));
  // Deliberately only the core binding: calls must not require a metrics database.
  const env = { FAMILIES: { idFromName: (name: string) => name, get: () => ({ fetch: quotaFetch }) } };
  const family = new Family({ storage } as unknown as DurableObjectState, env as unknown as Secrets);
  const send = (path: string, body = {}) => family.fetch(new Request(`https://internal${path}`, { method: "POST", body: JSON.stringify(body) }));
  const start = () => send("/start", { character: "santa", mode: "voice", language: "en", children: [], quotaReservation: { networkName: "test-network", networkAttempt: "test-attempt" } });
  return { family, storage, quotaFetch, send, start };
}
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date("2026-11-30T00:00:00Z"));
  provider.start.mockReset().mockResolvedValue({ id: "test-session", agentId: "test-agent", character: "santa", mode: "voice", maxSeconds: 60 });
  provider.stop.mockReset().mockResolvedValue(undefined);
});
afterEach(() => vi.useRealTimers());

describe("call lifecycle without reporting or payments", () => {
  it("settles connected time once and keeps one active call", async () => {
    const f = fixture();
    expect((await f.start()).status).toBe(200);
    expect((await f.start()).status).toBe(409);
    await f.send("/heartbeat", { id: "test-session", connected: true });
    vi.setSystemTime(Date.now() + 5000);
    const result = await (await f.send("/stop", { id: "test-session" })).json();
    expect(result).toMatchObject({ seconds: policy.welcomeSeconds - 5, history: [{ seconds: 5 }] });
    await f.send("/stop", { id: "test-session" });
    expect(provider.stop).toHaveBeenCalledTimes(1);
    expect((await f.family.read()).active).toBeUndefined();
    expect(f.storage.deleteAlarm).toHaveBeenCalled();
  });
  it("cancels an unconnected call without consuming minutes", async () => {
    const f = fixture(); await f.start();
    vi.setSystemTime(Date.now() + 12000);
    await f.send("/stop", { id: "test-session" });
    expect(await f.family.read()).toMatchObject({ seconds: policy.welcomeSeconds, history: [] });
    const request = f.quotaFetch.mock.calls[0][0];
    expect(await request.json()).toMatchObject({ succeeded: false });
  });
  it("cleans up an abandoned call with bounded heartbeat grace", async () => {
    const f = fixture(); await f.start();
    await f.send("/heartbeat", { id: "test-session", connected: true });
    vi.setSystemTime(Date.now() + 30000);
    await f.family.alarm();
    expect(await f.family.read()).toMatchObject({ seconds: policy.welcomeSeconds - 8, history: [{ seconds: 8 }] });
    expect(provider.stop).toHaveBeenCalledWith(expect.anything(), "test-agent");
    expect((await f.family.read()).active).toBeUndefined();
  });
  it("keeps cleanup retryable if the provider cannot stop yet", async () => {
    const f = fixture(); await f.start();
    provider.stop.mockRejectedValueOnce(new Error("temporary failure"));
    await f.family.alarm();
    expect((await f.family.read()).active).toBeDefined();
    expect(f.storage.setAlarm).toHaveBeenLastCalledWith(Date.now() + 10000);
    await f.family.alarm();
    expect((await f.family.read()).active).toBeUndefined();
  });
  it("rejects the removed credit path without changing the balance", async () => {
    const f = fixture();
    expect((await f.send("/credit", { id: "unused", seconds: 99999 })).status).toBe(404);
    expect((await f.family.read()).seconds).toBe(policy.welcomeSeconds);
  });
});
