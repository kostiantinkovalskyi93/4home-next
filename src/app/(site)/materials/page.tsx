import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Reveal } from "@/components/ui/Reveal";
import { PhonePair } from "@/components/common/PhonePair";
import { CONTACTS } from "@/data/contacts";

import styles from "./page.module.css";

const title = "Матеріали та фурнітура для меблів на замовлення";
const description =
  "Як вибрати фасади, корпус, стільницю й фурнітуру для кухні або шафи. Пояснюємо, від чого залежать догляд, довговічність і ціна меблів у Києві та передмісті.";
const social = {
  title: title + " | 4HOME",
  description,
  images: ["/images/materials/material-facades.webp"],
};
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/materials" },
  openGraph: {
    ...social,
    type: "website",
    locale: "uk_UA",
    siteName: "4HOME",
    url: "/materials",
  },
  twitter: { ...social, card: "summary_large_image" },
};

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d={diagonal ? "M5 19L19 5M5 5H19V19" : "M3 12H21 M14 5L21 12L14 19"}
      />
    </svg>
  );
}

const materialGroups = [
  {
    number: "01",
    label: "FACADES",
    title: "Фасади",
    description:
      "Порівняйте матову й глянцеву поверхні біля вікна. На глянці краще видно відблиски. Для кухні перевірте на зразку, наскільки легко витерти сліди пальців.",
    cost: "На ціну фасадів впливають покриття й обробка. Порівняйте вартість гладких дверцят і фасадів із фрезеруванням.",

    image: "/images/materials/material-facades.webp",
    alt: "Фасади меблів на замовлення 4HOME",
    className: "facades",
  },
  {
    number: "02",
    label: "BODY",
    title: "Корпус",
    description:
      "Для полиці з книжками важливі товщина плити й відстань між опорами. Якщо полиця надто довга, під вагою книжок вона може прогнутися.",
    cost: "Додаткова перегородка збільшує витрати на матеріал і водночас дає полицям опору.",

    image: "/images/materials/material-body.webp",
    alt: "Корпус та внутрішнє наповнення меблів 4HOME",
    className: "body",
  },
  {
    number: "03",
    label: "WORKTOP",
    title: "Стільниці",
    description:
      "Для кухні з мийкою біля кута заздалегідь визначаємо місце стику. У плитах на деревній основі важливо захистити від води торці та краї вирізів.",
    cost: "Порівнюйте ціну готової стільниці з обробкою країв, стиками та вирізами під мийку й варильну поверхню.",

    image: "/images/materials/material-worktop.webp",
    alt: "Стільниця для кухонних меблів 4HOME",
    className: "worktop",
  },
  {
    number: "04",
    label: "HARDWARE",
    title: "Фурнітура",
    description:
      "Шухляда з каструлями важча за шухляду зі столовими приборами. Напрямні добираємо з урахуванням ваги самої шухляди та її вмісту.",
    cost: "На ціну впливають кількість механізмів, допустиме навантаження, повне висування й плавне закривання.",

    image: "/images/materials/material-hardware.webp",
    alt: "Меблева фурнітура та механізми 4HOME",
    className: "hardware",
  },
];

const finishes = [
  [
    "ЛДСП",
    "Ламінована деревостружкова плита. Для корпусу й полиць порівняйте декори та перевірте, як оброблені торці біля джерел вологи.",
    "Товщина плити, декор і довжина крайки.",
  ],
  [
    "Плівковий МДФ",
    "Плівка повторює рельєф фрезерованого фасаду. На зразку подивіться, як вона огинає кути. Біля духовки врахуйте вимоги до монтажу техніки.",
    "Вид плівки й складність фрезерування.",
  ],
  [
    "Фарбований МДФ",
    "Якщо підбираєте фасад у тон стіні, порівняйте зразок фарбування зі стіною при денному та вечірньому світлі. На виступах особливо важливо уникати ударів.",
    "Форма фасаду, ступінь блиску й кількість фарбованих сторін.",
  ],
  [
    "Акрил",
    "Для гладких фасадів з акриловим покриттям оцініть відблиски та сліди від дотиків на зразку. Уточніть, чим можна очищати обрану поверхню.",
    "Серія покриття, основа та обробка торців.",
  ],
  [
    "HPL",
    "Декоративний пластик високого тиску. Для робочої поверхні уточніть, яка під ним основа та як захищені стики й виріз під мийку.",
    "Декор, основа, кількість стиків і вирізів.",
  ],
];
const selectionItems = [
  {
    number: "01",
    title: "Кухня",
    tip: "Виміряйте найвищу каструлю разом із кришкою. Можливо, вистачить однієї глибокої шухляди, а решту зручніше зробити нижчими.",
    description:
      "Залиште місткі шухляди біля плити для важкого посуду. Там, де зберігаєте запаси в коробках, порівняйте вартість полиць і висувних кошиків.",
  },
  {
    number: "02",
    title: "Шафа",
    tip: "Виміряйте довжину найдовшого пальта. Під короткими куртками часто залишається місце для додаткової полиці.",
    description:
      "Для речей на вішаках може вистачити штанги. Перш ніж замовляти підйомний механізм, перевірте, чи дістаєте до верхнього ряду.",
  },
  {
    number: "03",
    title: "Ванна кімната",
    tip: "Покажіть майстру схему підключення умивальника. Так можна перевірити, чи поміститься стандартна шухляда поруч із сифоном.",
    description:
      "Під умивальником залиште доступ до сифона. Проста полиця може обійтися дешевше за шухляду з вирізом. В обох випадках важливо захистити торці від вологи.",
  },
  {
    number: "04",
    title: "Вітальня",
    tip: "Позначте на ескізі речі, які хочете виставити за склом. Це допоможе визначити ширину вітрини та кількість підсвічених полиць.",
    description:
      "Якщо хочете акцентну вітрину, порівняйте два варіанти. Скляні дверцята й підсвічування можна передбачити в одній секції або по всій довжині шафи.",
  },
];

