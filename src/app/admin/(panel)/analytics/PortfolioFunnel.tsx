"use client";

import { useEffect, useState } from "react";
import {
  readReport,
  type Period,
  type Funnel,
} from "../../api/analytics/marketing/report";
import s from "./PortfolioFunnel.module.css";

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
export function PortfolioFunnel({
  initialPeriod,
  refresh,
}: {
  initialPeriod: Period;
  refresh: number;
}) {
  const [period, setPeriod] = useState(initialPeriod);
  const [test, setTest] = useState(false);
  return (
    <section className={s.frame} aria-label="Воронка портфоліо">
      <div className={s.head}>
        <div>
          <span className={s.tag}>Шлях клієнта</span>
          <h2>Воронка портфоліо</h2>
        </div>
        <div className={s.controls}>
          <select
            aria-label="Дані воронки"
            value={test ? "test" : "real"}
            onChange={(e) => setTest(e.target.value === "test")}
          >
            <option value="real">Реальні дані</option>
            <option value="test">Тестові дані</option>
          </select>
          <select
            aria-label="Період воронки"
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            <option value="today">Сьогодні</option>
            <option value="7d">7 днів</option>
            <option value="30d">30 днів</option>
            <option value="90d">90 днів</option>
          </select>
        </div>
      </div>
      {test && (
        <p className={s.test}>
          Тестові дані лише у воронці. Інші блоки залишаються без змін.
        </p>
      )}
      <Report
        key={period + String(test)}
        period={period}
        test={test}
        refresh={refresh}
      />
    </section>
  );
}
function Report({
  period,
  test,
  refresh,
}: {
  period: Period;
  test: boolean;
  refresh: number;
}) {
  const [report, setReport] = useState<Funnel | null>(null);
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
          "/admin/api/analytics/marketing?report=funnel&period=" +
            period +
            "&mode=" +
            (test ? "test" : "real"),
          {
            cache: "no-store",
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(16000),
            ]),
          },
        );
        if (!active) return;
        if (response.status === 401 || response.status === 403) {
          setReport(null);
          setError(
            response.status === 401
              ? "Увійдіть до CMS повторно."
              : "Доступ до аналітики обмежено.",
          );
          return;
        }
        if (!response.ok) throw Error();
        const body = await response.json();
        const data = body?.ok && readReport(body.data, period, test);
        if (!data) throw Error();
        if (active) {
          setReport(data);
          setError("");
        }
      } catch {
        if (active) setError("Не вдалося оновити воронку.");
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
          {error ? "Повторити" : "Оновити воронку"}
        </button>
      </div>
      {error && report && <p>Показано останні доступні дані.</p>}
      {report && <Results data={report} />}
    </>
  );
}
function Results({ data: d }: { data: Funnel }) {
  const stages = [d.sessions, d.clicks, d.starts, d.attempts, d.completed];
  const cards = [
    ["Перегляди", fmt(d.views), "Відкриття проєктів"],
    ["Сесії", fmt(d.sessions), "З переглядом робіт"],
    ["Заявки", fmt(d.leads), "Пов’язані з роботами"],
    [
      "Конверсія",
      pct(d.converted, d.sessions),
      fmt(d.converted) + " із " + fmt(d.sessions) + " сесій із заявкою",
    ],
  ];
  return (
    <>
      <div className={s.cards}>
        {cards.map(([title, value, sub]) => (
          <div key={title}>
            <span className={s.tag}>{title}</span>
            <strong>{value}</strong>
            <small>{sub}</small>
          </div>
        ))}
      </div>
      {!d.sessions ? (
        <p>За цей період немає переглядів із прив’язкою до проєкту.</p>
      ) : (
        <>
          <ol className={s.steps}>
            {stages.map((n, i) => (
              <li key={labels[i]}>
                <div>
                  <b>{labels[i]}</b>
                  <strong>{fmt(n)}</strong>
                </div>
                <small>
                  {i === 0
                    ? "Унікальні сесії"
                    : pct(n, stages[i - 1]) +
                      " від попереднього етапу · вибуло " +
                      fmt(stages[i - 1] - n)}
                </small>
                <div className={s.track} aria-hidden="true">
                  <i style={{ width: (100 * n) / d.sessions + "%" }} />
                </div>
              </li>
            ))}
          </ol>
          {d.leads > d.orderedLeads && (
            <p className={s.test}>
              Заявки з неповним шляхом · {fmt(d.leads - d.orderedLeads)}.
              Враховані у картках, але не в останньому кроці воронки.
            </p>
          )}
          <details>
            <summary>Як рахуємо конверсію</summary>
            <p>
              Картки враховують заявки після перегляду відповідної роботи за
              вибрані календарні дні. Конверсія показує частку сесій із такими
              заявками. Одна сесія може містити кілька робіт і заявок.
            </p>
            <p>
              У воронці всі кроки мають відбутися послідовно для тієї самої
              роботи. Повторні спроби в одній сесії рахуємо один раз. Довжина
              смуги показує частку від початкових сесій.
            </p>
          </details>
        </>
      )}
    </>
  );
}
