import { Reveal } from "@/components/ui/Reveal";
import type { Metadata } from "next";
import Link from "next/link";
import { PhonePair } from "@/components/common/PhonePair";
import { CONTACTS } from "@/data/contacts";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Як замовити меблі в Києві та передмісті",
  description:
    "Що підготувати для замовлення меблів у 4HOME, як проходить замір, від чого залежить вартість і що перевіряємо після монтажу.",
  alternates: { canonical: "/process" },
};

const steps = [
  [
    "Перше звернення",
    "Розкажіть, які меблі потрібні та де вони стоятимуть. Якщо маєте фото кімнати чи приклад із портфоліо, покажіть, що саме вам сподобалося.",
  ],
  [
    "Замір",
    "На місці перевіряємо розміри ніші, кути й нерівності стін. Враховуємо розетки, труби та простір для відкривання дверцят.",
  ],
  [
    "Розрахунок вартості",
    "Розраховуємо вартість з урахуванням розмірів, матеріалів, фурнітури та внутрішнього наповнення. Пояснюємо, як окремі рішення впливають на бюджет проєкту.",
  ],
  [
    "Погодження",
    "Разом перевіряємо, чи зручно буде діставати речі, чи є місце для техніки та чи залишиться вільним прохід. Узгоджуємо вигляд і комплектацію.",
  ],
  [
    "Виготовлення",
    "Після вашого погодження виготовляємо меблі за точними розмірами. Розміщення полиць, отвори під техніку й вирізи для комунікацій враховуємо під час підготовки деталей.",
  ],
  [
    "Доставка й монтаж",
    "Привозимо та встановлюємо меблі. Перевіряємо, чи рівно стоять фасади, чи вільно висуваються шухляди та як працюють механізми.",
  ],
];
const checks = [
  [
    "Розміри",
    "Якої висоти й глибини будуть секції? Чи вистачить місця для відкритих дверцят?",
  ],
  [
    "Наповнення",
    "Де зберігатимете великі речі, а що має бути під рукою щодня?",
  ],
  [
    "Матеріали",
    "Які колір і фактура фасадів пасуватимуть до підлоги та стін? З чого зробимо корпус?",
  ],
  [
    "Фурнітура",
    "Які дверцята відкриватимуться за ручку, а які — від натискання? Де потрібне плавне закривання?",
  ],
];

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12H21 M14 5L21 12L14 19" />
    </svg>
  );
}

function Contact({ label, estimate }: { label: string; estimate?: boolean }) {
  return (
    <div className={s.actions}>
      <Link data-estimate={estimate ? "page" : undefined} className={s.button} href="/contacts?from=process#lead-form">
        {label}
        <Arrow />
      </Link>
      <PhonePair
        primary={CONTACTS.primaryPhone}
        secondary={CONTACTS.secondaryPhone}
        linkClassName={s.phone}
      />
    </div>
  );
}

export default function ProcessPage() {
  return (
    <main className={s.page}>
      <noscript>
        <style>{`.${s.page} .${s.entry}, .${s.page} .${s.row} {opacity:1; transform:none;}`}</style>
      </noscript>{" "}
      <section className={s.hero}>
        <div className={s.bar}>
          <span>4HOME / Процес</span>
          <span>05 / Process</span>
        </div>
        <div className={s.split}>
          <h1>
            Меблі на замовлення <span>від заміру до монтажу.</span>
          </h1>
          <div>
            <p>
              Для першої розмови достатньо приблизних розмірів і кількох слів
              про те, що потрібно розмістити. Точні розміри знімемо на місці.
            </p>
            <Contact label="Розрахувати вартість" estimate />
          </div>
        </div>
        <a className={s.jump} href="#steps">
          Як проходить замовлення
          <span>
            <Arrow />
          </span>
        </a>
      </section>
      <section id="steps" className={s.steps}>
        <Reveal className={s.entry} distance={16}>
          {" "}
          <div className={s.bar}>01 — 06 / Етапи роботи</div>
          <h2>
            Як ми працюємо <span>з вами.</span>
          </h2>
        </Reveal>
        <ol>
          {steps.map(([name, text], i) => (
            <li key={name}>
              <Reveal className={s.row} distance={14} delay={(i % 3) * 35}>
                {" "}
                <span aria-hidden="true">0{i + 1}</span>
                <h3>{name}</h3>
                <p>{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>
      <section className={s.soft}>
        <div className={s.pair}>
          <Reveal className={s.entry} distance={16} delay={0}>
            <div className={s.bar}>До виготовлення</div>
            <h2>
              Що погоджуємо <span>разом.</span>
            </h2>
            <Link className={s.link} href="/materials">
              Переглянути матеріали <Arrow />
            </Link>
          </Reveal>
          <Reveal className={s.entry} distance={16} delay={55}>
            {checks.map(([name, text]) => (
              <article key={name}>
                <h3>{name}</h3>
                <p>{text}</p>
              </article>
            ))}
          </Reveal>
        </div>
      </section>
      <section className={s.pair}>
        <Reveal className={s.entry} distance={16} delay={0}>
          <div className={s.bar}>Перше звернення</div>
          <h2>
            Що написати <span>в заявці.</span>
          </h2>
        </Reveal>
        <Reveal className={s.entry} distance={16} delay={55}>
          <p>
            Вкажіть тип меблів, приблизні розміри та що плануєте зберігати. Ось
            як може виглядати повідомлення.
          </p>
          <blockquote>
            «Потрібна шафа в передпокій. Ширина ніші близько 180 см. Хочемо
            сховати пилосос і залишити відкриту полицю для ключів».
          </blockquote>
          <Link href="/portfolio" className={s.link}>
            Знайти приклад у портфоліо <Arrow />
          </Link>
        </Reveal>
      </section>
      <section className={s.dark}>
        <div className={s.split}>
          <Reveal className={s.entry} distance={16} delay={0}>
            <div className={s.bar}>Київ і передмістя</div>
            <h2>
              Обговорімо <span>ваші меблі.</span>
            </h2>
          </Reveal>
          <Reveal className={s.entry} distance={16} delay={55}>
            <p>
              Залиште заявку або зателефонуйте. Якщо ще не визначилися з
              матеріалами чи наповненням, підберемо їх разом.
            </p>
            <Contact label="Залишити заявку" />
          </Reveal>
        </div>
      </section>
    </main>
  );
}
