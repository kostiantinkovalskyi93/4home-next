import {
  campaign,
  currentProjectId,
  sessionId,
  type Attribution,
} from "./contactClicks";

// One visible visit per route entry. A reload starts a new visit, not a new session.
export function watchProject(
  path: string,
  visit: { current: string | null },
  firstTouch: () => Attribution | null,
) {
  if (visit.current !== path) visit.current = null;
  if (!/^\/portfolio\/[a-zA-Z0-9_-]{1,160}$/.test(path)) return;

  function report() {
    if (
      location.pathname !== path ||
      document.visibilityState !== "visible" ||
      visit.current === path
    )
      return;
    try {
      const projectId = currentProjectId();
      if (!projectId) return;
      const touch = firstTouch();
      if (!touch) return;
      const body = JSON.stringify({
        event_id: crypto.randomUUID(),
        session_id: sessionId(),
        event_name: "project_view",
        page_path: path,
        placement: "page",
        project_id: projectId,
        ...campaign(touch),
      });
      visit.current = path;
      observer.disconnect();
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
      // Rendering the portfolio must not depend on analytics.
    }
  }
  // Next can stream the project after the layout has committed.
  const observer = new MutationObserver(report);
  function restored(event: PageTransitionEvent) {
    if (!event.persisted) return;
    visit.current = null;
    report();
  }
  if (visit.current !== path) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-project-id", "data-project-slug"],
    });
    report();
  }
  document.addEventListener("visibilitychange", report);
  window.addEventListener("pageshow", restored);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", report);
    window.removeEventListener("pageshow", restored);
  };
}
