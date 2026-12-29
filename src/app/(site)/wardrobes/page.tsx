import { SiteArrow } from "@/components/ui/SiteArrow";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import { cache } from "react";
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import Image from "next/image";
import Link from "next/link";

import { Reveal } from "@/components/ui/Reveal";
import { PhonePair } from "@/components/common/PhonePair";
import { CONTACTS } from "@/data/contacts";
import { getPublishedPortfolioProjects } from "@/lib/portfolio-db";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

const title = "Шафи на замовлення у Києві — розпашні та купе";
const description =
  "Виготовляємо розпашні шафи, шафи-купе та вбудовані шафи за індивідуальними розмірами у Києві й передмісті. Реальні роботи та розрахунок вартості.";

const getWardrobes = cache(async () => {
  const all = await getPublishedPortfolioProjects();
  const available = all
    .filter(
      (p) =>
        (p.category === "Розпашні шафи" || p.category === "Шафи-купе") &&
        p.coverImage?.trim() &&
        p.slug,
    )
    .reverse();
  const find = (slug: string) => available.find((p) => p.slug === slug);
  const heroProject =
    find("rozpashna-shafa-frezerovanymy-fasadamy") ?? available[0];
  const sliding = available.filter((p) => p.category === "Шафи-купе");
  const hinged = available.filter((p) => p.category === "Розпашні шафи");
  // Reserve two places for sliding doors when available, then fill in CMS order.
  const selected = new Set([...hinged.slice(0, 4), ...sliding.slice(0, 2)]);
  for (const p of available) {
    if (selected.size >= 6) break;
    selected.add(p);
  }
  // Keep both door types visible in the first three cards.
  const gallery = available.filter((p) => selected.has(p));
  if (sliding.length && hinged.length) {
    const other = gallery.findIndex((p) => p.category !== gallery[0].category);
    if (other > 1) gallery.splice(1, 0, ...gallery.splice(other, 1));
  }
  // Prefer covers that keep the full facade visible in landscape crops.
  const placeWide = (index: number, slug: string) => {
    const project = find(slug);
    if (!project || !gallery[index] || project === heroProject) return;
    const current = gallery.indexOf(project);
    if (current >= 0) {
      gallery[current] = gallery[index];
    } else {
      if (gallery[index].category !== project.category) return;
      selected.delete(gallery[index]);
      selected.add(project);
    }
    gallery[index] = project;
  };
  placeWide(2, "vbudovana-shafa-kupe-dzerkalnymy-fasadamy");
  if (gallery[5]?.slug === "dzerkalna-shafa-kupe-peredpokoyu" &&
      gallery[4]?.category === "Розпашні шафи" &&
      find("vbudovana-rozpashna-shafa")) {
    [gallery[4], gallery[5]] = [gallery[5], gallery[4]];
    placeWide(5, "vbudovana-rozpashna-shafa");
  }
  const typeExample = (pool: typeof available) =>
    pool.find((p) => p !== heroProject && !selected.has(p)) ??
    pool.find((p) => p !== heroProject) ??
    pool[0];
  return {
    heroProject,
    gallery,
    hingedProject: typeExample(hinged),
    slidingProject: typeExample(sliding),
  };
});

