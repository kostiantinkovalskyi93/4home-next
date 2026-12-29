import { planningNote } from "../kitchens/planning";
import type { Metadata } from "next";

import { LeadForm } from "@/components/forms/LeadForm";

export const metadata: Metadata = {
  title: "Контакти та розрахунок вартості",
  description:
    "Залиште заявку на виготовлення меблів на замовлення у Києві. Опишіть проєкт, вкажіть орієнтовні розміри та додайте фото або ескіз.",
  alternates: {
    canonical: "/contacts",
  },
};

import { getPublishedPortfolioProject } from "@/lib/portfolio-db";
import type { LeadSourceContext } from "@/components/forms/LeadForm";

const pages = new Map([
  ["home", "/"],
  ["about", "/about"],
  ["process", "/process"],
  ["materials", "/materials"],
  ["kitchens", "/kitchens"],
  ["wardrobes", "/wardrobes"],
  ["furniture", "/furniture"],
  ["portfolio", "/portfolio"],
]);
const categories = new Map([
  ["kitchens", "Кухня"],
  ["hinged", "Розпашна шафа"],
  ["sliding", "Шафа-купе"],
  ["furniture", "Інші меблі"],
]);

async function resolveProject(from: string): Promise<LeadSourceContext | null> {
  const slug = from.match(/^portfolio\/([a-zA-Z0-9_-]{1,160})$/)?.[1];
  if (!slug) return null;
  try {
    const project = await getPublishedPortfolioProject(slug);
    if (!project || project.slug !== slug) return null;
    return {
      type: "portfolio_project",
      projectId: project.id,
      projectSlug: slug,
      projectTitle: project.title,
      projectCategory: project.category,
      coverImage: project.coverImage,
      projectPath: "/portfolio/" + slug,
    };
  } catch {
    console.error("Unable to load published lead reference");
    return null;
  }
}

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const from = typeof params.from === "string" ? params.from : "";
  const project = await resolveProject(from);
  const filter =
    from === "portfolio" &&
    typeof params.category === "string" &&
    categories.has(params.category)
      ? params.category
      : "";
  const sourcePath =
    project?.projectPath ??
    (pages.get(from) ?? "/contacts") + (filter ? "?category=" + filter : "");
  const furniture = filter
    ? categories.get(filter)
    : from === "kitchens" || from === "furniture"
      ? categories.get(from)
      : undefined;
  const note =
    from === "kitchens" ? planningNote(params.plan, params.extras) : "";
  return (
    <main>
      <LeadForm
        key={sourcePath + note}
        defaultComment={note}
        headingLevel="h1"
        sourceContext={project}
        sourcePath={sourcePath}
        defaultFurniture={furniture ?? "Поки не визначився"}
      />
    </main>
  );
}
