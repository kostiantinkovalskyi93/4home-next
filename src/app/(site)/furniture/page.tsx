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

const title = "Тумби, ТВ-зони та меблі для ванної на замовлення у Києві";
const description =
  "Виготовляємо тумби під умивальник, підвісні консолі, ТВ-зони та меблі для ванної за вашими розмірами. Замір, доставка й монтаж у Києві та передмісті.";
const furnitureTypes = [
  {
    id: "bathroom",
    number: "01",
    index: "BATHROOM",
    label: "Тумби та пенали",
    title: "Меблі для ванної кімнати",
    description:
      "Для цієї ванної ми поєднали білу тумбу під умивальник, високий пенал і відкриті полиці з деревним декором. Рушники можна тримати під рукою, а засоби для прибирання — за дверцятами.",
    detail:
      "Якщо ви вже придбали умивальник, надішліть його креслення. За ним визначимо місце вирізу в стільниці та перевіримо, чи не заважатиме сифон відкривати шухляди.",
    slug: "mebli-sanvuzla",
  },
  {
    id: "media",
    number: "02",
    index: "MEDIA",
    label: "Тумби та стелажі",
    title: "ТВ-зони та меблі для вітальні",
    description:
      "У цій вітальні низька тумба переходить у вертикальний стелаж. На полицях залишили місце для книжок, а в шухлядах можна сховати пульти й зарядні пристрої.",
    detail:
      "Плануючи ТВ-зону, звіряємо розміри екрана з шириною стіни. Для приставки й роутера передбачаємо місце з доступом до розеток та вентиляцією.",
    slug: "tv-zona-z-intehrovanym-stelazhem",
  },
  {
    id: "consoles",
    number: "03",
    index: "CONSOLE",
    label: "Для передпокою та спальні",
    title: "Тумби та підвісні консолі",
    description:
      "У вузькому передпокої глибину консолі зручно визначати за шириною проходу. Враховуємо й те, скільки місця займе висунута шухляда.",
    detail:
      "Для ключів, гаманця й дрібниць достатньо неглибокої секції. Якщо плануєте поставити зверху лампу, варто заздалегідь визначити місце для розетки.",
    slug: "minimalistychna-pidvisna-konsol",
  },
  {
    id: "custom",
    number: "04",
    index: "CUSTOM",
    label: "Дві функції в одній кімнаті",
    title: "Нестандартні меблі",
    description:
      "У невеликій кімнаті можна об’єднати місце для сну та зберігання речей. Відкидне ліжко вдень звільняє підлогу, а ввечері перетворюється на повноцінне спальне місце.",
    detail:
      "Під час заміру перевіряємо, чи залишиться прохід поряд із розкладеним ліжком і чи можна буде відчинити двері кімнати.",
    slug: "shafa-intehrovanym-lizhkom-transformerom",
  },
];
const preferredOrder = [
  "tumba-vannoyi-vidkrytymy-polytsyamy",
  "minimalistychna-pidvisna-konsol",
  "tv-zona-z-intehrovanym-stelazhem",
  "mebli-sanvuzla",
  "shafa-intehrovanym-lizhkom-transformerom",
];
const getFurniture = cache(async () => {
  const available = (await getPublishedPortfolioProjects()).filter(
    (p) => p.category === "Інші меблі" && p.coverImage?.trim() && p.slug,
  );
  const bySlug = new Map(available.map((p) => [p.slug, p]));
  const gallery = [
    ...preferredOrder.flatMap((slug) => bySlug.get(slug) ?? []),
    ...available.filter((p) => !preferredOrder.includes(p.slug)),
  ];
  return { gallery, heroProject: gallery[0], bySlug };
});
export async function generateMetadata(): Promise<Metadata> {
  const { heroProject } = await getFurniture();
  const image = heroProject?.coverImage || "/opengraph-image";
  return {
    title,
    description,
    alternates: { canonical: "/furniture" },
    openGraph: {
      type: "website",
      url: "/furniture",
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
  "@graph": [
    {
      "@type": "Service",
      "@id": SITE_URL + "/furniture#service",
      name: title,
      description,
      url: SITE_URL + "/furniture",
      provider: {
        "@type": "LocalBusiness",
        "@id": SITE_URL + "/#business",
        name: SITE_NAME,
        url: SITE_URL,
      },
      areaServed: "Київ та передмістя",
      serviceType: furnitureTypes.map((t) => t.title),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "4HOME", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: "Інші меблі",
          item: SITE_URL + "/furniture",
        },
      ],
    },
  ],
};
const advantages = [
  {
    number: "01",
    title: "Розміри та пропорції",
    description:
      "Вимірюємо нішу в кількох точках. Враховуємо плінтус, виступи стін і відстань до найближчих дверей.",
  },
  {
    number: "02",
    title: "Конструкція та наповнення",
    description:
      "Звіряємо висоту полиць із речами, які ви плануєте зберігати. Для дрібниць підбираємо шухляди.",
  },
  {
    number: "03",
    title: "Матеріали та фурнітура",
    description:
      "Підбираємо декор корпусу й фасадів до інтер’єру. Напрямні обираємо з урахуванням розміру та навантаження шухляд.",
  },
  {
    number: "04",
    title: "Кріплення та монтаж",
    description:
      "Перед виготовленням підвісних меблів уточнюємо матеріал стіни, щоб підібрати спосіб кріплення.",
  },
];
const planningItems = [
  {
    number: "01",
    title: "Комунікації",
    description:
      "За тумбою залишаємо доступ до вентилів, а в шухляді передбачаємо місце для сифона.",
  },
  {
    number: "02",
    title: "Розетки та кабелі",
    description:
      "Визначаємо, де підключатиметься техніка і звідки можна буде дістатися до кабелів.",
  },
  {
    number: "03",
    title: "Кріплення",
    description:
      "Для підвісної консолі враховуємо вагу самої конструкції та речей усередині.",
  },
  {
    number: "04",
    title: "Відкривання",
    description:
      "Перевіряємо, чи не зачепить фасад рушникосушарку, а шухляда — сусідні двері.",
  },
];
const furnitureQuestions = [
  {
    question: "Від чого залежить вартість меблів на замовлення?",
    answer:
      "На ціну впливають розміри, матеріали, фурнітура та складність монтажу. Наприклад, для тумби з двома шухлядами потрібні два комплекти напрямних. Якщо поруч проходять труби, у розрахунку врахуємо й вирізи під комунікації.",
  },
  {
    question: "Чи можна зробити тумбу під уже придбаний умивальник?",
    answer:
      "Так. Надішліть назву моделі або схему виробника та фото місця встановлення. Важливо знати, як кріпиться умивальник і де розташовані злив та підведення води.",
  },
  {
    question: "Які матеріали підійдуть для меблів у ванній?",
    answer:
      "Для фасадів можна розглянути фарбований МДФ, для корпусу — ламіновану плиту із захищеними торцями. Окремо обговоримо, куди потрапляють бризки та як захистити стики й вирізи біля умивальника.",
  },
  {
    question: "Як приховати кабелі у ТВ-зоні?",
    answer:
      "У задній стінці тумби можна передбачити отвори для кабелів. Якщо ремонт ще триває, узгодимо розташування розеток і виходів для дротів до оздоблення стіни.",
  },
  {
    question: "Що надіслати для попереднього розрахунку?",
    answer:
      "Додайте фото місця встановлення, приблизну ширину, висоту й глибину меблів. Напишіть, що хочете зберігати всередині. За наявності прикріпіть ескіз або приклад із нашого портфоліо.",
  },
  {
    question: "Чи виїжджаєте на замір за межі Києва?",
    answer:
      "Так, працюємо в Києві та передмісті. Вкажіть населений пункт у заявці, щоб ми уточнили умови виїзду, доставки й монтажу.",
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
    description: "Доставляємо та встановлюємо готові меблі.",
  },
];

