import { isIP } from "node:net";

const productionHosts = new Set(["4home.kyiv.ua", "www.4home.kyiv.ua"]);
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const pathPattern =
  /^\/(about|kitchens|wardrobes|furniture|portfolio(\/[a-zA-Z0-9_-]{1,160})?|materials|process|contacts)?$/;
const allowed = new Set(
  "event_id session_id event_name page_path placement phone_slot project_id submission_id error_kind traffic_source utm_source utm_medium utm_term utm_campaign utm_content".split(
    " ",
  ),
);
const events = new Set(
  "phone_click telegram_click instagram_click estimate_click form_start form_submit_attempt form_submit_error project_view session_start".split(
    " ",
  ),
);
const placements = new Set(
  "header mobile_menu footer page project_top project_bottom form contacts sticky".split(
    " ",
  ),
);
const errors = new Set(
  "network timeout captcha rate_limit validation server upload unknown".split(
    " ",
  ),
);

function label(v: unknown, max: number) {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s &&
    s.length <= max &&
    /^[\p{L}\p{N} ._-]+$/u.test(s) &&
    !/(?:\d[ ._-]*){10}/.test(s)
    ? s
    : null;
}

function parse(input: unknown) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some((k) => !allowed.has(k))
  )
    return null;
  const e = input as Record<string, unknown>;
  const {
    event_id,
    session_id,
    event_name,
    page_path,
    placement,
    phone_slot,
    project_id,
    submission_id,
    error_kind,
  } = e;
  if (
    typeof event_id !== "string" ||
    !uuid.test(event_id) ||
    typeof session_id !== "string" ||
    !uuid.test(session_id) ||
    typeof event_name !== "string" ||
    !events.has(event_name) ||
    typeof page_path !== "string" ||
    !pathPattern.test(page_path) ||
    typeof placement !== "string" ||
    !placements.has(placement)
  )
    return null;
  if (
    event_name === "session_start" &&
    (placement !== "page" ||
      project_id != null ||
      !label(e.traffic_source, 100))
  )
    return null;
  if (
    project_id != null &&
    (typeof project_id !== "string" || !uuid.test(project_id))
  )
    return null;
  if (
    event_name === "project_view" &&
    (placement !== "page" ||
      !project_id ||
      !page_path.startsWith("/portfolio/"))
  )
    return null;
  if (
    event_name === "phone_click"
      ? phone_slot !== "primary" && phone_slot !== "secondary"
      : phone_slot != null
  )
    return null;
  if (event_name.startsWith("form_") && placement !== "form") return null;
  if (
    event_name.startsWith("form_submit_")
      ? typeof submission_id !== "string" || !uuid.test(submission_id)
      : submission_id != null
  )
    return null;
  if (
    event_name === "form_submit_error"
      ? typeof error_kind !== "string" || !errors.has(error_kind)
      : error_kind != null
  )
    return null;
  return {
    event_id,
    session_id,
    event_name,
    page_path,
    placement,
    phone_slot: phone_slot ?? null,
    project_id: project_id ?? null,
    submission_id: submission_id ?? null,
    error_kind: error_kind ?? null,
    traffic_source: label(e.traffic_source, 100)?.toLowerCase() ?? null,
    utm_source: label(e.utm_source, 100),
    utm_medium: label(e.utm_medium, 100),
    utm_term: label(e.utm_term, 200),
    utm_campaign: label(e.utm_campaign, 200),
    utm_content: label(e.utm_content, 200),
  };
}

// Best-effort per-process guard. Use an edge rate limit as well before public rollout.
const counts = new Map<string, number>();
let windowId = 0;
function permit(key: string, max: number) {
  const now = Math.floor(Date.now() / 60000);
  if (now !== windowId) {
    counts.clear();
    windowId = now;
  }
  const n = counts.get(key) ?? 0;
  if (n >= max || (!n && counts.size >= 12000)) return false;
  counts.set(key, n + 1);
  return true;
}

const maxBytes = 4096;
async function read(request: Request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBytes);
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > maxBytes) {
        void reader.cancel().catch(() => {});
        return undefined;
      }
      bytes.set(value, size);
      size += value.length;
    }
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, size)),
    ) as unknown;
  } finally {
    reader.releaseLock();
  }
}
function reply(status: number) {
  return new Response(null, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(status === 429 ? { "Retry-After": "60" } : {}),
    },
  });
}
export async function POST(request: Request) {
  const url = new URL(request.url);
  const local =
    process.env.NODE_ENV === "development" &&
    ["localhost", "127.0.0.1"].includes(url.hostname);
  const live = url.protocol === "https:" && productionHosts.has(url.host);
  const site = request.headers.get("sec-fetch-site");
  if (
    !(local || live) ||
    request.headers.get("origin") !== url.origin ||
    (site && site !== "same-origin") ||
    url.search
  )
    return reply(403);
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return reply(415);
  if (Number(request.headers.get("content-length")) > maxBytes)
    return reply(413);
  const ip = local
    ? "127.0.0.1"
    : request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim();
  if (!ip || !isIP(ip)) return reply(403);
  if (!permit("ip:" + ip, 120)) return reply(429);
  const body = await read(request).catch(() => null);
  if (body === undefined) return reply(413);
  const row = parse(body);
  if (!row) return reply(400);
  if (!permit("session:" + row.session_id.toLowerCase(), 45)) return reply(429);
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.ANALYTICS_SUPABASE_SECRET_KEY;
  if (!endpoint || !key || !key.startsWith("sb_secret_")) return reply(503);
  const is_test = !(
    live &&
    process.env.VERCEL_ENV === "production" &&
    process.env.ANALYTICS_EVENTS_MODE === "live"
  );
  try {
    const target = new URL(
      "/rest/v1/analytics_events?on_conflict=event_id",
      endpoint,
    );
    if (
      target.protocol !== "https:" ||
      !target.hostname.endsWith(".supabase.co")
    )
      return reply(503);
    const result = await fetch(target, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: {
        apikey: key,
        "Content-Type": "application/json",
        Prefer: "resolution=ignore-duplicates,return=minimal",
      },
      body: JSON.stringify({ ...row, is_test }),
      signal: AbortSignal.timeout(5000),
    });
    if (!result.ok) {
      const failure = await result.json().catch(() => null);
      const code = failure?.code;
      // PostgREST ignores event_id retries. The partial index also catches
      // independent deliveries of the same session with different event IDs.
      if (
        row.event_name === "session_start" &&
        code === "23505" &&
        typeof failure?.message === "string" &&
        failure.message.includes('"analytics_events_session_start_uidx"')
      )
        return reply(204);
      return reply(code === "23503" || code === "23514" ? 400 : 503);
    }
    return reply(204);
  } catch {
    return reply(503);
  }
}