export async function generateMetadata(): Promise<Metadata> {
  const { heroProject } = await getWardrobes();
  const image = heroProject?.coverImage || "/opengraph-image";
  return {
    title,
    description,
    alternates: { canonical: "/wardrobes" },
    openGraph: {
      type: "website",
      url: "/wardrobes",
      locale: "uk_UA",
      siteName: SITE_NAME,
      title,
      description,
      images: [{ url: image, alt: heroProject?.title ?? SITE_NAME }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

const serviceJsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${SITE_URL}/wardrobes#service`,
  name: "Шафи на замовлення",
  url: `${SITE_URL}/wardrobes`,
  description:
    "Проєктування, виготовлення, доставка та встановлення розпашних шаф і шаф-купе за індивідуальними розмірами у Києві та передмісті.",
  provider: {
    "@type": "LocalBusiness",
    "@id": `${SITE_URL}/#business`,
    name: SITE_NAME,
    url: SITE_URL,
  },
  areaServed: "Київ та передмістя",
  serviceType: [
    "Шафи на замовлення",
    "Розпашні шафи на замовлення",
    "Шафи-купе на замовлення",
    "Вбудовані шафи на замовлення",
  ],
};

const wardrobeTypes = [
  {
    id: "hinged",
    number: "01",
    index: "HINGED",
    label: "ДВЕРЦЯТА НА ПЕТЛЯХ",
    title: "Розпашні шафи",
    description:
      "Дверцята відкриваються назовні. Можна відкрити кілька секцій одночасно, наприклад, щоб підібрати одяг перед виходом.",
    detail:
      "Для спальні перевіряємо, чи вистачить місця між шафою та ліжком. У передпокої враховуємо, у який бік відчиняються вхідні двері.",
  },
  {
    id: "sliding",
    number: "02",
    index: "SLIDING",
    label: "РОЗСУВНІ ДВЕРІ",
    title: "Шафи-купе",
    description:
      "Двері рухаються вздовж фасаду й залишають прохід вільним. Це зручно у вузькому передпокої або біля ліжка.",
    detail:
      "Частину шафи завжди закриває одна зі стулок. Тому розміщуємо шухляди так, щоб їх можна було висунути повністю.",
  },
];
const advantages = [
  {
    number: "01",
    title: "Вбудована або корпусна шафа",
    description:
      "У ніші можна використати стіни приміщення як частину конструкції. Для окремої корпусної шафи передбачаємо власні боковини, дно та верх.",
  },
  {
    number: "02",
    title: "Індивідуальне наповнення",
    description:
      "Визначаємо, скільки речей висітиме на плічках, а скільки лежатиме на полицях. Від цього залежить ширина секцій.",
  },
  {
    number: "03",
    title: "Матеріали та фурнітура",
    description:
      "Підбираємо матеріал корпусу, колір фасадів, петлі або розсувну систему з урахуванням розмірів дверей.",
  },
  {
    number: "04",
    title: "Доставка та монтаж",
    description:
      "Доставляємо деталі, збираємо шафу на місці та регулюємо двері й шухляди.",
  },
];
const planningItems = [
  {
    number: "01",
    title: "Верхній одяг",
    description:
      "Висоту штанги визначаємо за найдовшим пальтом. Під короткими куртками можна додати полицю для взуття.",
  },
  {
    number: "02",
    title: "Щоденні речі",
    description:
      "Одяг, який носите найчастіше, розміщуємо на зручній висоті. Для дрібних речей передбачаємо шухляди.",
  },
  {
    number: "03",
    title: "Сезонне зберігання",
    description:
      "Для валіз, коробок і запасних ковдр відводимо верхні секції. Їхні розміри звіряємо з габаритами речей.",
  },
  {
    number: "04",
    title: "Побутові речі",
    description:
      "Для пилососа або прасувальної дошки залишаємо високу секцію без зайвих полиць.",
  },
];
const wardrobeQuestions = [
  {
    question: "Від чого залежить вартість шафи на замовлення?",
    answer:
      "На ціну впливають розміри, матеріали корпусу й фасадів, система відкривання та наповнення. Наприклад, для секції з трьома шухлядами потрібні три комплекти напрямних. Тому вона зазвичай коштує дорожче за секцію тієї самої ширини з полицями.",
  },
  {
    question: "Що краще обрати — розпашну шафу чи шафу-купе?",
    answer:
      "Якщо перед шафою достатньо місця і хочете відкривати кілька секцій одночасно, підійдуть розпашні дверцята. У вузькому проході зручними можуть бути розсувні двері. Врахуйте, що частину глибини шафи займуть напрямні.",
  },
  {
    question: "Чи можна вбудувати шафу в нестандартну нішу?",
    answer:
      "Так. Під час заміру перевіряємо ширину, висоту й глибину ніші в кількох точках. Враховуємо нерівності стін, плінтуси, балки та розетки. Вбудована шафа може мати як розпашні, так і розсувні двері.",
  },
  {
    question: "Що надіслати для попереднього розрахунку?",
    answer:
      "Додайте фото місця встановлення або ескіз. Вкажіть приблизну ширину, висоту й глибину шафи. Якщо вже обрали фасади або знаєте, скільки потрібно полиць і шухляд, напишіть про це в коментарі.",
  },
  {
    question: "Чи виїжджаєте на замір за межі Києва?",
    answer:
      "Працюємо у Києві та передмісті. Вкажіть у заявці населений пункт, щоб ми могли уточнити умови виїзду, доставки й монтажу.",
  },
];
const projectLayouts = ["large", "small", "wide"] as const;

const processSteps = [
  {
    number: "01",
    title: "Запит",
    description: "Фото, приблизні розміри та короткий опис побажань.",
  },
  {
    number: "02",
    title: "Замір",
    description: "Уточнюємо геометрію приміщення та технічні особливості.",
  },
  {
    number: "03",
    title: "Розрахунок",
    description: "Підбираємо конструкцію, матеріали та формуємо вартість.",
  },
  {
    number: "04",
    title: "Погодження",
    description: "Фіксуємо зовнішній вигляд, наповнення та деталі проєкту.",
  },
  {
    number: "05",
    title: "Виготовлення",
    description: "Меблі виготовляються за погодженими параметрами.",
  },
  {
    number: "06",
    title: "Монтаж",
    description: "Доставляємо та встановлюємо готову шафу.",
  },
];

export default async function WardrobesPage() {
  const { heroProject, gallery, hingedProject, slidingProject } =
    await getWardrobes();
  const types = wardrobeTypes.map((item) => ({
    ...item,
    project: item.id === "hinged" ? hingedProject : slidingProject,
  }));
  const projects = gallery.map((project, index) => ({
    number: String(index + 1).padStart(2, "0"),
    image: project.coverImage,
    title: project.title,
    className: projectLayouts[index % projectLayouts.length],
    href: `/portfolio/${project.slug}`,
  }));
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(serviceJsonLd),
        }}
      />

      <main>
        {/* ========================================
            HERO
        ======================================== */}

        <section className={styles.hero}>
          <div
            className={`container ${styles.pageContainer} ${styles.heroInner}`}
          >
            <div className={styles.heroTop}>
              <div
                className={`${styles.heroEntrance} ${styles.heroEntranceOne}`}
              >
                <p className={styles.eyebrow}>4HOME / ШАФИ</p>
              </div>

              <div
                className={`${styles.heroIndex} ${styles.heroEntrance} ${styles.heroEntranceTwo}`}
              >
                <span>02</span>
                <span>/</span>
                <span>WARDROBES</span>
              </div>
            </div>

            <div
              className={heroProject ? styles.heroGrid : styles.heroTextOnly}
            >
              <div className={styles.heroContent}>
                <div
                  className={`${styles.heroEntrance} ${styles.heroEntranceThree}`}
                >
                  <h1 className={styles.heroTitle}>
                    Шафи на замовлення <span>у Києві</span>
                  </h1>
                </div>

                <div
                  className={`${styles.heroLower} ${styles.heroEntrance} ${styles.heroEntranceFour}`}
                >
                  <p className={styles.heroText}>
                    Проєктуємо розпашні шафи й шафи-купе за вашими розмірами.
                    Виготовляємо та встановлюємо вбудовані й корпусні шафи у
                    Києві та передмісті.
                  </p>

                  <div className={styles.heroActions}>
                    <Link
                      data-estimate="page" href="/contacts?from=wardrobes#lead-form"
                      className={styles.primaryButton}
                    >
                      <span>Розрахувати вартість</span>
                      <span aria-hidden="true"><SiteArrow /></span>
                    </Link>

                    <Link
                      href={heroProject ? "#wardrobe-projects" : "/portfolio"}
                      className={styles.textButton}
                    >
                      {heroProject ? "Переглянути шафи" : "Переглянути роботи"}
                      <span aria-hidden="true"><SiteArrow /></span>
                    </Link>
                  </div>
                </div>
              </div>

              {heroProject && (
                <div
                  className={`${styles.heroVisual} ${styles.heroEntrance} ${styles.heroEntranceFive}`}
                >
                  <div className={styles.heroImageFrame}>
                    <Image
                      src={heroProject.coverImage}
                      alt={heroProject.title}
                      fill
                      priority
                      sizes="(max-width: 1050px) 100vw, 58vw"
                      className={styles.heroImage}
                    />

                    <div
                      className={styles.heroImageOverlay}
                      aria-hidden="true"
                    />

                    <div className={styles.heroImageMeta}>
                      <span>4HOME</span>
                      <span>FITTED WARDROBE</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div
              className={`${styles.heroFooter} ${styles.heroEntrance} ${styles.heroEntranceSix}`}
            >
              <span>ПРОЄКТУЄМО ПІД ВАШ ПРОСТІР</span>
              <span className={styles.heroLine} />
              <span aria-hidden="true">↓</span>
            </div>
          </div>
        </section>

        {/* ========================================
            INTRO
        ======================================== */}

        <section className={styles.intro}>
          <div className={`container ${styles.pageContainer}`}>
            <Reveal>
              <p className={styles.sectionEyebrow}>ШАФИ 4HOME</p>
            </Reveal>

            <div className={styles.introGrid}>
              <Reveal delay={60}>
                <h2 className={styles.sectionTitle}>
                  Шафа як частина <br />
                  <span>вашого простору.</span>
                </h2>
              </Reveal>

              <Reveal delay={130}>
                <div className={styles.introContent}>
                  <p>
                    У передпокої потрібне місце для верхнього одягу та взуття. У
                    спальні — для повсякденних речей і текстилю. На лоджії — для
                    сезонного зберігання.
                  </p>

                  <p>
                    Під час проєктування враховуємо розміри ніші, виступи стін
                    та розташування дверей. Разом вирішуємо, які речі варто
                    тримати під рукою, а для яких відвести верхні секції.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ========================================
            PRINCIPLES
        ======================================== */}

        <section className={styles.types}>
          <div className={`container ${styles.pageContainer}`}>
            <Reveal>
              <div className={styles.typesHeader}>
                <p className={styles.sectionEyebrow}>СИСТЕМИ ВІДКРИВАННЯ</p>

                <h2 className={styles.sectionTitle}>
                  Розпашні шафи <br />
                  <span>та шафи-купе.</span>
                </h2>
              </div>
            </Reveal>

            <div className={styles.typesList}>
              {types.map((item, index) => (
                <article
                  key={item.id}
                  id={item.id}
                  className={`${styles.typePanel} ${
                    !item.project
                      ? styles.typeTextOnly
                      : index % 2 === 1
                        ? styles.typePanelReverse
                        : ""
                  }`}
                >
                  {item.project && (
                    <Reveal className={styles.typeVisualReveal}>
                      <div className={styles.typeVisual}>
                        <Image
                          src={item.project.coverImage}
                          alt={item.project.title}
                          fill
                          sizes="(max-width: 850px) 100vw, 55vw"
                          className={styles.typeImage}
                        />

                        <div
                          className={styles.typeImageOverlay}
                          aria-hidden="true"
                        />

                        <div className={styles.typeImageIndex}>
                          <span>{item.number}</span>
                          <span>{item.index}</span>
                        </div>
                      </div>
                    </Reveal>
                  )}

                  <Reveal delay={90} className={styles.typeContentReveal}>
                    <div className={styles.typeContent}>
                      <div className={styles.typeNumber}>{item.number}</div>

                      <p className={styles.typeLabel}>{item.label}</p>

                      <h3>{item.title}</h3>

                      <div className={styles.typeDescription}>
                        <p>{item.description}</p>
                        <p>{item.detail}</p>
                        {item.project && (
                          <Link
                            className={styles.textLink}
                            href={`/portfolio/${item.project.slug}`}
                          >
                            Переглянути проєкт <span aria-hidden="true"><SiteArrow /></span>
                          </Link>
                        )}
                      </div>

                      <div className={styles.typeLines} aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                  </Reveal>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className={styles.advantages}>
          <div className={`container ${styles.pageContainer}`}>
            <div className={styles.advantagesHeader}>
              <Reveal>
                <div>
                  <p className={styles.sectionEyebrow}>ОСНОВНІ ПРИНЦИПИ</p>

                  <h2 className={styles.sectionTitle}>
                    Продумуємо <br />
                    <span>до деталей.</span>
                  </h2>
                </div>
              </Reveal>

              <Reveal delay={90}>
                <p className={styles.advantagesLead}>
                  Спочатку визначаємо місце для шафи, потім підбираємо
                  конструкцію, наповнення та фасади.
                </p>
              </Reveal>
            </div>

            <div className={styles.advantagesList}>
              {advantages.map((item, index) => (
                <Reveal key={item.number} delay={Math.min(index, 3) * 55}>
                  <article className={styles.advantageItem}>
                    <span className={styles.advantageNumber}>
                      {item.number}
                    </span>

                    <h3>{item.title}</h3>

                    <p>{item.description}</p>

                    <span className={styles.advantageMark} aria-hidden="true" />
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ========================================
            PLANNING / SIGNATURE
        ======================================== */}

        <section className={styles.planning}>
          <div className={`container ${styles.pageContainer}`}>
            <div className={styles.planningHeader}>
              <Reveal>
                <div>
                  <p className={styles.darkEyebrow}>НАПОВНЕННЯ</p>

                  <h2 className={styles.darkTitle}>
                    Важливо те, <br />
                    <span>що всередині.</span>
                  </h2>
                </div>
              </Reveal>

              <Reveal delay={100}>
                <p className={styles.planningLead}>
                  Починаємо зі списку речей. Навіть дві шафи однакової ширини
                  можуть мати зовсім різні секції всередині.
                </p>
              </Reveal>
            </div>

            <div className={styles.planningTrack}>
              <div className={styles.planningProgress} aria-hidden="true" />

              {planningItems.map((item, index) => (
                <Reveal key={item.number} delay={index * 60}>
                  <article className={styles.planningItem}>
                    <div className={styles.planningTop}>
                      <span className={styles.planningNumber}>
                        {item.number}
                      </span>

                      <span className={styles.planningDot} aria-hidden="true" />
                    </div>

                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>

            <Reveal delay={180}>
              <div className={styles.planningFooter}>
                <span>OUTERWEAR</span>
                <span>DAILY</span>
                <span>SEASONAL</span>
                <span>HOUSEHOLD</span>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ========================================
            PORTFOLIO
        ======================================== */}

        {heroProject && (
          <section id="wardrobe-projects" className={styles.portfolio}>
            <div className={`container ${styles.pageContainer}`}>
              <div className={styles.portfolioHeader}>
                <Reveal>
                  <div>
                    <p className={styles.sectionEyebrow}>ВИКОНАНІ РОБОТИ</p>

                    <h2 className={styles.sectionTitle}>
                      Шафи <br />
                      <span>у реальних інтер’єрах.</span>
                    </h2>
                  </div>
                </Reveal>

                <Reveal delay={100}>
                  <Link href="/portfolio" className={styles.textLink}>
                    Усе портфоліо
                    <span aria-hidden="true"><SiteArrow /></span>
                  </Link>
                </Reveal>
              </div>

              <div className={styles.projectsGrid}>
                {projects.map((project, index) => (
                  <Reveal
                    key={project.href}
                    delay={Math.min(index, 2) * 60}
                    className={
                      project.className === "wide"
                        ? styles.projectWideReveal
                        : undefined
                    }
                  >
                    <Link
                      href={project.href}
                      className={`${styles.projectCard} ${
                        project.className === "large"
                          ? styles.projectLarge
                          : project.className === "wide"
                            ? styles.projectWide
                            : styles.projectSmall
                      }`}
                    >
                      <div className={styles.projectImageWrapper}>
                        <Image
                          src={project.image}
                          alt=""
                          fill
                          sizes={
                            project.className === "wide"
                              ? "100vw"
                              : "(max-width: 700px) 100vw, 55vw"
                          }
                          className={styles.projectImage}
                        />

                        <div
                          className={styles.projectOverlay}
                          aria-hidden="true"
                        />

                        <div className={styles.projectMeta}>
                          <span>{project.number}</span>

                          <span>{project.title}</span>
                        </div>

                        <span
                          className={styles.projectArrow}
                          aria-hidden="true"
                        >
                          <SiteArrow />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}
        {/* ========================================
            PROCESS
        ======================================== */}

        <section className={styles.process}>
          <div className={`container ${styles.pageContainer}`}>
            <div className={styles.processHeader}>
              <Reveal>
                <div>
                  <p className={styles.sectionEyebrow}>ЯК ЦЕ ВІДБУВАЄТЬСЯ</p>

                  <h2 className={styles.sectionTitle}>
                    Від запиту <br />
                    <span>до монтажу.</span>
                  </h2>
                </div>
              </Reveal>

              <Reveal delay={90}>
                <Link href="/process" className={styles.textLink}>
                  Детальніше про процес
                  <span aria-hidden="true"><SiteArrow /></span>
                </Link>
              </Reveal>
            </div>

            <div className={styles.processTimeline}>
              {processSteps.map((step, index) => (
                <Reveal key={step.number} delay={Math.min(index, 5) * 45}>
                  <article className={styles.processItem}>
                    <div className={styles.processMeta}>
                      <span>{step.number}</span>

                      <span className={styles.processLine} aria-hidden="true" />
                    </div>

                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.questions}>
          <div
            className={`container ${styles.pageContainer} ${styles.questionGrid}`}
          >
            <div>
              <p className={styles.sectionEyebrow}>ПОШИРЕНІ ПИТАННЯ</p>
              <h2 className={styles.sectionTitle}>
                Вартість шафи <span>та замір</span>
              </h2>
              <Link className={styles.textLink} href="/contacts?from=wardrobes#lead-form">
                Надіслати розміри <span aria-hidden="true"><SiteArrow /></span>
              </Link>
            </div>
            <FaqAccordion items={wardrobeQuestions} />
          </div>
        </section>

        {/* ========================================
            CTA
        ======================================== */}

        <section className={styles.cta}>
          <div className={`container ${styles.pageContainer}`}>
            <Reveal>
              <p className={styles.darkEyebrow}>ПОЧНЕМО З ПРОРАХУНКУ</p>
            </Reveal>

            <div className={styles.ctaGrid}>
              <Reveal delay={70}>
                <h2 className={styles.ctaTitle}>
                  Плануєте <br />
                  нову шафу?
                  <br />
                  <span>Обговорімо деталі.</span>
                </h2>
              </Reveal>

              <Reveal delay={140}>
                <div className={styles.ctaContent}>
                  <p>
                    Надішліть фото ніші або стіни, приблизні розміри й короткий
                    опис речей, які плануєте зберігати.
                  </p>

                  <div className={styles.ctaActions}>
                    <Link
                      data-estimate="page" href="/contacts?from=wardrobes#lead-form"
                      className={styles.ctaButton}
                    >
                      <span>Розрахувати вартість</span>
                      <span aria-hidden="true"><SiteArrow /></span>
                    </Link>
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
    </>
  );
}
