import { SiteArrow } from "@/components/ui/SiteArrow";
import type { Metadata } from "next";
import Link from "next/link";
import { ContextLink } from "@/components/common/ContextLink";

import { Reveal } from "@/components/ui/Reveal";
import { PhonePair } from "@/components/common/PhonePair";
import { CONTACTS } from "@/data/contacts";
import { getPublishedPortfolioProjects } from "@/lib/portfolio-db";
import {
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";

import { PortfolioGallery } from "./PortfolioGallery";
import styles from "./page.module.css";

const PORTFOLIO_TITLE =
  "Наші роботи — меблі на замовлення у Києві";
const PORTFOLIO_DESCRIPTION =
  "Реальні проєкти 4HOME: кухні, шафи та інші корпусні меблі на замовлення у Києві та передмісті.";

export const metadata: Metadata = {
  title: PORTFOLIO_TITLE,
  description: PORTFOLIO_DESCRIPTION,
  alternates: {
    canonical: "/portfolio",
  },
  openGraph: {
    type: "website",
    url: "/portfolio",
    siteName: SITE_NAME,
    locale: "uk_UA",
    title: PORTFOLIO_TITLE,
    description: PORTFOLIO_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: PORTFOLIO_TITLE,
    description: PORTFOLIO_DESCRIPTION,
  },
};

export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const portfolioProjects =
    await getPublishedPortfolioProjects();

  const portfolioJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE_URL}/portfolio#collection`,
    name: PORTFOLIO_TITLE,
    description: PORTFOLIO_DESCRIPTION,
    url: `${SITE_URL}/portfolio`,
    inLanguage: "uk-UA",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: portfolioProjects.length,
      itemListElement: portfolioProjects.map(
        (project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: `${SITE_URL}/portfolio/${project.slug}`,
          name: project.title,
          image: project.coverImage,
        }),
      ),
    },
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            portfolioJsonLd,
          ).replace(/</g, "\\u003c"),
        }}
      />
      <section className={styles.hero}>
        <div className={`container ${styles.pageContainer}`}>
          <div className={styles.heroTop}>
            <p className={styles.eyebrow}>4HOME / НАШІ РОБОТИ</p>
            <div className={styles.heroIndex}>04 / PORTFOLIO</div>
          </div>
          <div className={styles.heroMain}>
            <h1 className={styles.heroTitle}>
              Наші роботи <span>у Києві та передмісті.</span>
            </h1>
            <div className={styles.heroSide}>
              <p className={styles.heroText}>
                Кухні, шафи й інші меблі за індивідуальними розмірами. Оберіть категорію й відкрийте проєкт, щоб роздивитися меблі зблизька.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PortfolioGallery projects={portfolioProjects} />

      <nav className={styles.services} aria-label="Меблі на замовлення">
        <div className={`container ${styles.pageContainer}`}>
          <p className={styles.sectionEyebrow}>МЕБЛІ НА ЗАМОВЛЕННЯ</p>
          <div className={styles.serviceLinks}>
            <Link href="/kitchens">Кухні <SiteArrow inline /></Link>
            <Link href="/wardrobes">Шафи <SiteArrow inline /></Link>
            <Link href="/furniture">Інші меблі <SiteArrow inline /></Link>
          </div>
        </div>
      </nav>

      <section className={styles.finalCta}>
        <div className={`container ${styles.pageContainer}`}>
          <Reveal>
            <p className={styles.sectionEyebrow}>НАСТУПНИЙ ПРОЄКТ</p>
          </Reveal>

          <div className={styles.finalCtaGrid}>
            <Reveal delay={70}>
              <h2 className={styles.finalCtaTitle}>
                Сподобався
                <br />
                проєкт?
                <br />
                <span>Обговорімо ваш.</span>
              </h2>
            </Reveal>

            <Reveal delay={160}>
              <div className={styles.finalCtaContent}>
                <p>
                  Надішліть посилання на роботу, приблизні розміри або фото
                  меблів, які вам подобаються. Цього достатньо, щоб почати
                  обговорення.
                </p>

                <div className={styles.finalActions}>
                  <ContextLink
                    data-estimate="page" href="/contacts#lead-form"
                    className={styles.primaryButton}
                  >
                    <span>Розрахувати вартість</span>
                    <span aria-hidden="true"><SiteArrow /></span>
                  </ContextLink>
                  <PhonePair
                    primary={CONTACTS.primaryPhone}
                    secondary={CONTACTS.secondaryPhone}
                    linkClassName={styles.phoneLink}
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </main>
  );
}