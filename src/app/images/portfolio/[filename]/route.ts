import { createHash } from "node:crypto";

export const runtime = "nodejs";

const pattern = /^([a-z0-9]+(?:-[a-z0-9]+)*)-([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})\.webp$/;
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

function failure(status: number) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  const match = filename.length <= 255 && pattern.exec(filename);
  if (!match || new URL(request.url).pathname !== "/images/portfolio/" + filename) return failure(404);
  const [, slug, id] = match;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !apikey) return failure(503);

  const options: RequestInit = {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  };
  try {
    async function lookup(path: string) {
      const result = await fetch(new URL("/rest/v1/" + path, base), {
        ...options, headers: { apikey: apikey! },
      });
      if (!result.ok) throw new Error("Lookup failed");
      const rows = await result.json();
      if (!Array.isArray(rows) || rows.length > 1) throw new Error("Invalid lookup");
      return rows[0];
    }

    const project = await lookup(
      `portfolio_projects?select=id&slug=eq.${slug}&status=eq.published`
    );
    if (!project || !uuid.test(project.id)) return failure(404);
    const photo = await lookup(
      `portfolio_media?select=web_path&id=eq.${id}&project_id=eq.${project.id}&media_type=eq.photo&processing_status=eq.ready`
    );
    const path = `${project.id}/gallery/${id}.webp`;
    if (!photo || photo.web_path !== path) return failure(404);

    const source = await fetch(new URL("/storage/v1/object/public/portfolio-public/" + path, base), options);
    if (source.status === 404) return failure(404);
    if (source.status !== 200 || source.headers.get("content-type")?.split(";")[0] !== "image/webp") return failure(502);
    const bytes = await source.arrayBuffer();
    const data = new DataView(bytes);
    if (bytes.byteLength < 20 || data.getUint32(0) !== 0x52494646 ||
        data.getUint32(8) !== 0x57454250 || data.getUint32(4, true) + 8 !== bytes.byteLength) return failure(502);

    const tag = '"' + createHash("sha256").update(new Uint8Array(bytes)).digest("hex") + '"';
    const headers = new Headers({
      "Content-Type": "image/webp",
      "Content-Disposition": "inline",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Vercel-CDN-Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ETag: tag,
    });
    const modified = source.headers.get("last-modified");
    if (modified && Number.isFinite(Date.parse(modified))) headers.set("Last-Modified", modified);
    const tags = request.headers.get("if-none-match");
    if (tags?.split(",").some(t => t.trim() === "*" || t.trim().replace(/^W\//, "") === tag))
      return new Response(null, { status: 304, headers });
    headers.set("Content-Length", String(bytes.byteLength));
    return new Response(request.method === "HEAD" ? null : bytes, { headers });
  } catch {
    return failure(503);
  }
}

export const HEAD = GET;
