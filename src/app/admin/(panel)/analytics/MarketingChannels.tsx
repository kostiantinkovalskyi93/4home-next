"use client";
import { useEffect, useState } from "react";
import { type Period } from "../../api/analytics/marketing/report";
import {
  readChannels,
  type Channels,
  type ChannelRow as Row,
  type Basis,
} from "../../api/analytics/marketing/channels";
import s from "./PortfolioFunnel.module.css";
import c from "./MarketingChannels.module.css";
const fmt = (n: number) => n.toLocaleString("uk-UA");
const pct = (n: number, d: number) =>
  d
    ? ((100 * n) / d).toLocaleString("uk-UA", { maximumFractionDigits: 1 }) +
      "%"
    : "—";
const date = (v: string) =>
  new Date(v).toLocaleDateString("uk-UA", { timeZone: "Europe/Kyiv" });

export function MarketingChannels({
  initialPeriod,
  refresh,
}: {
  initialPeriod: Period;
  refresh: number;
}) {
  const [period, setPeriod] = useState(initialPeriod),
    [test, setTest] = useState(false),
    [basis, setBasis] = useState<Basis>("starts");
  return (
    <section
      className={s.frame + " " + c.panel}
      aria-label="Маркетингові канали та UTM-кампанії"
    >
      <div className={s.head}>
        <div>
          <span className={s.tag}>Залучення клієнтів</span>
          <h2>Маркетингові канали та UTM-кампанії</h2>
        </div>
      </div>
      <Report
        key={[period, test, basis].join()}
        {...{ period, test, basis, refresh, setPeriod, setTest, setBasis }}
      />
    </section>
  );
}
function Report({
  period,
  test,
  basis,
  refresh,
  setPeriod,
  setTest,
  setBasis,
}: {
  period: Period;
  test: boolean;
  basis: Basis;
  refresh: number;
  setPeriod: (v: Period) => void;
  setTest: (v: boolean) => void;
  setBasis: (v: Basis) => void;
}) {
  const [source, filter] = useState(""),
    [campaign, choose] = useState(""),
    [level, tab] = useState(0),
    [sort, order] = useState<
      "leads" | "sessions" | "contacts" | "conversionPct"
    >("leads");
  function selectSource(v: string) {
    filter(v);
    choose("");
  }
  function navigate(i: number) {
    tab(i);
    if (i !== 2) choose("");
  }
  const [report, setReport] = useState<Channels | null>(null);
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
          "/admin/api/analytics/marketing?report=channels&basis=" +
            basis +
            "&period=" +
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
        const data = body?.ok && readChannels(body.data, period, test, basis);
        if (!data) throw Error();
        if (active) {
          setReport(data);
          setError("");
        }
      } catch {
        if (active) setError("Не вдалося оновити звіт каналів.");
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
  }, [period, test, refresh, retry, basis]);
  const channel = report?.channels.find((r) => r.source === source);
  const selected = report?.campaigns.find((r) => key(r) === campaign);
  const total = campaign ? selected : source ? channel : report?.total;
  const rows = (
    report
      ? [report.channels, report.campaigns, report.publications][level]
      : []
  )
    .filter(
      (r) =>
        (!source || source === r.source) && (!campaign || campaign === key(r)),
    )
    .sort(
      (a, b) =>
        (sort === "conversionPct"
          ? Number(a.sessions < 30) - Number(b.sessions < 30)
          : 0) ||
        b[sort] - a[sort] ||
        b.sessions - a.sessions,
    );
  const max = rows.reduce((m, r) => Math.max(m, r.sessions), 1);
  const diag = report?.diagnostics;
  return (
    <>
      <div className={s.controls + " " + c.filters}>
        <label>
          Дані
          <select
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
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            <option value="today">Сьогодні</option>
            {[7, 30, 90].map((n) => (
              <option key={n} value={n + "d"}>
                {n} днів
              </option>
            ))}
          </select>
        </label>
        <label>
          Джерело
          <select value={source} onChange={(e) => selectSource(e.target.value)}>
            <option value="">Усі джерела</option>
            {source && !channel && <option value={source}>{source}</option>}
            {report?.channels.map((r) => (
              <option key={r.source} value={r.source ?? ""}>
                {label(r)}
              </option>
            ))}
          </select>
        </label>
        <label>
          База розрахунку
          <select
            value={basis}
            onChange={(e) => setBasis(e.target.value as Basis)}
          >
            <option value="starts">Усі зафіксовані сесії</option>
            <option value="actions">Сесії з діями</option>
          </select>
        </label>
      </div>
      {test && <p className={s.test}>Тестовий режим діє лише в цьому блоці.</p>}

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
          {error ? "Повторити" : "Оновити звіт каналів"}
        </button>
      </div>
      {error && report && <p>Показано останні доступні дані.</p>}

      {report && diag && (
        <>
          {(report.coverage !== "observed" || diag.actionsWithoutStart > 0) && (
            <p className={s.test}>
              <b>Неповне покриття сесій. </b>
              {report.firstObservedStart
                ? "Перший зафіксований вхід — " +
                  date(report.firstObservedStart) +
                  ". "
                : "Початків сесій ще не зафіксовано. "}
              Сесій із діями без входу за період — {diag.actionsWithoutStart}.{" "}
              {basis === "starts"
                ? "Їх видно в режимі «Сесії з діями»."
                : "Цей режим враховує їх."}
            </p>
          )}
          <div className={s.cards}>
            {["Сесії", "Контакти", "Заявки", "Конверсія"].map((t, i) => (
              <div key={t}>
                <span className={s.tag}>{t}</span>
                <strong>
                  {
                    [
                      fmt(total?.sessions ?? 0),
                      fmt(total?.contacts ?? 0),
                      fmt(total?.leads ?? 0),
                      pct(total?.converted ?? 0, total?.sessions ?? 0),
                    ][i]
                  }
                </strong>
                <small>
                  {
                    [
                      basis === "starts"
                        ? "Без дій — " + (total?.withoutActions ?? 0)
                        : "З відстежуваними діями",
                      "Натискання на контакти",
                      "Підтверджені заявки",
                      (total?.converted ?? 0) +
                        " із " +
                        (total?.sessions ?? 0) +
                        " сесій із заявкою",
                    ][i]
                  }
                </small>
              </div>
            ))}
          </div>
          <div className={s.controls + " " + c.tools}>
            <div>
              {tabs.map((t, i) => (
                <button
                  key={t}
                  aria-pressed={level === i}
                  onClick={() => navigate(i)}
                >
                  {t}
                </button>
              ))}
            </div>
            <select
              aria-label="Сортування каналів"
              value={sort}
              onChange={(e) => order(e.target.value as typeof sort)}
            >
              <option value="leads">За заявками</option>
              <option value="conversionPct">За конверсією</option>
              <option value="sessions">За сесіями</option>
              <option value="contacts">За контактами</option>
            </select>
            <button
              onClick={() => {
                selectSource("");
                navigate(0);
                order("leads");
              }}
            >
              Скинути фільтри
            </button>
          </div>
          {campaign && (
            <p>
              <button onClick={() => navigate(1)}>← Кампанії</button>{" "}
              {selected?.campaign || "Без кампанії"} ·{" "}
              {selected?.medium || "Без типу трафіку"}
            </p>
          )}
          {!rows.length ? (
            <p>За вибраними умовами сесій немає.</p>
          ) : (
            <div key={JSON.stringify([level, source, campaign])}>
              <div className={c.grid + " " + c.heading}>
                {[tabs[level], ...metrics].map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              {rows.map((r) => (
                <details
                  className={c.entry}
                  key={JSON.stringify([key(r), r.content])}
                >
                  <summary className={c.grid}>
                    <span>
                      {
                        [
                          label(r),
                          r.campaign || "Без кампанії",
                          r.content || "Без мітки публікації",
                        ][level]
                      }
                      <small>
                        {level
                          ? [
                              label(r),
                              r.medium || "Без типу трафіку",
                              level === 2 ? r.campaign || "Без кампанії" : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : "Джерело трафіку"}
                      </small>
                    </span>
                    {[
                      fmt(r.sessions),
                      fmt(r.contacts),
                      fmt(r.leads),
                      pct(r.converted, r.sessions),
                    ].map((v, i) => (
                      <span key={i}>
                        <em>{metrics[i]}</em>
                        {v}
                        {i === 0 && (
                          <span className={s.track}>
                            <i
                              style={{ width: (100 * r.sessions) / max + "%" }}
                            />
                          </span>
                        )}
                        {i === 3 && r.sessions < 30 && (
                          <small>Мало даних</small>
                        )}
                      </span>
                    ))}
                  </summary>
                  <Breakdown r={r} />
                  {level < 2 && (
                    <button
                      onClick={() => {
                        selectSource(r.source ?? "");
                        navigate(level + 1);
                        if (level === 1) choose(key(r));
                      }}
                    >
                      {level ? "Публікації кампанії" : "Кампанії каналу"} →
                    </button>
                  )}
                </details>
              ))}
            </div>
          )}
          <details>
            <summary>Як рахуємо конверсію</summary>
            <p>
              Частка сесій із підтвердженою заявкою серед сесій вибраної бази.
              Кілька заявок в одній сесії дають одну конверсію. До 30 сесій
              показуємо «Мало даних» і ставимо такі рядки в кінці рейтингу за
              конверсією.
            </p>
            <p>
              Усі джерела за період · входів {diag.starts} · без подальших дій{" "}
              {diag.startsWithoutActions} · сесій з діями {diag.actions} ·
              конфліктів прив’язки заявок {diag.conflictingLeads}. Режим входів
              враховує лише сесії з подією session_start за період. Режим дій
              включає історичні взаємодії й виключає входи без дій.
            </p>
          </details>
        </>
      )}
    </>
  );
}
const tabs = ["Канали", "Кампанії", "Публікації"],
  metrics = ["Сесії", "Контакти", "Заявки", "Конверсія"];
function key(r: Row) {
  return JSON.stringify([r.source, r.medium, r.campaign]);
}
function label(r: Row) {
  return r.source === "direct_or_unknown"
    ? "Прямі / невідомі"
    : (new Map(
        Object.entries({
          instagram: "Instagram",
          youtube: "YouTube",
          tiktok: "TikTok",
          google: "Google",
          telegram: "Telegram",
        }),
      ).get(r.source ?? "") ?? r.source);
}
function Breakdown({ r }: { r: Row }) {
  const groups: [string, [string, number | string][]][] = [
    [
      "Дії в сесіях",
      [
        ["Переглянули проєкти", r.viewers],
        ["Натиснули «Розрахувати»", r.clicks],
        ["Почали форму", r.starts],
        ["Спробували надіслати", r.attempts],
        ["Із заявкою", r.converted],
        ["Без дій", r.withoutActions],
      ],
    ],
    [
      "Натискання на контакти",
      [
        ["Телефон Сергія", r.phonePrimary],
        ["Телефон Анатолія", r.phoneSecondary],
        ["Telegram", r.telegram],
        ["Instagram", r.instagram],
      ],
    ],
    [
      "Проєкти · перегляди / сесії",
      r.projects.map((p) => [
        p.title || p.projectId || "Без назви",
        p.views + " / " + p.sessions,
      ]),
    ],
    [
      "Ключові слова · сесії",
      r.terms.map((t) => [t.term || "Без мітки", t.sessions]),
    ],
  ];
  return (
    <div className={c.groups}>
      {groups.map(([title, items]) => (
        <div key={title}>
          <b>{title}</b>
          {items.length ? (
            items.map(([name, n], i) => (
              <div key={i}>
                <span>{name}</span>
                <b>{n}</b>
              </div>
            ))
          ) : (
            <p>Немає даних</p>
          )}
        </div>
      ))}
    </div>
  );
}
