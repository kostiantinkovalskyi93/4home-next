import { readChannels } from "./channels";
import { readProjects, type Project } from "./projects";
import { createClient } from "@/lib/supabase/server";
import { periods, readReport, type Period } from "./report";

function reply(status: number, body: unknown = { ok: false }) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}
export async function GET(request: Request) {
  try {
    const db = await createClient();
    const {
      data: { user },
      error,
    } = await db.auth.getUser();
    if (error || !user) return reply(401);
    const admin = await db
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (admin.error) return reply(503);
    if (admin.data?.user_id !== user.id) return reply(403);
    const q = new URL(request.url).searchParams;
    const report = q.get("report");
    const basis = q.get("basis");
    const p = q.get("period"),
      mode = q.get("mode");
    if (
      q.size !== (report === "channels" ? 4 : 3) ||
      (report !== "funnel" && report !== "projects" && report !== "channels") ||
      (report === "channels" && basis !== "starts" && basis !== "actions") ||
      !p ||
      !Object.hasOwn(periods, p) ||
      (mode !== "test" && mode !== "real")
    )
      return reply(400);
    const period = p as Period;
    const key = process.env.ANALYTICS_SUPABASE_SECRET_KEY;
    const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!key?.startsWith("sb_secret_") || !endpoint) return reply(503);
    const url = new URL(
      report === "channels"
        ? "/rest/v1/rpc/fourhome_channels_v1"
        : report === "projects"
          ? "/rest/v1/rpc/fourhome_projects_v1"
          : "/rest/v1/rpc/fourhome_funnel_v1",
      endpoint,
    );
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co"))
      return reply(503);
    const result = await fetch(url, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_days: periods[period],
        p_test: mode === "test",
        ...(report === "channels" ? { p_basis: basis } : {}),
      }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) return reply(502);
    if (report === "channels" && (basis === "starts" || basis === "actions")) {
      const data = readChannels(
        await result.json(),
        period,
        mode === "test",
        basis,
      );
      return data
        ? reply(200, { ok: true, report, period, mode, basis, data })
        : reply(502);
    }
    if (report === "projects") {
      const data = readProjects(await result.json(), period, mode === "test");
      if (!data) return reply(502);
      await addCovers(db, data.projects);
      return reply(200, { ok: true, report, period, mode, data });
    }
    const data = readReport(await result.json(), period, mode === "test");
    return data
      ? reply(200, { ok: true, report: "funnel", period, mode, data })
      : reply(502);
  } catch {
    return reply(503);
  }
}

// Use the administrator's RLS session for media. Missing previews must not block metrics.
async function addCovers(
  db: Awaited<ReturnType<typeof createClient>>,
  projects: Project[],
) {
  const signal = AbortSignal.timeout(3500);
  try {
    for (let i = 0; i < projects.length; i += 40) {
      const batch = projects.slice(i, i + 40);
      const ids = batch.map((p) => p.projectId);
      const covers = new Map<string, string>();
      for (let start = 0; !signal.aborted; start += 200) {
        const { data, error } = await db
          .from("portfolio_media")
          .select("id,project_id,card_path,is_cover,sort_order")
          .in("project_id", ids)
          .eq("media_type", "photo")
          .eq("processing_status", "ready")
          .not("card_path", "is", null)
          .order("is_cover", { ascending: false, nullsFirst: false })
          .order("sort_order")
          .order("id")
          .range(start, start + 199)
          .abortSignal(signal);
        if (error || !data) break;
        for (const m of data)
          if (m.card_path && !covers.has(m.project_id))
            covers.set(m.project_id, m.card_path);
        if (data.length < 200 || covers.size === ids.length) break;
      }
      for (const p of batch) {
        const path = covers.get(p.projectId);
        if (path)
          p.cover = db.storage
            .from("portfolio-public")
            .getPublicUrl(path).data.publicUrl;
      }
      if (signal.aborted) return;
    }
  } catch {
    return;
  }
}
