import { LeadTag, numberLabel } from "./LeadTag";
import Link from "next/link";

import { SearchIcon } from "@/app/admin/components/AdminIcons";
import { createClient } from "@/lib/supabase/server";

import { LeadActionsMenu, LeadStatusMenu } from "./LeadRowControls";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type LeadStatus = "new" | "in_progress" | "done";
type LeadSource = "contacts" | "portfolio_project";

type LeadRow = {
  lead_number: number;
  is_test: boolean;
  traffic_source: string | null;
  utm_campaign: string | null;
  id: string;
  name: string;
  phone: string;
  furniture_type: string | null;
  dimensions: string | null;
  comment: string | null;
  lead_source: LeadSource;
  project_id: string | null;
  project_slug: string | null;
  project_title: string | null;
  project_category: string | null;
  source_path: string | null;
  status: LeadStatus;
  telegram_sent_at: string | null;
  created_at: string;
};

type AdminLeadsPageProps = {
  searchParams: Promise<{
    kind?: string;
    status?: string;
    q?: string;
  }>;
};

const statusFilters: Array<{
  value: "all" | LeadStatus;
  label: string;
}> = [
  { value: "all", label: "Усі" },
  { value: "new", label: "Нові" },
  { value: "in_progress", label: "В роботі" },
  { value: "done", label: "Опрацьовані" },
];

function normalizeStatus(value?: string): "all" | LeadStatus {
  if (value === "new" || value === "in_progress" || value === "done") {
    return value;
  }

  return "all";
}

function normalizeSearch(value?: string) {
  return String(value ?? "").trim().slice(0, 120);
}

