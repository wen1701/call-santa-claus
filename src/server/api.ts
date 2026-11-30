import type { CallLimit } from "../lib/call-quota";
import { defaultT } from "../i18n";
import { env as bindings } from "cloudflare:workers";
import type { Secrets } from "./agora";
const encoder = new TextEncoder();
async function sign(s: string, key: string) {
  const k = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return Array.from(
    new Uint8Array(await crypto.subtle.sign("HMAC", k, encoder.encode(s))),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
async function identity(request: Request, env: Secrets) {
  if (!env.SESSION_SECRET) throw new Error("Missing session secret");
  const cookie = request.headers
    .get("cookie")
    ?.split("; ")
    .find((c) => c.startsWith("santa_family="))
    ?.split("=")[1];
  if (cookie) {
    const [id, mac] = cookie.split(".");
    if (
      /^[a-f0-9-]{36}$/.test(id) &&
      mac === (await sign(id, env.SESSION_SECRET))
    )
      return { id, cookie: null };
  }
  const id = crypto.randomUUID();
  return {
    id,
    cookie: `santa_family=${id}.${await sign(id, env.SESSION_SECRET)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`,
  };
}
export async function api(request: Request) {
  const response = await handleApi(request);
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(response.body, { status: response.status, headers });
}
async function handleApi(request: Request) {
  const env = bindings as unknown as Secrets;
  const url = new URL(request.url),
    path = url.pathname.replace("/api", "");
  if (request.method === "POST" && request.headers.get("origin") !== url.origin)
    return Response.json(
      {
        error: defaultT("errors.pleaseUseThisWebsiteToMakeRequests"),
        errorKey: "errors.pleaseUseThisWebsiteToMakeRequests",
      },
      { status: 403 },
    );
  try {
    const supported = request.method === "GET" ? path === "/account"
      : request.method === "POST" && ["/call/start", "/call/heartbeat", "/call/stop", "/account/delete", "/checkout", "/checkout/complete"].includes(path);
    if (!supported) return Response.json({ errorKey: "errors.notFound" }, { status: 404 });
    const who = await identity(request, env),
      stub = env.FAMILIES.get(env.FAMILIES.idFromName(who.id));
    const internal = (p: string, body?: unknown) =>
      stub.fetch(
        new Request(`https://internal${p}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body ?? {}),
        }),
      );
    let response: Response;
    const networkLimiter = async () => {
      const key = await sign(request.headers.get("cf-connecting-ip") ?? "local", env.SESSION_SECRET);
      return { name: `limit-${key}`, stub: env.FAMILIES.get(env.FAMILIES.idFromName(`limit-${key}`)) };
    };
    if (path === "/account" && request.method === "GET") {
      response = await internal("/account");
      if (response.ok) {
        const account = await response.json() as { callLimit: CallLimit };
        const limiter = await networkLimiter();
        const network = await (await limiter.stub.fetch(new Request("https://internal/limit/status"))).json() as CallLimit;
        response = Response.json({ ...account, callLimit: network.remaining < account.callLimit.remaining ? network : account.callLimit });
      }
    } else if (path === "/call/start" && request.method === "POST") {
      const input = await request.json();
      const limiter = await networkLimiter();
      const attemptId = crypto.randomUUID();
      const limit = await limiter.stub.fetch(new Request("https://internal/limit", { method: "POST", body: JSON.stringify({ attemptId }) }));
      if (!limit.ok) response = limit;
      else {
        let succeeded = false;
        try { response = await internal("/start", { ...(input as object), quotaReservation: { networkName: limiter.name, networkAttempt: attemptId } }); succeeded = response.ok; }
        finally {
          // Release only this reservation on failure; never erase other callers' quota.
          if (!succeeded) await limiter.stub.fetch(new Request("https://internal/limit/finish", { method: "POST", body: JSON.stringify({ attemptId, succeeded: false }) }));
        }
      }
    } else if (path === "/call/heartbeat" && request.method === "POST")
      response = await internal("/heartbeat", await request.json());
    else if (path === "/call/stop" && request.method === "POST")
      response = await internal("/stop", await request.json());
    else if (path === "/account/delete" && request.method === "POST")
      response = await internal("/delete");
    else if ((path === "/checkout" || path === "/checkout/complete") && request.method === "POST") {
      // This example has no complete payment lifecycle. A provider key must not enable it.
      response = Response.json(
        { error: defaultT("errors.purchasesAreUnavailable"), errorKey: "errors.purchasesAreUnavailable" },
        { status: 503 },
      );
    } else
      response = Response.json(
        { error: defaultT("errors.notFound"), errorKey: "errors.notFound" },
        { status: 404 },
      );
    const headers = new Headers(response.headers);
    if (who.cookie) headers.set("Set-Cookie", who.cookie);
    return new Response(response.body, { status: response.status, headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    // A fixed diagnostic category is safe to expose; never return raw provider errors.
    const failureKind = /blockConcurrencyWhile/i.test(message) ? "object_lock_timeout"
      : /reset|restarted|replaced/i.test(message) ? "object_reset"
      : /timeout|timed out/i.test(message) ? "request_timeout"
      : "internal";
    return Response.json(
      {
        error: defaultT("errors.theServiceIsTemporarilyUnavailablePleaseTry"),
        errorKey: "errors.theServiceIsTemporarilyUnavailablePleaseTry",
        failureKind,
      },
      { status: 503 },
    );
  }
}
