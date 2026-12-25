import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

const VERCEL_ANALYTICS_URL = "https://api.vercel.com/v1/query/web-analytics";

const PERIODS = {
  today: 1,
  "7d": 7,
  "30d": 30,
} as const;

type Period = keyof typeof PERIODS;

type AnalyticsDimension =
  | "day"
  | "requestPath"
  | "referrerHostname"
  | "country"
  | "deviceType"
  | "browserName"
  | "osName";

function isPeriod(value: string | null): value is Period {
  return value !== null && Object.hasOwn(PERIODS, value);
}

function getDateRange(period: Period) {
  const until = new Date();

  const since = new Date(until);

  if (period === "today") {
    since.setUTCHours(0, 0, 0, 0);
  } else {
    since.setUTCDate(since.getUTCDate() - PERIODS[period]);
  }

  return {
    since: since.toISOString(),
    until: until.toISOString(),
  };
}

async function fetchVercelAnalytics(
  path: string,
  token: string,
  params: URLSearchParams,
) {
  const response = await fetch(
    `${VERCEL_ANALYTICS_URL}/${path}?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    console.error(
      "Vercel Web Analytics API request failed:",
      path,
      response.status,
    );

    throw new Error(`Vercel Analytics request failed: ${response.status}`);
  }

  if (!data || typeof data !== "object" || !("data" in data))
    throw new Error("Invalid analytics response");
  const metrics = (row: unknown) =>
    !!row &&
    typeof row === "object" &&
    "visitors" in row &&
    "pageviews" in row &&
    typeof row.visitors === "number" &&
    typeof row.pageviews === "number";
  const by = params.get("by");
  if (
    by
      ? !Array.isArray(data.data) ||
        !data.data.every(
          (row) =>
            metrics(row) &&
            (by !== "requestPath" || typeof row.requestPath === "string"),
        )
      : !metrics(data.data)
  )
    throw new Error("Invalid traffic metrics");
  return data;
}

function createBaseParams(
  teamId: string,
  projectId: string,
  since: string,
  until: string,
) {
  return new URLSearchParams({
    teamId,
    projectId,
    since,
    until,
  });
}

function createAggregateParams(
  teamId: string,
  projectId: string,
  since: string,
  until: string,
  by: AnalyticsDimension,
) {
  return new URLSearchParams({
    teamId,
    projectId,
    since,
    until,
    by,
  });
}
type LeadStatus = "new" | "in_progress" | "done";

type LeadAnalyticsRow = {
  status: LeadStatus;
  traffic_source: string | null;
};

async function fetchLeadAnalytics(
  supabase: Awaited<ReturnType<typeof createClient>>,
  since: string,
  until: string,
) {
  const { data, error } = await supabase
    .from("leads")
    .select("status, traffic_source")
    .eq("is_test", false)
    .gte("created_at", since)
    .lte("created_at", until);

  if (error) {
    console.error("Failed to load lead analytics:", error);

    throw new Error("Failed to load lead analytics.");
  }

  const leads = (data ?? []) as LeadAnalyticsRow[];

  const counts = new Map<string, number>();
  for (const lead of leads) {
    const source = lead.traffic_source?.trim() || "";
    counts.set(source, (counts.get(source) ?? 0) + 1);
  }
  return {
    sources: Array.from(counts, ([source, count]) => ({ source, count })).sort(
      (a, b) => b.count - a.count,
    ),
    total: leads.length,
    new: leads.filter((lead) => lead.status === "new").length,
    inProgress: leads.filter((lead) => lead.status === "in_progress").length,
    done: leads.filter((lead) => lead.status === "done").length,
  };
}

export async function GET(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { error: "Потрібна авторизація адміністратора." },
      { status: 401 },
    );
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !admin) {
    return NextResponse.json(
      { error: "Недостатньо прав адміністратора." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const requestedPeriod = url.searchParams.get("period");

  const period: Period = isPeriod(requestedPeriod) ? requestedPeriod : "7d";

  const { since, until } = getDateRange(period);

  const source = url.searchParams.get("source");
  if (source === "leads") {
    try {
      const leads = await fetchLeadAnalytics(supabase, since, until);
      return NextResponse.json({ ok: true, period, leads });
    } catch {
      return NextResponse.json(
        { error: "Не вдалося завантажити заявки." },
        { status: 502 },
      );
    }
  }
  const token = process.env.VERCEL_ANALYTICS_API_TOKEN;
  const projectId = process.env.VERCEL_ANALYTICS_PROJECT_ID;
  const teamId = process.env.VERCEL_ANALYTICS_TEAM_ID;

  if (!token || !projectId || !teamId) {
    return NextResponse.json(
      {
        ok: false,
        period,
        available: false,
        error:
          "Відвідуваність недоступна. Vercel Analytics не налаштовано для цього середовища.",
      },
      { status: source === "traffic" ? 200 : 503 },
    );
  }
  const baseParams = createBaseParams(teamId, projectId, since, until);

  try {
    const [
      totals,
      timeline,
      pages,
      referrers,
      countries,
      devices,
      browsers,
      operatingSystems,
      leads,
      portfolioProjectsResult,
    ] = await Promise.all([
      fetchVercelAnalytics("visits/count", token, baseParams),

      fetchVercelAnalytics(
        "visits/aggregate",
        token,
        createAggregateParams(teamId, projectId, since, until, "day"),
      ),

      fetchVercelAnalytics(
        "visits/aggregate",
        token,
        createAggregateParams(teamId, projectId, since, until, "requestPath"),
      ),

      fetchVercelAnalytics(
        "visits/aggregate",
        token,
        createAggregateParams(
          teamId,
          projectId,
          since,
          until,
          "referrerHostname",
        ),
      ),

      fetchVercelAnalytics(
        "visits/aggregate",
        token,
        createAggregateParams(teamId, projectId, since, until, "country"),
      ),

      fetchVercelAnalytics(
        "visits/aggregate",
        token,
        createAggregateParams(teamId, projectId, since, until, "deviceType"),
      ),

      fetchVercelAnalytics(
        "visits/aggregate",
        token,
        createAggregateParams(teamId, projectId, since, until, "browserName"),
      ),

      fetchVercelAnalytics(
        "visits/aggregate",
        token,
        createAggregateParams(teamId, projectId, since, until, "osName"),
      ),
      source === "traffic" ? null : fetchLeadAnalytics(supabase, since, until),
      supabase
        .from("portfolio_projects")
        .select("slug, title")
        .eq("status", "published"),
    ]);

    if (portfolioProjectsResult.error) {
      console.error(
        "Failed to load portfolio project titles for analytics:",
        portfolioProjectsResult.error,
      );
    }

    const projectTitles = Object.fromEntries(
      (portfolioProjectsResult.data ?? [])
        .filter(
          (project): project is { slug: string; title: string } =>
            typeof project.slug === "string" &&
            typeof project.title === "string",
        )
        .map((project) => [project.slug, project.title]),
    );

    const timelineRows =
      typeof timeline === "object" &&
      timeline !== null &&
      "data" in timeline &&
      Array.isArray(timeline.data)
        ? timeline.data
        : [];

    const todayTimelineTotal =
      period === "today"
        ? timelineRows.reduce(
            (sum, row) => {
              if (typeof row !== "object" || row === null) {
                return sum;
              }

              const pageviews =
                "pageviews" in row && typeof row.pageviews === "number"
                  ? row.pageviews
                  : 0;
              const visitors =
                "visitors" in row && typeof row.visitors === "number"
                  ? row.visitors
                  : 0;

              return {
                pageviews: sum.pageviews + pageviews,
                visitors: sum.visitors + visitors,
              };
            },
            { pageviews: 0, visitors: 0 },
          )
        : null;

    const normalizedTotals =
      todayTimelineTotal !== null ? { data: todayTimelineTotal } : totals;

    const totalVisitors =
      typeof normalizedTotals === "object" &&
      normalizedTotals !== null &&
      "data" in normalizedTotals &&
      typeof normalizedTotals.data === "object" &&
      normalizedTotals.data !== null &&
      "visitors" in normalizedTotals.data &&
      typeof normalizedTotals.data.visitors === "number"
        ? normalizedTotals.data.visitors
        : 0;

    const conversion =
      leads && totalVisitors > 0
        ? Number(((leads.total / totalVisitors) * 100).toFixed(1))
        : null;

    return NextResponse.json({
      ok: true,
      period,
      range: {
        since,
        until,
      },
      updatedAt: new Date().toISOString(),
      analytics: {
        totals: normalizedTotals,
        timeline,
        pages,
        referrers,
        countries,
        devices,
        browsers,
        operatingSystems,
        leads,
        conversion,
        projectTitles,
      },
    });
  } catch (error) {
    console.error("Failed to load CMS analytics:", error);

    return NextResponse.json(
      {
        error: "Відвідуваність тимчасово недоступна.",
      },
      { status: 502 },
    );
  }
}