function formatCreatedAt(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Дата недоступна";
  }

  return new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function matchesSearch(lead: LeadRow, query: string) {
  if (!query) {
    return true;
  }

  const haystack = [
    numberLabel(lead.lead_number), lead.traffic_source, lead.utm_campaign,
    lead.name,
    lead.phone,
    lead.furniture_type,
    lead.dimensions,
    lead.comment,
    lead.project_title,
    lead.project_category,
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("uk-UA");

  return haystack.includes(query.toLocaleLowerCase("uk-UA"));
}

function buildFilterHref({
  status, kind,
  query,
}: {
  status: "all" | LeadStatus;
  kind: string;
  query: string;
}) {
  const params = new URLSearchParams();

  if (kind !== "all") params.set("kind", kind);
  if (status !== "all") {
    params.set("status", status);
  }

  if (query) {
    params.set("q", query);
  }

  const search = params.toString();

  return search ? `/admin/leads?${search}` : "/admin/leads";
}

export default async function AdminLeadsPage({
  searchParams,
}: AdminLeadsPageProps) {
  const params = await searchParams;
  const kind = params.kind === "real" || params.kind === "test" ? params.kind : "all";
  const activeStatus = normalizeStatus(params.status);
  const query = normalizeSearch(params.q);

  const supabase = await createClient();

  const request = supabase
    .from("leads")
    .select(`
      id,
      lead_number,
      is_test,
      traffic_source,
      utm_campaign,
      name,
      phone,
      furniture_type,
      dimensions,
      comment,
      lead_source,
      project_id,
      project_slug,
      project_title,
      project_category,
      source_path,
      status,
      telegram_sent_at,
      created_at
    `)
    .order("created_at", { ascending: false })
    .limit(250);
  const { data, error } = await (kind === "all" ? request : request.eq("is_test", kind === "test"));

  if (error) {
    console.error("Failed to load leads:", error);
  }

  const leads = (data ?? []) as LeadRow[];
  const visibleLeads = leads.filter((lead) => {
    const statusMatches =
      activeStatus === "all" || lead.status === activeStatus;

    return statusMatches && matchesSearch(lead, query);
  });

  const counts = {
    all: leads.length,
    new: leads.filter((lead) => lead.status === "new").length,
    in_progress: leads.filter((lead) => lead.status === "in_progress").length,
    done: leads.filter((lead) => lead.status === "done").length,
  };

  return (
    <section className={styles.panel}>
      <header className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>ЗВОРОТНИЙ ЗВ’ЯЗОК</span>
          <h1>Заявки</h1>
          <p>Звернення з форм 4HOME та їхній поточний статус.</p>
        </div>

        <div className={styles.headerMeta}>
          <strong>{leads.length}</strong>
          <span>останніх заявок</span>
        </div>
      </header>

      {error ? (
        <div className={styles.stateCard} role="alert">
          <strong>Не вдалося завантажити заявки.</strong>
          <p>
            Дані тимчасово недоступні. Оновіть сторінку або спробуйте ще раз трохи пізніше.
          </p>
          <Link
            href="/admin/leads"
            className={styles.retryLink}
          >
            Спробувати ще раз
          </Link>
        </div>
      ) : (
        <>
          <nav className={styles.kinds} aria-label="Тип заявки">
            {([["all","Усі заявки"],["real","Реальні"],["test","Тестові"]] as const).map(([key,label])=>(
              <Link key={key} href={buildFilterHref({status:activeStatus,query,kind:key})}
                aria-current={kind===key?"page":undefined}>{label}</Link>
            ))}
          </nav>
          <div className={styles.toolbar}>
            <nav className={styles.filters} aria-label="Фільтр заявок за статусом">
              {statusFilters.map((filter) => {
                const active = filter.value === activeStatus;
                const count = counts[filter.value];

                return (
                  <Link
                    key={filter.value}
                    href={buildFilterHref({ kind,
                      status: filter.value,
                      query,
                    })}
                    className={`${styles.filterChip} ${
                      active ? styles.filterChipActive : ""
                    }`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span>{filter.label}</span>
                    <strong>{count}</strong>
                  </Link>
                );
              })}
            </nav>

            <form className={styles.searchForm} action="/admin/leads" method="get">
              <input type="hidden" name="kind" value={kind} />
              {activeStatus !== "all" ? (
                <input type="hidden" name="status" value={activeStatus} />
              ) : null}

              <label className={styles.searchField}>
                <span className={styles.srOnly}>Пошук заявок</span>
                <SearchIcon />
                <input
                  type="search"
                  name="q"
                  defaultValue={query}
                  placeholder="Номер, ім’я, телефон, кампанія…"
                  autoComplete="off"
                />
              </label>

              <button type="submit">Знайти</button>

              {query ? (
                <Link
                  className={styles.clearSearch}
                  href={buildFilterHref({ kind,
                    status: activeStatus,
                    query: "",
                  })}
                >
                  Очистити
                </Link>
              ) : null}
            </form>
          </div>

          {leads.length === 0 ? (
            <div className={styles.stateCard}>
              <strong>Поки немає заявок.</strong>
              <p>Нові звернення з форми з’являтимуться тут автоматично.</p>
            </div>
          ) : visibleLeads.length === 0 ? (
            <div className={styles.stateCard}>
              <strong>Нічого не знайдено.</strong>
              <p>Змініть фільтр або пошуковий запит.</p>
            </div>
          ) : (
            <>
              <div
                className={styles.resultMeta}
                role="status"
                aria-live="polite"
              >
                <span>
                  Показано <strong>{visibleLeads.length}</strong> із{" "}
                  <strong>{leads.length}</strong>
                </span>
              </div>

              <div className={styles.desktopTableWrap}>
                <table>
                  <thead>
                    <tr>
                      <th>Ім’я</th>
                      <th>Телефон</th>
                      <th>Повідомлення</th>
                      <th>Дата</th>
                      <th>Статус</th>
                      <th>Дії</th>
                    </tr>
                  </thead>

                  <tbody>
                    {visibleLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td>
                          <LeadTag lead={lead} /><strong className={styles.clientName}>{lead.name}</strong>
                        </td>

                        <td>
                          <a
                            className={styles.phone}
                            href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                          >
                            {lead.phone}
                          </a>
                        </td>

                        <td>
                          <div className={styles.messageCell}>
                            {lead.furniture_type ? (
                              <strong className={styles.requestType}>
                                {lead.furniture_type}
                              </strong>
                            ) : null}

                            {lead.comment ? (
                              <p className={styles.message}>{lead.comment}</p>
                            ) : (
                              <p className={styles.messageMuted}>Без коментаря</p>
                            )}
                          </div>
                        </td>

                        <td className={styles.date}>
                          {formatCreatedAt(lead.created_at)}
                        </td>

                        <td>
                          <LeadStatusMenu
                            leadId={lead.id}
                            leadName={lead.name}
                            status={lead.status}
                          />
                        </td>

                        <td className={styles.actionsCell}>
                          <div className={styles.actionsGroup}>
                            <LeadActionsMenu
                              leadId={lead.id}
                              name={lead.name}
                              phone={lead.phone}
                              furnitureType={lead.furniture_type}
                              dimensions={lead.dimensions}
                              comment={lead.comment}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className={styles.mobileList}>
                {visibleLeads.map((lead) => (
                  <article className={styles.leadCard} key={lead.id}>
                    <div className={styles.leadCardTop}>
                      <div className={styles.leadIdentity}>
                        <LeadTag lead={lead} /><strong className={styles.clientName}>{lead.name}</strong>
                        <a
                          className={styles.phone}
                          href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                        >
                          {lead.phone}
                        </a>
                      </div>

                      <div className={styles.mobileQuickActions}>
                        <LeadStatusMenu
                          leadId={lead.id}
                          leadName={lead.name}
                          status={lead.status}
                        />

                        <LeadActionsMenu
                          leadId={lead.id}
                          name={lead.name}
                          phone={lead.phone}
                          furnitureType={lead.furniture_type}
                          dimensions={lead.dimensions}
                          comment={lead.comment}
                        />
                      </div>
                    </div>

                    <div className={styles.leadCardBody}>
                      <div>
                        <span className={styles.cardLabel}>Запит</span>
                        <strong className={styles.requestType}>
                          {lead.furniture_type || "Поки не визначився"}
                        </strong>
                        {lead.comment ? (
                          <p className={styles.message}>{lead.comment}</p>
                        ) : null}
                      </div>

                      <div className={styles.cardMetaRow}>
                        <span className={styles.sourceBadge}>
                          {lead.lead_source === "portfolio_project"
                            ? "Портфоліо"
                            : "Контакти"}
                        </span>
                        <span>{formatCreatedAt(lead.created_at)}</span>
                      </div>
                    </div>

                    <div className={styles.leadCardActions}>
                      <a href={`tel:${lead.phone.replace(/\s+/g, "")}`}>
                        Подзвонити
                      </a>
                      <Link href={`/admin/leads/${lead.id}`}>Відкрити заявку</Link>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <p className={styles.note}>
        Supabase зберігає історію заявок; Telegram залишається оперативним каналом сповіщення.
      </p>
    </section>
  );
}
