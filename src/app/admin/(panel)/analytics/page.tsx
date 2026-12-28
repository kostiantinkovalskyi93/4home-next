"use client";

import { useEffect, useMemo, useState } from "react";

import { PortfolioFunnel } from "./PortfolioFunnel";
import { ProjectPerformance } from "./ProjectPerformance";
import { MarketingChannels } from "./MarketingChannels";
import { sourceLabel } from "../leads/LeadTag";
import styles from "./page.module.css";

type Period = "today" | "7d" | "30d";

type MetricRow = {
  visitors: number;
  pageviews: number;
};

type TimelineRow = MetricRow & {
  timestamp: string;
};

type PageRow = MetricRow & {
  requestPath: string;
};

type ReferrerRow = MetricRow & {
  referrerHostname: string;
};

type CountryRow = MetricRow & {
  country: string;
};

type DeviceRow = MetricRow & {
  deviceType: string;
};

type BrowserRow = MetricRow & {
  browserName: string;
};

type OsRow = MetricRow & {
  osName: string;
};

type Aggregate<T> = {
  data?: T[];
};

type AnalyticsResponse = {
  ok: true;
  period: Period;
  updatedAt: string;
  analytics: {
    totals: {
      data?: MetricRow;
    };
    timeline: Aggregate<TimelineRow>;
    pages: Aggregate<PageRow>;
    referrers: Aggregate<ReferrerRow>;
    countries: Aggregate<CountryRow>;
    devices: Aggregate<DeviceRow>;
    browsers: Aggregate<BrowserRow>;
    operatingSystems: Aggregate<OsRow>;
    projectTitles: Record<string, string>;
  };
};

const periods: Array<{ value: Period; label: string }> = [
  { value: "today", label: "Сьогодні" },
  { value: "7d", label: "7 днів" },
  { value: "30d", label: "30 днів" },
];

const countryNames: Record<string, string> = {
  UA: "Україна",
  PL: "Польща",
  DE: "Німеччина",
  FR: "Франція",
  NL: "Нідерланди",
  CA: "Канада",
  US: "США",
  GB: "Велика Британія",
};

const deviceNames: Record<string, string> = {
  desktop: "Комп’ютер",
  mobile: "Смартфон",
  tablet: "Планшет",
};

function formatUpdatedAt(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "щойно";
  }

  return new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("uk-UA").format(value);
}

function formatChartDate(value: string, period: Period) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  if (period === "today") {
    return "Сьогодні";
  }

  return new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function pageLabel(path: string) {
  if (path === "/") return "Головна";
  if (path === "/portfolio") return "Портфоліо";
  if (path === "/contacts") return "Контакти";
  if (path === "/about") return "Про нас";
  if (path === "/kitchens") return "Кухні";
  if (path === "/wardrobes") return "Шафи";
  if (path === "/furniture") return "Інші меблі";
  if (path === "/materials") return "Матеріали";
  if (path === "/process") return "Процес";
  return path;
}

