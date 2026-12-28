"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import { type Period } from "../../api/analytics/marketing/report";
import {
  readProjects,
  type Project,
  type Projects,
} from "../../api/analytics/marketing/projects";
import s from "./PortfolioFunnel.module.css";
import c from "./ProjectPerformance.module.css";
const categories: Record<string, string> = {
  kitchen: "Кухні",
  wardrobe: "Шафи",
  furniture: "Інші меблі",
};
const sorts = {
  leads: "За заявками",
  rate: "За конверсією",
  sessions: "За сесіями",
  views: "За переглядами",
  contacts: "За контактами",
};
const titles = [
  "Перегляди",
  "Сесії",
  "Розрахунок",
  "Контакти",
  "Заявки",
  "Конверсія",
];
const threshold = 30;
const rate = (p: Project) => p.converted / p.sessions;
function Cover({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <Image
      unoptimized
      width={72}
      height={54}
      className={c.cover}
      src={src}
      alt=""
      onError={() => setFailed(true)}
    />
  ) : (
    <span className={c.cover} aria-hidden>
      4H
    </span>
  );
}
const labels = [
  "Переглянули роботу",
  "Натиснули «Розрахувати»",
  "Почали заповнення",
  "Спробували надіслати",
  "Залишили заявку",
];
const fmt = (n: number) => n.toLocaleString("uk-UA");
const pct = (n: number, d: number) =>
  d
    ? ((100 * n) / d).toLocaleString("uk-UA", { maximumFractionDigits: 1 }) +
      "%"
    : "—";
const date = (v: string) =>
  new Date(v).toLocaleDateString("uk-UA", { timeZone: "Europe/Kyiv" });
