import { LeadTag, sourceLabel } from "../LeadTag";
import { TestControl } from "../TestControl";
import Link from "next/link";
import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { LeadStatusMenu } from "../LeadRowControls";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type LeadStatus = "new" | "in_progress" | "done";
type LeadSource = "contacts" | "portfolio_project";

type LeadRow = {
  lead_number: number;
  is_test: boolean;
  traffic_source: string | null;
  utm_campaign: string | null;
  landing_path: string | null;
  referrer_domain: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_content: string | null;
  utm_term: string | null;
  id: string;
  submission_id: string;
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
  updated_at: string;
};

type LeadDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const statusLabels: Record<LeadStatus, string> = {
  new: "Нова",
  in_progress: "В роботі",
  done: "Опрацьовано",
};

function formatDateTime(value: string | null) {
  if (!value) {
    return "—";
  }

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

export default async function LeadDetailPage({
  params,
}: LeadDetailPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("leads")
    .select(`
      id,
      lead_number,
      is_test,
      traffic_source,
      utm_campaign,
      landing_path,
      referrer_domain,
      utm_source,
      utm_medium,
      utm_content,
      utm_term,
      submission_id,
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
      created_at,
      updated_at
    `)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Failed to load lead:", error);
    throw new Error("Не вдалося завантажити заявку.");
  }

  const lead = data as LeadRow | null;

  if (!lead) {
    notFound();
  }

  const phoneHref = `tel:${lead.phone.replace(/\s+/g, "")}`;

  return (
    <section className={styles.panel}>
      <div className={styles.topbar}>
        <Link
          href="/admin/leads"
          className={styles.backLink}
          aria-label="Повернутися до списку заявок"
        >
          ← До заявок
        </Link>

        <span className={`${styles.statusBadge} ${styles[`status_${lead.status}`]}`}>
          {statusLabels[lead.status]}
        </span>
      </div>

      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>ЗАЯВКА</span>
          <LeadTag lead={lead} /><h1>{lead.name}</h1>
          <p>Отримано {formatDateTime(lead.created_at)}</p>
        </div>

        <a
          className={styles.callButton}
          href={phoneHref}
          aria-label={`Подзвонити ${lead.name}`}
        >
          Подзвонити
        </a>
      </header>

      <div className={styles.layout}>
        <div className={styles.mainColumn}>
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <span>01</span>
              <h2>Контакт</h2>
            </div>

            <dl className={styles.detailsGrid}>
              <div>
                <dt>Ім’я</dt>
                <dd>{lead.name}</dd>
              </div>
              <div>
                <dt>Телефон</dt>
                <dd>
                  <a href={phoneHref}>{lead.phone}</a>
                </dd>
              </div>
            </dl>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <span>02</span>
              <h2>Запит</h2>
            </div>

            <dl className={styles.detailsGrid}>
              <div>
                <dt>Що потрібно</dt>
                <dd>{lead.furniture_type || "Поки не визначився"}</dd>
              </div>

              <div>
                <dt>Розміри</dt>
                <dd>{lead.dimensions || "Не вказано"}</dd>
              </div>
            </dl>

            <div className={styles.commentBlock}>
              <span>Коментар</span>
              <p>{lead.comment || "Без коментаря"}</p>
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <span>03</span>
              <h2>Контекст заявки</h2>
            </div>

            <dl className={styles.detailsGrid}>
              <div>
                <dt>Канал</dt>
                <dd>
                  {lead.lead_source === "portfolio_project"
                    ? "Портфоліо"
                    : "Контакти"}
                </dd>
              </div>

              <div>
                <dt>Сторінка</dt>
                <dd>{lead.source_path || "—"}</dd>
              </div>

              {lead.project_title ? (
                <div className={styles.fullWidth}>
                  <dt>Проєкт</dt>
                  <dd>
                    {lead.project_id ? (
                      <Link href={`/admin/portfolio/${lead.project_id}/edit`}>
                        {lead.project_title}
                      </Link>
                    ) : (
                      lead.project_title
                    )}
                  </dd>
                </div>
              ) : null}

              {lead.project_category ? (
                <div>
                  <dt>Категорія</dt>
                  <dd>{lead.project_category}</dd>
                </div>
              ) : null}
            </dl>
          </section>
          <section className={styles.card}>
            <div className={styles.cardHeader}><span>04</span><h2>Джерело залучення</h2></div>
            <dl className={styles.detailsGrid}>
              {[
                ["Джерело",sourceLabel(lead.traffic_source)],
                ["Перша сторінка",lead.landing_path],
                ["Домен переходу",lead.referrer_domain],
                ["UTM Source",lead.utm_source],
                ["Канал · UTM Medium",lead.utm_medium],
                ["Кампанія",lead.utm_campaign],
                ["Публікація",lead.utm_content],
                ["Ключове слово",lead.utm_term]
              ].map(([label,value])=><div key={label} style={{minWidth:0}}>
                <dt>{label}</dt><dd style={{overflowWrap:"anywhere"}}>{value || "—"}</dd>
              </div>)}
            </dl>
          </section>
        </div>

        <aside className={styles.sidebar}>
          <section className={styles.sideCard}>
            <span className={styles.sideLabel}>ТИП ЗАЯВКИ</span>
            <TestControl id={lead.id} test={lead.is_test} />
          </section>
          <section className={styles.sideCard}>
            <span className={styles.sideLabel}>СТАТУС</span>

            <div className={styles.statusControlWrap}>
              <LeadStatusMenu
                leadId={lead.id}
                leadName={lead.name}
                status={lead.status}
              />
            </div>

            <p className={styles.statusHint}>
              Статус зберігається одразу після вибору.
            </p>
          </section>

          <section className={styles.sideCard}>
            <span className={styles.sideLabel}>ДОСТАВКА</span>

            <div className={styles.deliveryRow}>
              <span>Telegram</span>
              <strong className={lead.telegram_sent_at ? styles.ok : styles.pending}>
                {lead.telegram_sent_at ? "Надіслано" : "Не підтверджено"}
              </strong>
            </div>

            <div className={styles.metaRows}>
              <div>
                <span>Створено</span>
                <strong>{formatDateTime(lead.created_at)}</strong>
              </div>
              <div>
                <span>Оновлено</span>
                <strong>{formatDateTime(lead.updated_at)}</strong>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </section>
  );
}
