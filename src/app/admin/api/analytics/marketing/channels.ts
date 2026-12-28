import { periods, type Period } from "./report";
export type Basis = "starts" | "actions";
function obj(x: unknown) {
  if (!x || typeof x !== "object" || Array.isArray(x)) throw Error();
  return x as Record<string, unknown>;
}
function list<T>(x: unknown, parse: (v: unknown) => T): T[] {
  if (!Array.isArray(x)) throw Error();
  return x.map(parse);
}
function str(x: unknown) {
  if (x === null || typeof x === "string") return x;
  throw Error();
}
function timestamp(x: unknown) {
  if (typeof x === "string" && Number.isFinite(Date.parse(x))) return x;
  throw Error();
}
function counts<K extends string>(x: Record<string, unknown>, ...keys: K[]) {
  const result = {} as Record<K, number>;
  for (const key of keys) {
    const n = x[key];
    if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0)
      throw Error();
    result[key] = n;
  }
  return result;
}
function row(v: unknown) {
  const r = obj(v),
    n = counts(
      r,
      "sessions",
      "withoutActions",
      "views",
      "viewers",
      "clicks",
      "starts",
      "attempts",
      "contacts",
      "phonePrimary",
      "phoneSecondary",
      "telegram",
      "instagram",
      "leads",
      "converted",
    );
  if (
    !n.sessions ||
    n.converted > n.sessions ||
    n.converted > n.leads ||
    n.withoutActions > n.sessions
  )
    throw Error();
  return {
    ...n,
    conversionPct: (100 * n.converted) / n.sessions,
    source: str(r.source),
    medium: str(r.medium),
    campaign: str(r.campaign),
    content: str(r.content),
    terms: list(r.terms, (v) => {
      const t = obj(v);
      return { term: str(t.term), ...counts(t, "sessions") };
    }),
    projects: list(r.projects, (v) => {
      const p = obj(v);
      return {
        projectId: str(p.projectId),
        title: str(p.title),
        ...counts(p, "sessions", "views"),
      };
    }),
  };
}
export type ChannelRow = ReturnType<typeof row>;
export function readChannels(
  value: unknown,
  period: Period,
  test: boolean,
  basis: Basis,
) {
  try {
    const d = obj(value),
      coverage = d.coverage;
    if (
      d.days !== periods[period] ||
      d.test !== test ||
      d.basis !== basis ||
      !["observed", "partial", "no_starts"].includes(String(coverage)) ||
      typeof coverage !== "string"
    )
      return null;
    const diagnostics = counts(
      obj(d.diagnostics),
      "starts",
      "actions",
      "startsWithoutActions",
      "actionsWithoutStart",
      "conflictingLeads",
    );
    const total = d.total === null ? null : row(d.total),
      channels = list(d.channels, row),
      campaigns = list(d.campaigns, row),
      publications = list(d.publications, row);
    if (
      (total?.sessions ?? 0) !== diagnostics[basis] ||
      [channels, campaigns, publications].some(
        (rows) =>
          rows.reduce((a, r) => a + r.sessions, 0) !== diagnostics[basis],
      )
    )
      return null;
    return {
      days: periods[period],
      basis,
      test,
      coverage,
      diagnostics,
      total,
      channels,
      campaigns,
      publications,
      since: timestamp(d.since),
      until: timestamp(d.until),
      firstObservedStart:
        d.firstObservedStart === null ? null : timestamp(d.firstObservedStart),
    };
  } catch {
    return null;
  }
}
export type Channels = NonNullable<ReturnType<typeof readChannels>>;
