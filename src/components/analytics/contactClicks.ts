import { CONTACTS } from "@/data/contacts";

export type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_term?: string;
  traffic_source: string;
  utm_campaign?: string;
  utm_content?: string;
};

type Action =
  | { event_name: "phone_click"; phone_slot: "primary" | "secondary" }
  | { event_name: "telegram_click" | "instagram_click" };

const actions = new Map<string, Action>([
  [
    CONTACTS.primaryPhone.href,
    { event_name: "phone_click", phone_slot: "primary" },
  ],
  [
    CONTACTS.secondaryPhone.href,
    { event_name: "phone_click", phone_slot: "secondary" },
  ],
  [CONTACTS.telegram.href, { event_name: "telegram_click" }],
  [CONTACTS.instagram.href, { event_name: "instagram_click" }],
]);

const sessionKey = "4home:session:v1";
const uuid =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
let memoryId: string | undefined;
let createdHere = false;

// A pre-rollout tab may already have recorded actions but no start marker.
export function createdSessionHere() {
  return createdHere;
}

export function sessionId() {
  if (memoryId) return memoryId;
  try {
    const stored = sessionStorage.getItem(sessionKey);
    if (stored && uuid.test(stored)) return (memoryId = stored);
  } catch {
    // Storage may be blocked.
  }
  memoryId = crypto.randomUUID();
  createdHere = true;
  try {
    sessionStorage.setItem(sessionKey, memoryId);
  } catch {
    // Keep the ID in memory while this page is open.
  }
  return memoryId;
}

function placement(link: HTMLAnchorElement) {
  if (link.closest("#mobile-navigation")) return "mobile_menu";
  if (link.closest("header")) return "header";
  if (link.closest("footer")) return "footer";
  if (link.closest("form")) return "form";
  if (link.closest("#lead-form")) return "contacts";
  return "page";
}

// Only forward campaign labels, never the contact URL, query string or form data.
export function label(value: unknown, max: number) {
  if (typeof value !== "string") return;
  const s = value.trim();
  if (
    s &&
    s.length <= max &&
    /^[\p{L}\p{N} ._-]+$/u.test(s) &&
    !/(?:\d[ ._-]*){10}/.test(s)
  )
    return s;
}

export function currentProjectId() {
  const slug = /^\/portfolio\/([a-zA-Z0-9_-]{1,160})$/.exec(
    location.pathname,
  )?.[1];
  if (!slug) return;
  const project = document.querySelector<HTMLElement>(
    'main[data-project-id][data-project-slug="' + slug + '"]',
  );
  const id = project?.dataset.projectId;
  if (id && uuid.test(id)) return id;
}

export function campaign(touch: Attribution) {
  return {
    traffic_source: label(touch.traffic_source, 100),
    utm_source: label(touch.utm_source, 100),
    utm_medium: label(touch.utm_medium, 100),
    utm_campaign: label(touch.utm_campaign, 200),
    utm_content: label(touch.utm_content, 200),
    utm_term: label(touch.utm_term, 200),
  };
}

function estimate(link: HTMLAnchorElement) {
  const slot = link.dataset.estimate;
  if (
    !slot ||
    ![
      "header",
      "mobile_menu",
      "page",
      "project_top",
      "project_bottom",
    ].includes(slot)
  )
    return;
  return {
    event_name: "estimate_click",
    placement: slot,
  };
}

export function listenForContactClicks(firstTouch: () => Attribution | null) {
  const recent = new WeakMap<HTMLAnchorElement, number>();

  function onClick(event: MouseEvent) {
    if (
      !event.isTrusted ||
      event.defaultPrevented ||
      event.button !== (event.type === "auxclick" ? 1 : 0)
    )
      return;
    const link =
      event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(link instanceof HTMLAnchorElement)) return;
    const action =
      estimate(link) ?? actions.get(link.getAttribute("href") ?? "");
    if (!action) return;

    try {
      const now = performance.now();
      if (now - (recent.get(link) ?? -Infinity) < 750) return;
      const touch = firstTouch();
      if (!touch) return;
      const body = JSON.stringify({
        ...action,
        event_id: crypto.randomUUID(),
        session_id: sessionId(),
        page_path: location.pathname,
        placement: "placement" in action ? action.placement : placement(link),
        project_id: currentProjectId(),
        ...campaign(touch),
      });
      recent.set(link, now);
      void fetch("/api/analytics/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
      }).catch(() => {});
    } catch {
      // Never interrupt native navigation or dialing.
    }
  }

  const options = { capture: true, passive: true };
  document.addEventListener("click", onClick, options);
  document.addEventListener("auxclick", onClick, options);
  return () => {
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("auxclick", onClick, true);
  };
}