export default async function FurniturePage() {
  const { heroProject, gallery, bySlug } = await getFurniture();
  const types = furnitureTypes.map((item) => ({
    ...item,
    project: bySlug.get(item.slug),
  }));
  const projects = gallery.map((project, index) => ({
    number: String(index + 1).padStart(2, "0"),
    image:
      project === heroProject
        ? project.images[1]?.src || project.coverImage
        : project.coverImage,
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
                <nav aria-label="Навігаційний шлях" className={styles.eyebrow}>
                  <Link href="/">4HOME</Link> /{" "}
                  <span aria-current="page">ІНШІ МЕБЛІ</span>
                </nav>{" "}
              </div>

              <div
                className={`${styles.heroIndex} ${styles.heroEntrance} ${styles.heroEntranceTwo}`}
              >
                <span>03</span>
                <span>/</span>
                <span>FURNITURE</span>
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
                    Тумби, ТВ-зони та меблі для ванної{" "}
                    <span>на замовлення у Києві</span>{" "}
                  </h1>
                </div>

                <div
                  className={`${styles.heroLower} ${styles.heroEntrance} ${styles.heroEntranceFour}`}
                >
                  <p className={styles.heroText}>
                    Проєктуємо меблі для ванної, вітальні та передпокою за
                    вашими розмірами. Виготовляємо й встановлюємо у Києві та
                    передмісті.{" "}
                  </p>

                  <div className={styles.heroActions}>
                    <Link
                      data-estimate="page" href="/contacts?from=furniture#lead-form"
                      className={styles.primaryButton}
                    >
                      <span>Розрахувати вартість</span>
                      <span aria-hidden="true"><SiteArrow /></span>
                    </Link>

                    <Link
                      href={heroProject ? "#furniture-projects" : "/portfolio"}
                      className={styles.textButton}
                    >
                      {heroProject
                        ? "Переглянути роботи"
                        : "Переглянути роботи"}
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
                      <span>CUSTOM FURNITURE</span>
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
              <p className={styles.sectionEyebrow}>МЕБЛІ 4HOME</p>
            </Reveal>

            <div className={styles.introGrid}>
              <Reveal delay={60}>
                <h2 className={styles.sectionTitle}>
                  Своє місце <br />
                  <span>для кожної речі.</span>{" "}
                </h2>
              </Reveal>

              <Reveal delay={130}>
                <div className={styles.introContent}>
                  <p>
                    У ванній потрібно залишити доступ до труб, у вітальні —
                    знайти місце для техніки й кабелів, а в передпокої —
                    зберегти вільний прохід.{" "}
                  </p>

                  <p>
                    Починаємо з того, що ви триматимете під рукою, які речі
                    захочете сховати й скільки місця для цього є в кімнаті.{" "}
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
                <p className={styles.sectionEyebrow}>ВИДИ МЕБЛІВ</p>

                <h2 className={styles.sectionTitle}>
                  Меблі для <br />
                  <span>різних кімнат.</span>{" "}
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
                          src={
                            item.project.images[1]?.src ||
                            item.project.coverImage
                          }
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
                  Разом обираємо{" "}
                  <Link href="/materials" className={styles.materialLink}>
                    матеріали та фурнітуру
                  </Link>
                  , узгоджуємо розміри й спосіб монтажу.{" "}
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
                  <p className={styles.darkEyebrow}>ПРОЄКТУВАННЯ</p>

                  <h2 className={styles.darkTitle}>
                    Важливо те, <br />
                    <span>що залишається за фасадами.</span>
                  </h2>
                </div>
              </Reveal>

              <Reveal delay={100}>
                <p className={styles.planningLead}>
                  Навіть коли фасади зачинені, до труб, розеток і з’єднань має
                  бути легко дістатися. Уточнюємо їхнє розташування ще під час
                  заміру.{" "}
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
                <span>PLUMBING</span>
                <span>CABLES</span>
                <span>FIXINGS</span>
                <span>ACCESS</span>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ========================================
            PORTFOLIO
        ======================================== */}

        {heroProject && (
          <section id="furniture-projects" className={styles.portfolio}>
            <div className={`container ${styles.pageContainer}`}>
              <div className={styles.portfolioHeader}>
                <Reveal>
                  <div>
                    <p className={styles.sectionEyebrow}>ВИКОНАНІ РОБОТИ</p>

                    <h2 className={styles.sectionTitle}>
                      Меблі <br />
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
                Вартість меблів <span>та виготовлення</span>
              </h2>
              <Link className={styles.textLink} href="/contacts?from=furniture#lead-form">
                Надіслати розміри <span aria-hidden="true"><SiteArrow /></span>
              </Link>
            </div>
            <FaqAccordion items={furnitureQuestions} />
          </div>
        </section>

        {/* ========================================
            CTA
        ======================================== */}

        <section className={styles.cta}>
          <div className={`container ${styles.pageContainer}`}>
            <Reveal>
              <p className={styles.darkEyebrow}>ПОЧНЕМО З РОЗРАХУНКУ</p>
            </Reveal>

            <div className={styles.ctaGrid}>
              <Reveal delay={70}>
                <h2 className={styles.ctaTitle}>
                  Маєте ідею <br />
                  для своїх меблів?
                  <br />
                  <span>Обговорімо деталі.</span>
                </h2>
              </Reveal>

              <Reveal delay={140}>
                <div className={styles.ctaContent}>
                  <p>
                    Надішліть фото місця встановлення, приблизні розміри або
                    приклад меблів, які вам подобаються.{" "}
                  </p>

                  <div className={styles.ctaActions}>
                    <Link
                      data-estimate="page" href="/contacts?from=furniture#lead-form"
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
