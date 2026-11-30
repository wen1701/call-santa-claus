import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { canRefreshApp, installHelpPlatform, isKeyboardOpen } from "./pwa";

describe("PWA mobile behavior", () => {
  it("recognizes iPad desktop user agents without treating ordinary Macs as iPhones", () => {
    expect(installHelpPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 5)).toBe("ios");
    expect(installHelpPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 0)).toBe("desktop");
    expect(installHelpPlatform("Mozilla/5.0 (iPhone)", 5)).toBe("ios");
    expect(installHelpPlatform("Mozilla/5.0 (Linux; Android)", 5)).toBe("android");
  });
  it("never refreshes over a dialog, editing control, or unfinished form", () => {
    for (const modal of [false, true]) for (const dirty of [false, true]) for (const editing of [false, true]) {
      expect(canRefreshApp({ modal, dirty, editing })).toBe(!modal && !dirty && !editing);
    }
  });
  it("does not mistake pinch zoom, address-bar movement, or a short screen for a keyboard", () => {
    expect(isKeyboardOpen(true, 844, 500, 1)).toBe(true);
    expect(isKeyboardOpen(false, 844, 500, 1)).toBe(false);
    expect(isKeyboardOpen(true, 844, 780, 1)).toBe(false);
    expect(isKeyboardOpen(true, 844, 420, 2)).toBe(false);
  });
});

function worker(windows = [{ id: "current" }]) {
  const handlers: Record<string, (event: any) => void> = {};
  const cache = { addAll: vi.fn().mockResolvedValue(undefined), match: vi.fn().mockResolvedValue(new Response("offline content")) };
  const caches = { open: vi.fn().mockResolvedValue(cache), keys: vi.fn().mockResolvedValue(["santa-offline-v2", "santa-offline-v3", "another-app"]), delete: vi.fn().mockResolvedValue(true) };
  const fetch = vi.fn().mockRejectedValue(new TypeError("offline"));
  const self = { location: { origin: "https://example.com" }, addEventListener: (name: string, fn: typeof handlers[string]) => { handlers[name] = fn; }, skipWaiting: vi.fn().mockResolvedValue(undefined), clients: { claim: vi.fn().mockResolvedValue(undefined), matchAll: vi.fn().mockResolvedValue(windows) } };
  runInNewContext(readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8"), { self, caches, fetch, URL, Response });
  const dispatch = async (name: string, fields: Record<string, unknown> = {}) => {
    let pending: Promise<unknown> | undefined;
    let response: Promise<Response> | undefined;
    handlers[name]({ ...fields, waitUntil: (value: Promise<unknown>) => { pending = value; }, respondWith: (value: Promise<Response>) => { response = value; } });
    await pending;
    return response;
  };
  return { dispatch, self, caches, cache, fetch };
}

describe("offline and update safety", () => {
  it("precaches only public fallback assets and does not activate an update automatically", async () => {
    const w = worker(); await w.dispatch("install");
    expect(w.cache.addAll).toHaveBeenCalledWith(["/offline.html", "/brand/icon-128.png"]);
    expect(w.self.skipWaiting).not.toHaveBeenCalled();
  });
  it("leaves API, third-party, audio, scripts and write requests to the network", async () => {
    const w = worker();
    for (const [url, method, mode] of [
      ["/api/account", "GET", "navigate"], ["/api", "GET", "navigate"], ["/api/call", "POST", "cors"],
      ["https://c.example.com/collect", "GET", "cors"], ["/audio/santa.mp3", "GET", "cors"], ["/assets/app.js", "GET", "cors"],
    ]) {
      expect(await w.dispatch("fetch", { request: { url: new URL(url, "https://example.com").href, method, mode } })).toBeUndefined();
    }
    expect(w.caches.open).not.toHaveBeenCalled();
  });
  it("returns an unredirected offline navigation without storing the original page", async () => {
    const w = worker();
    const response = await w.dispatch("fetch", { request: { url: "https://example.com/how-it-works?private=value", method: "GET", mode: "navigate" } });
    expect(await response?.text()).toBe("offline content");
    expect(response?.redirected).toBe(false);
    expect(w.cache.match).toHaveBeenCalledWith("/offline.html");
    expect(w.cache.addAll).not.toHaveBeenCalled();
  });
  it("keeps successful navigation responses online and uncached", async () => {
    const w = worker(); w.fetch.mockResolvedValueOnce(new Response("live"));
    const response = await w.dispatch("fetch", { request: { url: "https://example.com/parents", method: "GET", mode: "navigate" } });
    expect(await response?.text()).toBe("live");
    expect(w.caches.open).not.toHaveBeenCalled();
  });
  it("cleans only older Santa fallback caches and claims the first page", async () => {
    const w = worker(); await w.dispatch("activate");
    expect(w.caches.delete.mock.calls).toEqual([["santa-offline-v2"]]);
    expect(w.self.clients.claim).toHaveBeenCalledOnce();
  });
  it("refuses a manual update when another tab might contain an active call", async () => {
    const w = worker([{ id: "current" }, { id: "other" }]); const postMessage = vi.fn();
    await w.dispatch("message", { data: { type: "APPLY_UPDATE" }, source: { id: "current" }, ports: [{ postMessage }] });
    expect(postMessage).toHaveBeenCalledWith({ type: "UPDATE_BLOCKED" });
    expect(w.self.skipWaiting).not.toHaveBeenCalled();
  });
  it("allows an explicit update only from the sole open app window", async () => {
    const w = worker();
    await w.dispatch("message", { data: { type: "APPLY_UPDATE" }, source: { id: "wrong" }, ports: [] });
    expect(w.self.skipWaiting).not.toHaveBeenCalled();
    await w.dispatch("message", { data: { type: "APPLY_UPDATE" }, source: { id: "current" }, ports: [] });
    expect(w.self.skipWaiting).toHaveBeenCalledOnce();
  });
});
