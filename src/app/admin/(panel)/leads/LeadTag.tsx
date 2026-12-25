import Link from "next/link";
import styles from "./Tag.module.css";

export function numberLabel(n: number) {
  return "4H-" + String(n).padStart(4, "0");
}
export function sourceLabel(s: string | null) {
  const labels = new Map([
    ["instagram", "Instagram"],
    ["facebook", "Facebook"],
    ["google", "Google"],
    ["tiktok", "TikTok"],
    ["telegram", "Telegram"],
    ["youtube", "YouTube"],
    ["direct_or_unknown", "Прямий або невідомий"],
    ["referral", "Інший сайт"],
  ]);
  return s ? (labels.get(s) ?? s) : "Немає даних";
}
export function LeadTag({
  lead,
}: {
  lead: {
    id: string;
    lead_number: number;
    is_test: boolean;
    traffic_source: string | null;
  };
}) {
  return (
    <div className={styles.tag}>
      <Link href={"/admin/leads/" + lead.id}>
        {numberLabel(lead.lead_number)}
      </Link>
      {lead.is_test && <b>Тестова</b>}
      {lead.traffic_source && <span>{sourceLabel(lead.traffic_source)}</span>}
    </div>
  );
}
