import { getFirstTouch } from "./FirstTouchTracker";
import { campaign, sessionId } from "./contactClicks";

export type FormErrorKind =
  | "validation"
  | "rate_limit"
  | "captcha"
  | "upload"
  | "server"
  | "timeout"
  | "network"
  | "unknown";

export function classifyResponse(status: number, code: unknown): FormErrorKind {
  if (status === 429 || code === "Too many requests") return "rate_limit";
  if (status === 408 || status === 504) return "timeout";
  if (typeof code === "string" && code.startsWith("Turnstile "))
    return "captcha";
  if (
    status === 413 ||
    status === 415 ||
    code === "Too many files" ||
    code === "Unsupported file type" ||
    code === "File is too large"
  )
    return "upload";
  if (status >= 500) return "server";
  if (code === "Invalid phone" || status === 400 || status === 422)
    return "validation";
  return "unknown";
}

type Interaction =
  | { name: "form_start" }
  | { name: "form_submit_attempt"; id: string }
  | { name: "form_submit_error"; id: string; kind: FormErrorKind };

// Whitelist every payload property. Never serialize controls, files or responses.
export function recordForm(event: Interaction, projectId?: string) {
  try {
    const touch = getFirstTouch();
    if (!touch) return;
    const body = JSON.stringify({
      event_id: crypto.randomUUID(),
      session_id: sessionId(),
      event_name: event.name,
      placement: "form",
      page_path: location.pathname,
      project_id: projectId,
      submission_id: event.name === "form_start" ? undefined : event.id,
      error_kind: event.name === "form_submit_error" ? event.kind : undefined,
      ...campaign(touch),
    });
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
    // Analytics must never block the lead request.
  }
}
