import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("cloudflare:workers", () => ({
  env: {
    SESSION_SECRET: "test-only-session-secret",
    STRIPE_SECRET_KEY: "test-key-must-not-enable-checkout",
    FAMILIES: { idFromName: (name: string) => name, get: () => ({ fetch: mocks.fetch }) },
  },
}));
import { api } from "./api";

describe("release payment boundary", () => {
  it.each(["/checkout", "/checkout/complete"])("rejects %s even with a payment key present", async (path) => {
    const response = await api(new Request(`https://example.com/api${path}`, {
      method: "POST", headers: { Origin: "https://example.com", "Content-Type": "application/json" },
      body: JSON.stringify({ minutes: 10, id: "cs_test" }),
    }));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ errorKey: "errors.purchasesAreUnavailable" });
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});

describe("removed reporting endpoint", () => {
  it.each(["GET", "POST"])("returns 404 for %s without creating a browser session", async (method) => {
    const response = await api(new Request("https://example.com/api/metrics", {
      method, headers: { Origin: "https://example.com" },
    }));
    expect(response.status).toBe(404);
    expect(response.headers.get("Set-Cookie")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});