export function ProjectPerformance({
  initialPeriod,
  refresh,
}: {
  initialPeriod: Period;
  refresh: number;
}) {
  const [period, setPeriod] = useState(initialPeriod);
  const [test, setTest] = useState(false);
  const [cat, setCat] = useState("");
  const [sort, setSort] = useState<keyof typeof sorts>("leads");
  return (
    <section
      className={s.frame + " " + c.panel}
      aria-label="Ефективність проєктів"
    >
      <div className={s.head}>
        <div>
          <span className={s.tag}>Портфоліо</span>
          <h2>Ефективність проєктів</h2>
        </div>
      </div>
      <p>
        Відкрийте роботу, щоб переглянути її воронку та натискання на контакти.
      </p>
      <div className={s.controls + " " + c.filters}>
        <label>
          Дані{" "}
          <select
            aria-label="Дані проєктів"
            value={test ? "test" : "real"}
            onChange={(e) => setTest(e.target.value === "test")}
          >
            <option value="real">Реальні дані</option>
            <option value="test">Тестові дані</option>
          </select>
        </label>
        <label>
          Період
          <select
            aria-label="Період проєктів"
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            <option value="today">Сьогодні</option>
            <option value="7d">7 днів</option>
            <option value="30d">30 днів</option>
            <option value="90d">90 днів</option>
          </select>
        </label>
        <label>
          Категорія
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Усі категорії</option>
            {Object.entries(categories).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Сортування
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as keyof typeof sorts)}
          >
            {Object.entries(sorts).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      {test && <p className={s.test}>Тестовий режим діє лише в цьому блоці.</p>}
      <Report
        key={period + String(test)}
        {...{ period, test, refresh, cat, sort }}
      />
    </section>
  );
}
function Report({
  period,
  test,
  refresh,
  cat,
  sort,
}: {
  period: Period;
  test: boolean;
  refresh: number;
  cat: string;
  sort: keyof typeof sorts;
}) {
  const [report, setReport] = useState<Projects | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [pending, setPending] = useState(true);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    let timer: number;
    async function load() {
      setPending(true);
      try {
        const response = await fetch(
          "/admin/api/analytics/marketing?report=projects&period=" +
            period +
            "&mode=" +
            (test ? "test" : "real"),
          {
            cache: "no-store",
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(20000),
            ]),
          },
        );
        if (!active) return;
        if (
          response.redirected ||
          response.status === 401 ||
          response.status === 403
        ) {
          setReport(null);
          setError(
            response.redirected || response.status === 401
              ? "Увійдіть до CMS повторно."
              : "Доступ до аналітики обмежено.",
          );
          return;
        }
        if (!response.ok) throw Error();
        const body = await response.json();
        const data = body?.ok && readProjects(body.data, period, test, true);
        if (!data) throw Error();
        if (active) {
          setReport(data);
          setError("");
        }
      } catch {
        if (active) setError("Не вдалося оновити звіт проєктів.");
      } finally {
        if (active) {
          setPending(false);
          timer = window.setTimeout(load, 60000);
        }
      }
    }
    timer = window.setTimeout(load, 0);
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [period, test, refresh, retry]);
  return (
    <>
      <div className={s.status}>
        <span role="status">
          {pending ? "Завантаження…" : error || "Оновлено"}{" "}
          {report && (
            <>
              {" "}
              · {date(report.since)} — {date(report.until)} ·{" "}
              {new Date(report.until).toLocaleTimeString("uk-UA", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "Europe/Kyiv",
              })}{" "}
              за Києвом
            </>
          )}
        </span>
        <button
          type="button"
          disabled={pending}
          onClick={() => setRetry((n) => n + 1)}
        >
          {error ? "Повторити" : "Оновити звіт проєктів"}
        </button>
      </div>
      {error && report && <p>Показано останні доступні дані.</p>}
      {report && <Results data={report} cat={cat} sort={sort} />}
    </>
  );
}
function Results({
  data,
  cat,
  sort,
}: {
  data: Projects;
  cat: string;
  sort: keyof typeof sorts;
}) {
  const rows = data.projects
    .filter((x) => !cat || x.category === cat)
    .sort((a, b) => {
      const delta =
        sort === "rate"
          ? Number(a.sessions < threshold) - Number(b.sessions < threshold) ||
            rate(b) - rate(a)
          : b[sort] - a[sort];
      return (
        delta || b.sessions - a.sessions || a.title.localeCompare(b.title, "uk")
      );
    });
  const total = (k: "views" | "contacts" | "leads") =>
    rows.reduce((n, p) => n + p[k], 0);
  return (
    <>
      <div className={s.cards}>
        {["Проєкти", "Перегляди", "Контакти", "Заявки"].map((label, i) => (
          <div key={label}>
            <span className={s.tag}>{label}</span>
            <strong>
              {fmt(
                [
                  rows.length,
                  total("views"),
                  total("contacts"),
                  total("leads"),
                ][i],
              )}
            </strong>
          </div>
        ))}
      </div>
      {!rows.length ? (
        <p>За вибраний період і категорію немає переглядів проєктів.</p>
      ) : (
        <>
          <div aria-hidden className={c.row + " " + c.heading}>
            <span>Проєкт</span>
            {titles.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          {rows.map((p) => (
            <ProjectRow key={p.projectId} p={p} />
          ))}
        </>
      )}
      <p>
        Контакти — натискання на телефон, Telegram або Instagram на сторінці
        роботи. Розрахунок — сесії з натисканням «Розрахувати».
      </p>
      <details className={c.help}>
        <summary>Як порівнюємо роботи</summary>
        <p>
          Конверсія — частка сесій перегляду з підтвердженою заявкою на цю
          роботу. Одна сесія може враховуватися у кількох роботах. Повторні
          спроби однієї заявки зараховуємо один раз.
        </p>
        <p>
          До {threshold} сесій позначаємо «Мало даних». При сортуванні за
          конверсією ці роботи йдуть після решти. Це орієнтир для порівняння.
        </p>
        <p>
          Воронка враховує послідовні кроки. Заявка без зафіксованого проміжного
          етапу може входити до загального результату роботи, але не до
          останнього етапу воронки.
        </p>
      </details>
    </>
  );
}
function ProjectRow({ p }: { p: Project }) {
  const stages = [p.sessions, p.clicks, p.starts, p.attempts, p.completed];
  return (
    <details className={c.item}>
      <summary className={c.row}>
        <span className={c.name}>
          <Cover key={p.cover} src={p.cover} />
          <span>
            {p.title}
            <small>
              {Object.hasOwn(categories, p.category)
                ? categories[p.category]
                : "Без категорії"}
            </small>
          </span>
        </span>
        {[p.views, p.sessions, p.clicks, p.contacts, p.leads].map((n, i) => (
          <span key={titles[i]}>
            <span className={c.caption}>{titles[i]}</span>
            {fmt(n)}
          </span>
        ))}
        <span className={c.rate}>
          <span className={c.caption}>Конверсія</span>
          {pct(p.converted, p.sessions)}
          {p.sessions < threshold && <small>Мало даних</small>}
        </span>
      </summary>
      <div className={c.body}>
        <b>Воронка проєкту</b>
        <p>
          Сесій із заявкою — {fmt(p.converted)} із {fmt(p.sessions)}. Заявок
          загалом — {fmt(p.leads)}.
        </p>
        <ol className={s.steps}>
          {stages.map((n, i) => (
            <li key={labels[i]}>
              <div>
                <b>{labels[i]}</b>
                <span>
                  {fmt(n)} · {pct(n, p.sessions)}
                </span>
              </div>
              <div className={s.track}>
                <i
                  style={{
                    display: "block",
                    width: (100 * n) / p.sessions + "%",
                  }}
                />
              </div>
            </li>
          ))}
        </ol>
        <b>Натискання на контакти</b>
        <div className={c.channels}>
          {["Телефон Сергія", "Телефон Анатолія", "Telegram", "Instagram"].map(
            (v, i) => (
              <span key={v}>
                {v} ·{" "}
                <b>
                  {fmt(
                    [p.phonePrimary, p.phoneSecondary, p.telegram, p.instagram][
                      i
                    ],
                  )}
                </b>
              </span>
            ),
          )}
        </div>
      </div>
    </details>
  );
}
