import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getPublishedPortfolioProjects } from "@/lib/portfolio-db";
import Kitchen from "./Kitchen";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Кухні на замовлення у Києві — фото та прорахунок",
  description:
    "Кухні на замовлення у Києві та передмісті. Індивідуальні розміри, підбір матеріалів, виготовлення, доставка та монтаж.",
  alternates: {
    canonical: "/kitchens",
  },
  openGraph: {
    type: "website",
    url: "/kitchens",
    locale: "uk_UA",
    siteName: SITE_NAME,
    title: "Кухні на замовлення у Києві",
    description:
      "Кухні на замовлення у Києві та передмісті. Індивідуальні розміри, підбір матеріалів, виготовлення, доставка та монтаж.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Кухні на замовлення у Києві",
    description:
      "Кухні на замовлення у Києві та передмісті. Індивідуальні розміри, підбір матеріалів, виготовлення, доставка та монтаж.",
  },
};

const serviceJsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${SITE_URL}/kitchens#service`,
  name: "Кухні на замовлення",
  url: `${SITE_URL}/kitchens`,
  description:
    "Проєктування, виготовлення, доставка та встановлення кухонь за індивідуальними розмірами у Києві та передмісті.",
  provider: {
    "@type": "LocalBusiness",
    "@id": `${SITE_URL}/#business`,
    name: SITE_NAME,
    url: SITE_URL,
  },
  areaServed: "Київ та передмістя",
  serviceType: "Кухні на замовлення",
};

export default async function KitchensPage() {
  const portfolioProjects = await getPublishedPortfolioProjects();
  const kitchenProjects = portfolioProjects
    .filter((project) => project.category === "Кухні")
    .reverse();

  const projects = kitchenProjects.map(({ slug, title, coverImage, images }) => ({
    slug,
    title,
    image: coverImage,
    alt: images[0]?.alt || title,
  }));
  const featured = projects.find((p) => p.slug === "suchasna-kutova-kukhnya");
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <Kitchen
        projects={
          featured
            ? [featured, ...projects.filter((p) => p !== featured)]
            : projects
        }
      />
    </>
  );
}