function projectLabel(path: string, projectTitles: Record<string, string>) {
  const slug = path.replace(/^\/portfolio\//, "");
  const projectTitle = projectTitles[slug];

  if (projectTitle) {
    return projectTitle;
  }

  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function TrafficChart({
  rows,
  period,
}: {
  rows: TimelineRow[];
  period: Period;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const width = 1000;
  const height = 300;
  const paddingLeft = 58;
  const paddingRight = 26;
  const paddingTop = 24;
  const paddingBottom = 42;
  const plotWidth = width - paddingLeft - paddingRight;
  const plotHeight = height - paddingTop - paddingBottom;
  const maxValue = Math.max(
    1,
    ...rows.flatMap((row) => [row.visitors, row.pageviews]),
  );
  const niceMax = Math.max(5, Math.ceil((maxValue * 1.2) / 5) * 5);
  const yTicks = Array.from({ length: 6 }, (_, index) => {
    const ratio = index / 5;
    return {
      y: paddingTop + ratio * plotHeight,
      value: Math.round(niceMax * (1 - ratio)),
    };
  });

  const pointX = (index: number) => {
    if (rows.length <= 1) return paddingLeft + plotWidth / 2;
    return paddingLeft + (index / (rows.length - 1)) * plotWidth;
  };

  const pointY = (value: number) =>
    paddingTop + plotHeight - (value / niceMax) * plotHeight;
  const buildPoints = (values: number[]) =>
    values.map((value, index) => `${pointX(index)},${pointY(value)}`).join(" ");
  const visitorPoints = buildPoints(rows.map((row) => row.visitors));
  const pageviewPoints = buildPoints(rows.map((row) => row.pageviews));
  const labelStep = rows.length <= 14 ? 1 : Math.ceil((rows.length - 1) / 6);
  const activeRow = activeIndex === null ? null : rows[activeIndex];
  const activeX = activeIndex === null ? 0 : pointX(activeIndex);

  if (rows.length === 0) {
    return (
      <div className={styles.emptyState}>
        За цей період ще немає даних відвідуваності.
      </div>
    );
  }

  return (
    <div className={styles.chartWrap}>
      <div className={styles.chartLegend}>
        <span>
          <i className={styles.legendVisitors} />
          Відвідувачі
        </span>
        <span>
          <i className={styles.legendViews} />
          Перегляди
        </span>
      </div>
      <div className={styles.chartPlot}>
        <div className={styles.chartCanvas}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            role="img"
            aria-label="Графік відвідувачів та переглядів"
          >
            <defs>
              <linearGradient
                id="analyticsViewsFill"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#272421" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#272421" stopOpacity="0" />
              </linearGradient>
              <linearGradient
                id="analyticsVisitorsFill"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#c45f1e" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#c45f1e" stopOpacity="0" />
              </linearGradient>
            </defs>
            {yTicks.map((tick) => (
              <line
                key={`y-${tick.y}`}
                x1={paddingLeft}
                y1={tick.y}
                x2={width - paddingRight}
                y2={tick.y}
                className={styles.gridLine}
              />
            ))}
            {rows.map((row, index) => {
              const show =
                index === 0 ||
                index === rows.length - 1 ||
                index % labelStep === 0;
              return show ? (
                <line
                  key={`x-${row.timestamp}`}
                  x1={pointX(index)}
                  y1={paddingTop}
                  x2={pointX(index)}
                  y2={height - paddingBottom}
                  className={styles.verticalGridLine}
                />
              ) : null;
            })}
            {rows.length > 1 ? (
              <>
                <polygon
                  points={`${pageviewPoints} ${pointX(rows.length - 1)},${height - paddingBottom} ${pointX(0)},${height - paddingBottom}`}
                  className={styles.viewsArea}
                />
                <polygon
                  points={`${visitorPoints} ${pointX(rows.length - 1)},${height - paddingBottom} ${pointX(0)},${height - paddingBottom}`}
                  className={styles.visitorsArea}
                />
              </>
            ) : null}
            <polyline points={pageviewPoints} className={styles.viewsLine} />
            <polyline points={visitorPoints} className={styles.visitorsLine} />
            {activeIndex !== null ? (
              <line
                x1={activeX}
                y1={paddingTop}
                x2={activeX}
                y2={height - paddingBottom}
                className={styles.activeGuide}
              />
            ) : null}
            {rows.map((row, index) => {
              const x = pointX(index);
              return (
                <g key={row.timestamp}>
                  <circle
                    cx={x}
                    cy={pointY(row.pageviews)}
                    r="4"
                    className={styles.viewsPoint}
                  />
                  <circle
                    cx={x}
                    cy={pointY(row.visitors)}
                    r="4"
                    className={styles.visitorsPoint}
                  />
                  <rect
                    x={Math.max(
                      paddingLeft,
                      x -
                        Math.max(
                          12,
                          plotWidth / Math.max(rows.length - 1, 1) / 2,
                        ),
                    )}
                    y={paddingTop}
                    width={Math.min(
                      Math.max(24, plotWidth / Math.max(rows.length - 1, 1)),
                      width -
                        paddingRight -
                        Math.max(
                          paddingLeft,
                          x -
                            Math.max(
                              12,
                              plotWidth / Math.max(rows.length - 1, 1) / 2,
                            ),
                        ),
                    )}
                    height={plotHeight}
                    className={styles.chartHitArea}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onFocus={() => setActiveIndex(index)}
                    onBlur={() => setActiveIndex(null)}
                    tabIndex={0}
                    aria-label={`${formatChartDate(row.timestamp, period)}: ${row.pageviews} переглядів, ${row.visitors} відвідувачів`}
                  />
                </g>
              );
            })}
          </svg>
          <div className={styles.chartYAxis} aria-hidden="true">
            {yTicks.map((tick) => (
              <span key={tick.y} style={{ top: `${(tick.y / height) * 100}%` }}>
                {tick.value}
              </span>
            ))}
          </div>
          {activeRow ? (
            <div
              className={`${styles.chartTooltip} ${activeX > width * 0.72 ? styles.chartTooltipLeft : ""}`}
              style={{ left: `${(activeX / width) * 100}%` }}
            >
              <strong>{formatChartDate(activeRow.timestamp, period)}</strong>
              <span>
                <i className={styles.tooltipViews} />
                Перегляди <b>{formatNumber(activeRow.pageviews)}</b>
              </span>
              <span>
                <i className={styles.tooltipVisitors} />
                Відвідувачі <b>{formatNumber(activeRow.visitors)}</b>
              </span>
            </div>
          ) : null}
        </div>
        <div className={styles.chartLabels} aria-hidden="true">
          {rows.map((row, index) => {
            const show =
              index === 0 ||
              index === rows.length - 1 ||
              index % labelStep === 0;
            const position = (pointX(index) / width) * 100;
            return (
              <span
                className={
                  show ? styles.chartLabelVisible : styles.chartLabelHidden
                }
                key={row.timestamp}
                style={{ left: `${position}%` }}
              >
                {show ? formatChartDate(row.timestamp, period) : ""}
              </span>
            );
          })}
        </div>
      </div>
      <div className={styles.chartNote}>
        <span className={styles.chartNoteIcon}>i</span>
        <p>
          На графіку показані щоденні дані. Загальна кількість відвідувачів за
          період може бути меншою за суму щоденних значень, оскільки один
          відвідувач може заходити на сайт у кілька днів.
        </p>
      </div>
    </div>
  );
}

function RankingList({
  rows,
  label,
}: {
  rows: Array<{
    key: string;
    title: string;
    visitors: number;
    pageviews: number;
  }>;
  label: string;
}) {
  if (rows.length === 0) {
    return <div className={styles.emptyState}>{label}</div>;
  }

  const max = Math.max(1, ...rows.map((row) => row.pageviews));

  return (
    <div className={styles.rankingList}>
      {rows.map((row, index) => (
        <div className={styles.rankingRow} key={row.key}>
          <span className={styles.rank}>{index + 1}</span>
          <div className={styles.rankingMain}>
            <div className={styles.rankingTitleRow}>
              <strong title={row.title}>{row.title}</strong>
              <span>{formatNumber(row.pageviews)} перегл.</span>
            </div>
            <div className={styles.barTrack} aria-hidden="true">
              <span
                style={{
                  width: `${Math.max(4, (row.pageviews / max) * 100)}%`,
                }}
              />
            </div>
            <small>{formatNumber(row.visitors)} відвідувачів</small>
          </div>
        </div>
      ))}
    </div>
  );
}

function BreakdownList({
  rows,
  empty,
}: {
  rows: Array<{
    key: string;
    label: string;
    visitors: number;
    pageviews: number;
  }>;
  empty: string;
}) {
  if (rows.length === 0) {
    return <div className={styles.emptyState}>{empty}</div>;
  }

  const total = Math.max(
    1,
    rows.reduce((sum, row) => sum + row.visitors, 0),
  );

  return (
    <div className={styles.breakdownList}>
      {rows.map((row) => {
        const share = Math.round((row.visitors / total) * 100);
        return (
          <div className={styles.breakdownRow} key={row.key}>
            <div>
              <strong>{row.label}</strong>
              <span>{formatNumber(row.visitors)} відвідувачів</span>
            </div>
            <div className={styles.breakdownValue}>
              <strong>{share}%</strong>
              <span>{formatNumber(row.pageviews)} перегл.</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

type Leads = {
  total: number;
  new: number;
  inProgress: number;
  done: number;
  sources: { source: string; count: number }[];
};
type Report<T> = { data?: T; error?: string; pending: boolean; at?: string };

function useReport<T>(
  source: "leads" | "traffic",
  period: Period,
  refresh: number,
) {
  const [report, setReport] = useState<Report<T>>({ pending: true });
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setReport((previous) => ({ ...previous, pending: true }));
      try {
        const response = await fetch(
          `/admin/api/analytics?period=${period}&source=${source}`,
          {
            cache: "no-store",
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(16000),
            ]),
          },
        );
        const body = await response.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (response.status === 401 || response.status === 403) {
          setReport({
            pending: false,
            error: body?.error || "Перевірте доступ до CMS.",
          });
          return;
        }
        const result = source === "leads" ? body?.leads : body?.analytics;
        if (!response.ok || !body?.ok || body.period !== period || !result) {
          setReport({
            pending: false,
            error: body?.error || "Не вдалося отримати дані.",
          });
          return;
        }
        setReport({
          pending: false,
          data: result,
          at: new Date().toISOString(),
        });
      } catch {
        if (!controller.signal.aborted)
          setReport({
            pending: false,
            error:
              source === "leads"
                ? "Заявки тимчасово недоступні."
                : "Відвідуваність тимчасово недоступна.",
          });
      }
    }
    const start = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 60000);
    return () => {
      controller.abort();
      window.clearTimeout(start);
      window.clearInterval(timer);
    };
  }, [source, period, refresh]);
  return report;
}

export default function AdminAnalyticsPage() {
  const [period, setPeriod] = useState<Period>("7d");
  return <Dashboard key={period} period={period} setPeriod={setPeriod} />;
}
function Dashboard({
  period,
  setPeriod,
}: {
  period: Period;
  setPeriod: (value: Period) => void;
}) {
  const [refresh, setRefresh] = useState(0);
  const leadReport = useReport<Leads>("leads", period, refresh);
  const traffic = useReport<AnalyticsResponse["analytics"]>(
    "traffic",
    period,
    refresh,
  );
  const refreshing = traffic.pending || leadReport.pending;
  const analytics = traffic.data;
  const leads = leadReport.data;
  const visitors = analytics?.totals.data?.visitors;
  const pageviews = analytics?.totals.data?.pageviews;
  const conversion =
    leads && visitors && visitors > 0 ? (leads.total / visitors) * 100 : null;
  const metric = (value: number | undefined, pending: boolean) =>
    value === undefined ? (pending ? "…" : "—") : formatNumber(value);
  const pages = useMemo(
    () =>
      (analytics?.pages.data ?? [])
        .filter((row) => !row.requestPath.startsWith("/admin"))
        .map((row) => ({
          key: row.requestPath,
          title: pageLabel(row.requestPath),
          visitors: row.visitors,
          pageviews: row.pageviews,
        })),
    [analytics],
  );

  const projects = useMemo(
    () =>
      (analytics?.pages.data ?? [])
        .filter((row) => row.requestPath.startsWith("/portfolio/"))
        .map((row) => ({
          key: row.requestPath,
          title: projectLabel(row.requestPath, analytics?.projectTitles ?? {}),
          visitors: row.visitors,
          pageviews: row.pageviews,
        })),
    [analytics],
  );

  const referrers = useMemo(
    () =>
      (analytics?.referrers.data ?? []).map((row) => ({
        key: row.referrerHostname || "direct",
        label: row.referrerHostname || "Прямий перехід",
        visitors: row.visitors,
        pageviews: row.pageviews,
      })),
    [analytics],
  );

  const countries = useMemo(
    () =>
      (analytics?.countries.data ?? []).map((row) => ({
        key: row.country || "unknown",
        label: countryNames[row.country] ?? row.country ?? "Невідомо",
        visitors: row.visitors,
        pageviews: row.pageviews,
      })),
    [analytics],
  );

  const devices = useMemo(
    () =>
      (analytics?.devices.data ?? []).map((row) => ({
        key: row.deviceType || "unknown",
        label: deviceNames[row.deviceType] ?? row.deviceType ?? "Невідомо",
        visitors: row.visitors,
        pageviews: row.pageviews,
      })),
    [analytics],
  );

  const browsers = useMemo(
    () =>
      (analytics?.browsers.data ?? []).map((row) => ({
        key: row.browserName || "unknown",
        label: row.browserName || "Невідомо",
        visitors: row.visitors,
        pageviews: row.pageviews,
      })),
    [analytics],
  );

  const operatingSystems = useMemo(
    () =>
      (analytics?.operatingSystems.data ?? []).map((row) => ({
        key: row.osName || "unknown",
        label: row.osName || "Невідомо",
        visitors: row.visitors,
        pageviews: row.pageviews,
      })),
    [analytics],
  );

  return (
    <section className={styles.panel}>
      <header className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>СТАТИСТИКА 4HOME</span>
          <h1>Аналітика</h1>
          <p>Відвідуваність сайту та заявки в одному місці.</p>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.periods} aria-label="Період аналітики">
            {periods.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`${styles.periodButton} ${period === item.value ? styles.periodButtonActive : ""}`}
                aria-pressed={period === item.value}
                onClick={() => setPeriod(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={styles.refreshButton}
            onClick={() => setRefresh((value) => value + 1)}
            disabled={refreshing}
          >
            {refreshing ? "Оновлення…" : "Оновити"}
          </button>
        </div>
      </header>

      <div className={styles.statusRow} aria-live="polite">
        {[leadReport, traffic].map((report, i) => (
          <span key={i}>
            {i === 0 ? "Заявки" : "Відвідуваність"} ·{" "}
            {report.pending
              ? "завантаження…"
              : report.at
                ? "оновлено о " + formatUpdatedAt(report.at)
                : "немає даних"}
          </span>
        ))}
      </div>
      {leadReport.error && (
        <div className={styles.inlineError} role="alert">
          {leadReport.error}
        </div>
      )}
      {traffic.error && (
        <div className={styles.inlineError} role="status">
          {traffic.error}
        </div>
      )}
      <div className={styles.metricsGrid}>
        <article className={styles.metricCard}>
          <span className={styles.metricLabel}>Відвідувачі</span>
          <strong>{metric(visitors, traffic.pending)}</strong>
          <span className={styles.metricHint}>Унікальні відвідувачі</span>
        </article>
        <article className={styles.metricCard}>
          <span className={styles.metricLabel}>Перегляди</span>
          <strong>{metric(pageviews, traffic.pending)}</strong>
          <span className={styles.metricHint}>Перегляди сторінок</span>
        </article>
        <article className={styles.metricCard}>
          <span className={styles.metricLabel}>Заявки</span>
          <strong>{metric(leads?.total, leadReport.pending)}</strong>
          <span className={styles.metricHint}>Без тестових заявок</span>
        </article>
        <article className={`${styles.metricCard} ${styles.metricAccent}`}>
          <span className={styles.metricLabel}>Конверсія</span>
          <strong>
            {conversion === null
              ? "—"
              : conversion.toLocaleString("uk-UA", {
                  maximumFractionDigits: 1,
                }) + "%"}
          </strong>
          <span className={styles.metricHint}>Заявки до відвідувачів</span>
        </article>
      </div>
      <PortfolioFunnel initialPeriod={period} refresh={refresh} />
      <ProjectPerformance initialPeriod={period} refresh={refresh} />
      <MarketingChannels initialPeriod={period} refresh={refresh} />
      <div className={styles.dashboard}>
        {leads && (
          <>
            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>ЗАЯВКИ</span>
                  <h2>Стан звернень</h2>
                </div>
                <strong className={styles.sectionTotal}>
                  {formatNumber(leads.total)}
                </strong>
              </div>
              <div className={styles.leadStats}>
                <div>
                  <span>Нові</span>
                  <strong>{formatNumber(leads.new)}</strong>
                </div>
                <div>
                  <span>В роботі</span>
                  <strong>{formatNumber(leads.inProgress)}</strong>
                </div>
                <div>
                  <span>Опрацьовані</span>
                  <strong>{formatNumber(leads.done)}</strong>
                </div>
              </div>
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>ЗАЯВКИ</span>
                  <h2>Джерела залучення</h2>
                </div>
              </div>
              {leads.sources.length === 0 ? (
                <div className={styles.emptyState}>
                  За цей період реальних заявок немає.
                </div>
              ) : (
                <div className={styles.rankingList}>
                  {leads.sources.map(({ source, count }) => (
                    <div key={source} className={styles.rankingTitleRow}>
                      <strong style={{ overflowWrap: "anywhere" }}>
                        {sourceLabel(source || null)}
                      </strong>
                      <span>{formatNumber(count)}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
        {analytics && (
          <>
            <section className={`${styles.sectionCard} ${styles.chartCard}`}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>ДИНАМІКА</span>
                  <h2>Відвідуваність</h2>
                </div>
                <span className={styles.sectionMeta}>
                  {metric(pageviews, traffic.pending)} переглядів
                </span>
              </div>
              <TrafficChart
                rows={analytics?.timeline.data ?? []}
                period={period}
              />
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>КОНТЕНТ</span>
                  <h2>Популярні сторінки</h2>
                </div>
              </div>
              <RankingList
                rows={pages}
                label="Переглядів сторінок за цей період ще немає."
              />
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>ПОРТФОЛІО</span>
                  <h2>Популярні роботи</h2>
                </div>
              </div>
              <RankingList
                rows={projects}
                label="Окремі роботи портфоліо за цей період ще не переглядали."
              />
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>ТРАФІК</span>
                  <h2>Джерела переходів</h2>
                </div>
              </div>
              <BreakdownList
                rows={referrers}
                empty="Джерела переходів поки не визначені."
              />
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>АУДИТОРІЯ</span>
                  <h2>Країни</h2>
                </div>
              </div>
              <BreakdownList
                rows={countries}
                empty="Даних про країни поки немає."
              />
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>ТЕХНІКА</span>
                  <h2>Пристрої</h2>
                </div>
              </div>
              <BreakdownList
                rows={devices}
                empty="Даних про пристрої поки немає."
              />
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>ТЕХНОЛОГІЇ</span>
                  <h2>Браузери</h2>
                </div>
              </div>
              <BreakdownList
                rows={browsers}
                empty="Даних про браузери поки немає."
              />
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>ТЕХНОЛОГІЇ</span>
                  <h2>Операційні системи</h2>
                </div>
              </div>
              <BreakdownList
                rows={operatingSystems}
                empty="Даних про операційні системи поки немає."
              />
            </section>
          </>
        )}
      </div>
    </section>
  );
}
