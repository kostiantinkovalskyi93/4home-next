export const periods = { today: 1, "7d": 7, "30d": 30, "90d": 90 } as const;
export type Period = keyof typeof periods;
const fields = [
  "views",
  "sessions",
  "clicks",
  "starts",
  "attempts",
  "completed",
  "converted",
  "leads",
  "orderedLeads",
] as const;
export type Funnel = Record<(typeof fields)[number], number> & {
  since: string;
  until: string;
  days: number;
  test: boolean;
};
export function readReport(
  value: unknown,
  period: Period,
  test: boolean,
): Funnel | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Funnel;
  if (
    r.days !== periods[period] ||
    r.test !== test ||
    typeof r.since !== "string" ||
    typeof r.until !== "string" ||
    !(Date.parse(r.since) <= Date.parse(r.until))
  )
    return null;
  if (fields.some((k) => !Number.isSafeInteger(r[k]) || r[k] < 0)) return null;
  if (
    r.sessions > r.views ||
    r.clicks > r.sessions ||
    r.starts > r.clicks ||
    r.attempts > r.starts ||
    r.completed > r.attempts ||
    r.converted > r.sessions ||
    r.completed > r.converted ||
    r.orderedLeads > r.leads
  )
    return null;
  return {
    since: r.since,
    until: r.until,
    days: r.days,
    test: r.test,
    views: r.views,
    sessions: r.sessions,
    clicks: r.clicks,
    starts: r.starts,
    attempts: r.attempts,
    completed: r.completed,
    converted: r.converted,
    leads: r.leads,
    orderedLeads: r.orderedLeads,
  };
}
