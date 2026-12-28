import { readReport, type Period, type Funnel } from "./report";
type WindowInfo = Pick<Funnel, "since" | "until" | "days" | "test">;
const counts = [
  "contacts",
  "phonePrimary",
  "phoneSecondary",
  "telegram",
  "instagram",
] as const;
export type Project = Omit<Funnel, keyof WindowInfo> &
  Record<(typeof counts)[number], number> & {
    projectId: string;
    title: string;
    category: string;
    cover: string | null;
  };
export type Projects = WindowInfo & { projects: Project[] };
export function readProjects(
  raw: unknown,
  period: Period,
  test: boolean,
  client = false,
): Projects | null {
  if (!raw || typeof raw !== "object") return null;
  const { since, until, days, test: flag, projects } = raw as Projects;
  const meta = { since, until, days, test: flag };
  if (
    !Array.isArray(projects) ||
    !readReport(
      {
        ...meta,
        views: 0,
        sessions: 0,
        clicks: 0,
        starts: 0,
        attempts: 0,
        completed: 0,
        converted: 0,
        leads: 0,
        orderedLeads: 0,
      },
      period,
      test,
    )
  )
    return null;
  const rows: Project[] = [];
  const ids = new Set<string>();
  for (const r of projects) {
    if (
      !r ||
      typeof r.projectId !== "string" ||
      !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(r.projectId) ||
      ids.has(r.projectId)
    )
      return null;
    ids.add(r.projectId);
    const f = readReport({ ...r, ...meta }, period, test);
    if (
      !f ||
      !f.sessions ||
      counts.some((k) => !Number.isSafeInteger(r[k]) || r[k] < 0) ||
      r.contacts !==
        r.phonePrimary + r.phoneSecondary + r.telegram + r.instagram
    )
      return null;
    const {
      views,
      sessions,
      clicks,
      starts,
      attempts,
      completed,
      converted,
      leads,
      orderedLeads,
    } = f;
    rows.push({
      views,
      sessions,
      clicks,
      starts,
      attempts,
      completed,
      converted,
      leads,
      orderedLeads,
      projectId: r.projectId,
      title:
        typeof r.title === "string" && r.title.trim()
          ? r.title
          : "Проєкт " + r.projectId.slice(0, 8),
      category: typeof r.category === "string" ? r.category : "",
      contacts: r.contacts,
      phonePrimary: r.phonePrimary,
      phoneSecondary: r.phoneSecondary,
      telegram: r.telegram,
      instagram: r.instagram,
      cover:
        client && typeof r.cover === "string" && r.cover.startsWith("https://")
          ? r.cover
          : null,
    });
  }
  return { ...meta, projects: rows };
}
