import arcjet, { detectBot, fixedWindow, shield } from "@arcjet/next";
import { jsonError } from "@/lib/api-response";

const MODE = process.env.ARCJET_MODE === "LIVE" ? "LIVE" : "DRY_RUN";

// Per-IP fixed windows. Auth endpoints use stricter presets than the catalog
// and library APIs: 5 logins per minute and 3 password resets per hour.
const LIMITS = {
  default: { window: "60s", max: 30 },
  register: { window: "60s", max: 5 },
  login: { window: "60s", max: 5 },
  password: { window: "1h", max: 3 },
  token: { window: "1h", max: 10 },
  upload: { window: "1h", max: 20 },
  review: { window: "1h", max: 10 },
  request: { window: "1h", max: 8 },
  sensitive: { window: "15m", max: 10 },
  media: { window: "60s", max: 300 },
};

let warned = false;
const clients = new Map();

// Arcjet's rate limit is keyed on ip.src. A request with no forwarding
// headers (direct exposure, local tooling, a proxy that forgets XFF) has no
// key, and Arcjet then allows it unconditionally — an easy bypass. Requests
// without any client-IP header fall back to one shared in-process window per
// preset so they are still bounded.
const WINDOW_MS = { "60s": 60_000, "15m": 900_000, "1h": 3_600_000 };
const fallbackBuckets = new Map();

// Arcjet ignores loopback, private and link-local addresses, so a loopback
// XFF (local Next server) or a missing header leaves the limit unkeyed and
// therefore unenforced. Only a routable client IP counts; everything else
// falls back to the shared per-preset window below.
function isRoutableIp(value) {
  const ip = String(value ?? "")
    .split(",")[0]
    .trim()
    .replace(/^\[|\]$/g, "")
    .replace(/^::ffff:/i, "");
  if (!ip) return false;

  if (ip.includes(":")) {
    const lower = ip.toLowerCase();
    return !(
      lower === "::1" ||
      lower === "::" ||
      /^f[cd]/.test(lower) ||
      /^fe[89ab]/.test(lower)
    );
  }

  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  return true;
}

function hasClientIp(request) {
  try {
    const headers = request.headers;
    const raw =
      headers.get("x-forwarded-for") ||
      headers.get("x-real-ip") ||
      headers.get("cf-connecting-ip") ||
      headers.get("x-vercel-forwarded-for") ||
      "";
    return isRoutableIp(raw);
  } catch {
    return false;
  }
}

function fallbackRateLimit(preset) {
  const rule = LIMITS[preset] ?? LIMITS.default;
  const now = Date.now();
  let bucket = fallbackBuckets.get(preset);

  if (!bucket || now - bucket.start >= WINDOW_MS[rule.window]) {
    bucket = { start: now, count: 0 };
    fallbackBuckets.set(preset, bucket);
  }

  bucket.count += 1;
  return bucket.count <= rule.max;
}


function getClient(preset) {
  const key = process.env.ARCJET_KEY?.trim();

  if (!key) {
    if (!warned) {
      warned = true;
      console.warn(
        "[arcjet] ARCJET_KEY is not set; rate limiting and bot protection are disabled.",
      );
    }
    return null;
  }

  if (!key.startsWith("ajkey_")) {
    if (!warned) {
      warned = true;
      console.error(
        "[arcjet] ARCJET_KEY must be an Actor Key (ajkey_...). Protection stays disabled.",
      );
    }
    return null;
  }

  const name = preset in LIMITS ? preset : "default";
  if (!clients.has(name)) {
    clients.set(
      name,
      arcjet({
        key,
        characteristics: ["ip.src"],
        rules: [
          shield({ mode: MODE }),
          detectBot({
            mode: MODE,
            allow: ["CATEGORY:SEARCH_ENGINE"],
          }),
          fixedWindow({ mode: MODE, ...LIMITS[name] }),
        ],
      }),
    );
  }

  return clients.get(name);
}

// Arcjet's Next.js SDK forwards all request headers and cookies to its cloud.
// The enabled rules only need the IP, method, path and user agent, so strip
// session cookies, bearer tokens and the Referer (which can carry reset or
// verification tokens in the URL) before the request leaves the server.
function minimalRequest(request) {
  try {
    const headers = new Headers(request.headers);
    for (const name of ["cookie", "authorization", "referer"]) {
      headers.delete(name);
    }
    return new Request(request.url, { method: request.method, headers });
  } catch {
    return request;
  }
}

export async function checkRequest(request, preset = "default") {
  if (!hasClientIp(request)) {
    return {
      enabled: true,
      allowed: fallbackRateLimit(preset),
      decision: null,
      rateLimited: true,
    };
  }

  const aj = getClient(preset);

  if (!aj) {
    return { enabled: false, allowed: true, decision: null };
  }

  try {
    const decision = await aj.protect(minimalRequest(request));
    return { enabled: true, allowed: !decision.isDenied(), decision };
  } catch (error) {
    console.error(
      "[arcjet] decision failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { enabled: true, allowed: true, decision: null };
  }
}

export async function guardRequest(request, preset = "default") {
  const gate = await checkRequest(request, preset);

  if (gate.allowed) {
    return null;
  }

  const reason = gate.decision?.reason;
  const rateLimited =
    gate.rateLimited === true || reason?.isRateLimit?.() === true;

  return jsonError(
    rateLimited
      ? "Too many attempts. Please try again later."
      : "This request was blocked.",
    rateLimited ? 429 : 403,
    rateLimited ? "RATE_LIMITED" : "FORBIDDEN",
  );
}

// Server actions have no Request of their own; rebuild one from the incoming
// headers so uploads and other expensive actions share the same per-IP limits.
export async function guardAction(preset = "default") {
  const { headers } = await import("next/headers");
  const incoming = await headers();
  const base =
    process.env.AUTH_URL || process.env.APP_URL || "http://localhost:3000";
  const gate = await checkRequest(
    new Request(base, { headers: new Headers(incoming) }),
    preset,
  );

  if (gate.allowed) {
    return null;
  }

  const reason = gate.decision?.reason;
  return {
    error:
      gate.rateLimited === true || reason?.isRateLimit?.() === true
        ? "Too many requests. Please try again later."
        : "This request was blocked.",
  };
}