const hardwareBrands = [
  {
    number: "01",
    name: "HETTICH",
    label: "FURNITURE HARDWARE",
    description:
      "Петлі, напрямні, системи висування та інша функціональна фурнітура для меблевих конструкцій.",
    featured: true,
  },
  {
    number: "02",
    name: "HÄFELE",
    label: "FURNITURE HARDWARE",
    description:
      "Меблеві механізми й комплектуючі для облаштування шаф і кухонь.",
    featured: true,
  },
  {
    number: "03",
    name: "GIFF PRIME",
    label: "HARDWARE SYSTEMS",
    description:
      "Фурнітура та механізми для сучасних меблевих конструкцій і систем зберігання.",
    featured: false,
  },
  {
    number: "04",
    name: "GIFF",
    label: "FURNITURE HARDWARE",
    description: "Фурнітура для дверцят, шухляд і полиць.",
    featured: false,
  },
  {
    number: "05",
    name: "INOXA",
    label: "FUNCTIONAL SYSTEMS",
    description:
      "Системи зберігання для кухонних секцій, зокрема висувні кошики.",
    featured: false,
  },
  {
    number: "06",
    name: "VIRNO STYLE",
    label: "FURNITURE DETAILS",
    description:
      "Ручки й аксесуари, які підбираємо до кольору та форми фасадів.",
    featured: false,
  },
];

const combinationItems = [
  {
    number: "01",
    title: "Тон у тон",
    text: "Прикладіть світлий фасад до стіни вдень і ввечері. Під теплою лампою два схожі відтінки білого можуть помітно відрізнятися.",
  },
  {
    number: "02",
    title: "Контраст",
    text: "Світлі верхні секції на тлі білої стіни менш помітні. Темні нижні фасади підкреслять лінію стільниці.",
  },
  {
    number: "03",
    title: "Фактура",
    text: "Якщо на підлозі виразний малюнок дерева, спробуйте однотонні фасади й відкриті полиці в тон підлоги.",
  },
  {
    number: "04",
    title: "Акцент",
    text: "Щоб виділити нішу для кавомашини, повторіть у ній колір стільниці. Решту фасадів можна залишити однотонними.",
  },
];

