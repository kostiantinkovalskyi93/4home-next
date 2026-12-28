import {
  campaign,
  createdSessionHere,
  sessionId,
  type Attribution,
} from "./contactClicks";

const marker = "4home:session-start:v1";
const validId =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
let state: string | undefined;
let sending = false;
let attempts = 0;
let nextTry = 0;

function remember(value: string) {
  state = value;
  try {
    sessionStorage.setItem(marker, value);
  } catch {
    /* In-memory marker remains usable. */
  }
}

function eventId(id: string) {
  if (state === undefined) {
    try {
      state = sessionStorage.getItem(marker) ?? "";
    } catch {
      state = "";
    }
  }
  const [stored, value] = state.split(":");
  if (stored === id && value === "done") return;
  if (stored === id && validId.test(value)) return value;
  // Never fabricate a new entry for an old session that predates this tracker.
  if (!createdSessionHere()) return;
  const fresh = crypto.randomUUID();
  remember(id + ":" + fresh);
  return fresh;
}

type Entry = Attribution & { landing_path: string };
const listeners = new Set<() => void>();

export function watchSessionStart(
  firstTouch: () => Entry | null,
  publicPath: RegExp,
) {
  let timer: number | undefined;
  function check() {
    window.clearTimeout(timer);
    if (
      sending ||
      attempts >= 3 ||
      document.visibilityState !== "visible" ||
      ("prerendering" in document && document.prerendering) ||
      !publicPath.test(location.pathname)
    )
      return;
    try {
      const touch = firstTouch();
      if (!touch || !publicPath.test(touch.landing_path)) return;
      const id = sessionId();
      const event = eventId(id);
      if (!event) return;
      const delay = nextTry - Date.now();
      if (delay > 0) {
        timer = window.setTimeout(check, delay);
        return;
      }
      const body = JSON.stringify({
        event_name: "session_start",
        session_id: id,
        event_id: event,
        page_path: touch.landing_path,
        placement: "page",
        ...campaign(touch),
      });
      void deliver(id, body);
    } catch {
      /* The public UI must work even without browser analytics APIs. */
    }
  }
  listeners.add(check);
  document.addEventListener("visibilitychange", check);
  document.addEventListener("prerenderingchange", check);
  window.addEventListener("pageshow", check);
  window.addEventListener("online", check);
  check();
  return () => {
    listeners.delete(check);
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", check);
    document.removeEventListener("prerenderingchange", check);
    window.removeEventListener("pageshow", check);
    window.removeEventListener("online", check);
  };
}

async function deliver(id: string, body: string) {
  sending = true;
  attempts++;
  try {
    const res = await fetch("/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      credentials: "omit",
      keepalive: true,
      redirect: "error",
      referrerPolicy: "strict-origin",
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 204) {
      remember(id + ":done");
      return;
    }
    if (res.status !== 408 && res.status !== 429 && res.status < 500) {
      attempts = 3;
      return;
    }
    if (res.status === 429) nextTry = Date.now() + 60000;
  } catch {
    /* A transient failure or timeout leaves the same event ID pending. */
  } finally {
    sending = false;
  }
  if (attempts < 3) {
    nextTry = Math.max(nextTry, Date.now() + (attempts === 1 ? 1500 : 5000));
    for (const check of listeners) check();
  }
}
