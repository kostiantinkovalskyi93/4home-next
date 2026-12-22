import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProjectDetail } from "@/components/portfolio/ProjectDetail";
import { ProjectDetailScrollReset } from "@/components/portfolio/ProjectDetailScrollReset";
import { getPublishedPortfolioProject } from "@/lib/portfolio-db";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Props = {
  params: Promise<{ slug: string }>;
};

export const dynamic = "force-dynamic";

const loadProject = cache(getPublishedPortfolioProject);

function getProjectDescription(
  project: NonNullable<Awaited<ReturnType<typeof loadProject>>>,
) {
  const text = project.shortDescription?.trim() || project.solution?.trim();
  if (text) {
    const clean = text.replace(/\s+/g, " ");
    return clean.length <= 180
      ? clean
      : clean.slice(0, 177).replace(/\s+\S*$/, "") + "…";
  }
  return [
    project.title,
    project.location,
    project.color,
    "Проєкт меблів на замовлення від 4HOME",
  ]
    .filter(Boolean)
    .join(" · ");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await loadProject(slug);

  if (!project) {
    return {
      title: "Проєкт не знайдено",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = project.title;
  const socialTitle = `${project.title} — портфоліо ${SITE_NAME}`;
  const description = getProjectDescription(project);
  const canonical = `/portfolio/${project.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "article",
      url: canonical,
      siteName: SITE_NAME,
      locale: "uk_UA",
      title: socialTitle,
      description,
      images: [
        {
          url: project.coverImage,
          alt: `${project.title} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [project.coverImage],
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const project = await loadProject(slug);

  if (!project) {
    notFound();
  }

  const projectUrl = `${SITE_URL}/portfolio/${project.slug}`;
  const description = getProjectDescription(project);

  const projectJsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `${projectUrl}#project`,
    name: project.title,
    description,
    url: projectUrl,
    genre: project.category,
    image: Array.from(
      new Set(
        [project.coverImage, ...project.images.map(({ src }) => src)]
          .filter(Boolean)
          .map((src) => new URL(src, SITE_URL).href),
      ),
    ),
    creator: {
      "@type": "LocalBusiness",
      "@id": `${SITE_URL}/#business`,
      name: SITE_NAME,
      url: SITE_URL,
    },
    isPartOf: {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/portfolio#collection`,
      name: "Портфоліо 4HOME",
      url: `${SITE_URL}/portfolio`,
    },
    inLanguage: "uk-UA",
    ...(project.year
      ? {
          dateCreated: String(project.year),
        }
      : {}),
    ...(project.location
      ? {
          contentLocation: {
            "@type": "Place",
            name: project.location,
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Головна",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Портфоліо",
        item: `${SITE_URL}/portfolio`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: project.title,
        item: projectUrl,
      },
    ],
  };

  return (
    <>
      <ProjectDetailScrollReset routeKey={project.slug} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(projectJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <ProjectDetail project={project} />
    </>
  );
}