export default function MaterialsPage() {
  return (
    <main className={styles.page}>
      <noscript>
        <style>{`.${styles.page} .${styles.entry}{opacity:1;transform:none}`}</style>
      </noscript>
      {/* HERO */}
      <section className={styles.hero}>
        <div
          className={`container ${styles.pageContainer} ${styles.heroInner}`}
        >
          <div className={styles.heroTop}>
            <p className={styles.eyebrow}>4HOME / Матеріали</p>

            <div className={styles.heroIndex}>
              <span>06</span>
              <span>/</span>
              <span>MATERIALS</span>
            </div>
          </div>

          <div className={styles.heroGrid}>
            <h1 className={styles.heroTitle}>
              Матеріали
              <br />
              та фурнітура <span>для ваших меблів.</span>
            </h1>
            <div>
              <div className={styles.heroSide}>
                <p className={styles.heroText}>
                  Покажемо, як вибір фасадів, стільниці й механізмів впливає на
                  вигляд меблів, їхню довговічність і вартість.
                </p>

                <div className={styles.heroActions}>
                  <Link
                    data-estimate="page" href="/contacts?from=materials#lead-form"
                    className={styles.primaryButton}
                  >
                    <span>Розрахувати вартість</span>
                    <span aria-hidden="true">
                      <Arrow />
                    </span>
                  </Link>

                  <Link href="/portfolio" className={styles.textLink}>
                    Реальні роботи
                    <span aria-hidden="true">
                      <Arrow diagonal />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.heroFooter}>
            <span>COLOR</span>
            <span className={styles.heroLine} />
            <span>TEXTURE</span>
            <span className={styles.heroLine} />
            <span>FUNCTION</span>
            <span className={styles.heroLine} />
            <span>DETAIL</span>
          </div>
        </div>
      </section>

      {/* INTRO */}
      <section className={styles.intro}>
        <div className={`container ${styles.pageContainer}`}>
          <Reveal className={styles.entry}>
            <p className={styles.sectionEyebrow}>ПІДБІР МАТЕРІАЛІВ</p>
          </Reveal>

          <div className={styles.introGrid}>
            <Reveal className={styles.entry}>
              <h2 className={styles.sectionTitle}>
                З чого почати <br />
                <span>вибір.</span>
              </h2>
            </Reveal>

            <Reveal className={styles.entry} delay={70}>
              <div className={styles.introText}>
                <p>
                  Згадайте, як ви користуєтеся меблями. Де готуєте щодня, що
                  тримаєте біля мийки, які шухляди відкриваєте найчастіше?
                </p>

                <p>
                  Так визначимо, де потрібна стійка до вологи поверхня, де
                  важливе навантаження на механізми, а де можна обрати простіше
                  рішення.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* MATERIAL GROUPS */}
      <section className={styles.materials}>
        <div className={`container ${styles.pageContainer}`}>
          <div className={styles.materialsHeader}>
            <Reveal className={styles.entry}>
              <div>
                <p className={styles.sectionEyebrow}>01—04 / MATERIALS</p>

                <h2 className={styles.sectionTitle}>
                  З чого зроблені <br />
                  <span>меблі.</span>
                </h2>
              </div>
            </Reveal>

            <Reveal className={styles.entry} delay={70}>
              <p className={styles.materialsLead}>
                Дві кухні можуть виглядати однаково й мати різну ціну. Щоб
                порівняти кошториси, перевірте ці чотири складові.
              </p>
            </Reveal>
          </div>

          <div className={styles.materialGrid}>
            {materialGroups.map((item, index) => (
              <Reveal
                key={item.number}
                delay={index * 45}
                className={`${styles.entry} ${styles.materialReveal} ${
                  styles[item.className]
                }`}
              >
                <article className={styles.materialCard}>
                  <div className={styles.materialVisual}>
                    <Image
                      src={item.image}
                      alt={item.alt}
                      fill
                      className={styles.materialPhoto}
                      sizes="(max-width: 760px) 100vw, (max-width: 1328px) 58vw, 750px"
                    />

                    <div className={styles.materialOverlay} />

                    <span className={styles.materialNumber}>{item.number}</span>

                    <span className={styles.materialLabel}>{item.label}</span>
                  </div>

                  <div className={styles.materialContent}>
                    <h3>{item.title}</h3>

                    <p>{item.description}</p>

                    <div className={styles.cost}>
                      <strong>Що впливає на ціну</strong>
                      <p>{item.cost}</p>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* SELECTION */}
      <section className={styles.guide}>
        <div className={styles.pageContainer}>
          <Reveal className={styles.entry}>
            <p className={styles.sectionEyebrow}>Плити й покриття</p>
            <h2 className={styles.sectionTitle}>
              Які матеріали <span>використовуємо.</span>
            </h2>
          </Reveal>
          {finishes.map(([name, info, price]) => (
            <Reveal key={name} className={styles.entry}>
              <article>
                <h3>{name}</h3>
                <p>{info}</p>
                <p>
                  <strong>Від чого залежить ціна</strong>
                  {price}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
      <section className={styles.selection}>
        <div className={`container ${styles.pageContainer}`}>
          <div className={styles.selectionHeader}>
            <Reveal className={styles.entry}>
              <div>
                <p className={styles.darkEyebrow}>БЮДЖЕТ ПРОЄКТУ</p>

                <h2 className={styles.darkTitle}>
                  Де можна <br />
                  <span>заощадити.</span>
                </h2>
              </div>
            </Reveal>

            <Reveal className={styles.entry} delay={70}>
              <p className={styles.selectionLead}>
                Почніть із того, чим користуватиметеся щодня. Потім порівняйте,
                скільки коштуватимуть додаткові механізми та оздоблення.
              </p>
            </Reveal>
          </div>

          <div className={styles.selectionList}>
            {selectionItems.map((item, index) => (
              <Reveal
                className={styles.entry}
                key={item.number}
                delay={index * 45}
              >
                <details>
                  <summary className={styles.selectionItem}>
                    <span className={styles.selectionNumber}>
                      {item.number}
                    </span>

                    <strong>{item.title}</strong>

                    <span className={styles.advice}>{item.description}</span>

                    <span className={styles.selectionMark} aria-hidden="true">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        stroke="currentColor"
                      >
                        <path d="M1 8H15" />
                        <path d="M8 1V15" />
                      </svg>
                    </span>
                  </summary>
                  <p className={styles.tip}>{item.tip}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* HARDWARE BRANDS */}
      <section className={styles.brands}>
        <div className={`container ${styles.pageContainer}`}>
          <div className={styles.brandsHeader}>
            <Reveal className={styles.entry}>
              <div>
                <p className={styles.sectionEyebrow}>ФУРНІТУРА</p>

                <h2 className={styles.sectionTitle}>
                  Бренди,
                  <br />
                  <span>з якими працюємо.</span>
                </h2>
              </div>
            </Reveal>

            <Reveal className={styles.entry} delay={70}>
              <div className={styles.brandsIntro}>
                <p>
                  У межах одного бренду є різні серії. Для порівняння двох
                  комплектів запитайте, як далеко висувається шухляда, яку вагу
                  витримують напрямні та чи є плавне закривання.
                </p>
              </div>
            </Reveal>
          </div>

          <div className={styles.brandGrid}>
            {hardwareBrands.map((brand, index) => (
              <Reveal
                className={styles.entry}
                key={brand.name}
                delay={index * 45}
              >
                <article
                  className={`${styles.brandItem} ${
                    brand.featured ? styles.brandFeatured : ""
                  }`}
                >
                  <div className={styles.brandTop}>
                    <span>{brand.number}</span>
                    <span>{brand.label}</span>
                  </div>

                  <strong>{brand.name}</strong>

                  <p>{brand.description}</p>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal className={styles.entry}>
            <div className={styles.brandsFooter}>
              <span>HARDWARE / FUNCTION / DETAIL</span>

              <p>
                Конкретний бренд, серія та тип фурнітури підбираються під
                конструкцію, навантаження, сценарій використання та бюджет
                конкретного проєкту.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* COMBINATIONS */}
      <section className={styles.combinations}>
        <div className={`container ${styles.pageContainer}`}>
          <div className={styles.combinationsGrid}>
            <Reveal className={styles.entry}>
              <div className={styles.combinationsHeading}>
                <p className={styles.sectionEyebrow}>КОЛІР + ФАКТУРА</p>

                <h2 className={styles.sectionTitle}>
                  Як поєднати <br />
                  <span>відтінки й фактури.</span>
                </h2>
              </div>
            </Reveal>

            <div className={styles.combinationsList}>
              {combinationItems.map((item, index) => (
                <Reveal
                  className={styles.entry}
                  key={item.number}
                  delay={index * 45}
                >
                  <article className={styles.combinationItem}>
                    <div className={styles.combinationTop}>
                      <span>{item.number}</span>
                    </div>

                    <h3>{item.title}</h3>

                    <p>{item.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <nav className={styles.related} aria-label="Меблі та етапи замовлення">
        <Reveal className={styles.entry}>
          <p className={styles.sectionEyebrow}>Меблі на замовлення</p>
          <div>
            {[
              ["/kitchens", "Кухні"],
              ["/wardrobes", "Шафи"],
              ["/furniture", "Інші меблі"],
              ["/process", "Процес"],
            ].map(([path, label]) => (
              <Link key={path} href={path}>
                {label}
                <Arrow />
              </Link>
            ))}
          </div>
        </Reveal>
      </nav>

      {/* CTA */}
      <section className={styles.cta}>
        <div className={`container ${styles.pageContainer}`}>
          <Reveal className={styles.entry}>
            <p className={styles.darkEyebrow}>ПІДБЕРЕМО ПІД ПРОЄКТ</p>
          </Reveal>

          <div className={styles.ctaGrid}>
            <Reveal className={styles.entry}>
              <h2 className={styles.ctaTitle}>
                Підберемо <br />
                <span>матеріали разом.</span>
              </h2>
            </Reveal>

            <Reveal className={styles.entry} delay={70}>
              <div className={styles.ctaContent}>
                <p>
                  Надішліть приблизні розміри й фото кімнати або посилання на
                  роботу з портфоліо. Розкажіть, що для вас найважливіше.
                  Запропонуємо варіанти під ваш бюджет.
                </p>

                <div className={styles.ctaActions}>
                  <Link href="/contacts?from=materials#lead-form" className={styles.ctaButton}>
                    <span>Обговорити проєкт</span>
                    <span aria-hidden="true">
                      <Arrow />
                    </span>
                  </Link>
                  <PhonePair
                    primary={CONTACTS.primaryPhone}
                    secondary={CONTACTS.secondaryPhone}
                    linkClassName={styles.phoneLinkDark}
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
