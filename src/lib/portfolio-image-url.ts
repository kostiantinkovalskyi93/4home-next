import { SITE_URL } from "@/lib/site";

const gallery = /^\/storage\/v1\/object\/public\/portfolio-public\/([a-f0-9-]{36})\/gallery\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.webp)$/;

export function portfolioImageUrl(projectId: string, slug: string, src: string) {
  const match = gallery.exec(new URL(src).pathname);
  if (!match || match[1] !== projectId || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
      || slug.length + 42 > 255) {
    throw new Error("Invalid portfolio image mapping for " + projectId);
  }
  return SITE_URL + "/images/portfolio/" + slug + "-" + match[2];
}
