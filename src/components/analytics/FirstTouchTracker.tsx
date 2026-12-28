"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { watchSessionStart } from "./sessionStart";
import { watchProject } from "./projectViews";
import { listenForContactClicks } from "./contactClicks";

const KEY = "4home:first-touch:v1";
const publicPath =
  /^\/(?:about|kitchens|wardrobes|furniture|portfolio(?:\/[a-zA-Z0-9_-]{1,160})?|materials|process|contacts)?$/;
const networks: Record<string, string> = {
  "google.com": "google",
  "google.com.ua": "google",
  "bing.com": "bing",
  "duckduckgo.com": "duckduckgo",
  "instagram.com": "instagram",
  "facebook.com": "facebook",
  "fb.com": "facebook",
  "tiktok.com": "tiktok",
  "youtube.com": "youtube",
  "youtu.be": "youtube",
  "t.me": "telegram",
  "telegram.org": "telegram",
  "pinterest.com": "pinterest",
};
const limits = {
  utm_source: 100,
  utm_medium: 100,
  utm_campaign: 200,
  utm_content: 200,
  utm_term: 200,
};
type Touch = {
  landing_path: string;
  referrer_domain: string | null;
  traffic_source: string;
} & Partial<Record<keyof typeof limits, string>>;
let current: Touch | null = null;

function matches(host: string, domain: string) {
  return host === domain || host.endsWith("." + domain);
}

function referringHost() {
  try {
    const url = new URL(document.referrer);
    const host = url.hostname.replace(/\.$/, "");
    if (
      !["http:", "https:"].includes(url.protocol) ||
      host === location.hostname ||
      matches(host, "4home.kyiv.ua") ||
      host === "4home-next.vercel.app" ||
      host.length > 253 ||
      !/^[a-z0-9.-]+\.[a-z]{2,63}$/.test(host)
    )
      return null;
    return host;
  } catch {
    return null;
  }
}

function collect(path: string): Touch {
  const host = referringHost();
  const network =
    host && Object.keys(networks).find((domain) => matches(host, domain));
  const data: Touch = {
    landing_path: path,
    referrer_domain: host,
    traffic_source: network
      ? networks[network]
      : host
        ? "referral"
        : "direct_or_unknown",
  };
  const params = new URLSearchParams(location.search);
  for (const key of Object.keys(limits) as (keyof typeof limits)[]) {
    const value = params.get(key)?.trim();
    if (
      value &&
      value.length <= limits[key] &&
      /^[\p{L}\p{N} ._-]+$/u.test(value) &&
      !/(?:\d[ ._-]*){10}/.test(value)
    )
      data[key] = value;
  }
  if (data.utm_source)
    data.traffic_source = data.utm_source.toLowerCase().slice(0, 100);
  return data;
}

// First public page in this tab. Never depend on storage to submit a lead.
export function getFirstTouch(): Touch | null {
  if (typeof window === "undefined") return null;
  const path = location.pathname;
  if (!publicPath.test(path)) return null;
  if (current) return current;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (
        typeof saved?.landing_path === "string" &&
        publicPath.test(saved.landing_path) &&
        typeof saved.traffic_source === "string" &&
        saved.traffic_source.length <= 100
      )
        return (current = saved);
    }
  } catch {
    /* Storage may be disabled or corrupted. */
  }
  current = collect(path);
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* Keep in memory. */
  }
  return current;
}

export function FirstTouchTracker() {
  const pathname = usePathname();
  const visit = useRef<string | null>(null);
  useEffect(() => {
    if (!pathname || !publicPath.test(pathname)) return;
    return watchSessionStart(getFirstTouch, publicPath);
  }, [pathname]);
  useEffect(() => {
    if (!pathname) return;
    return watchProject(pathname, visit, getFirstTouch);
  }, [pathname]);
  useEffect(() => {
    getFirstTouch();
    return listenForContactClicks(getFirstTouch);
  }, []);
  return null;
}

export function appendFirstTouch(form: FormData) {
  try {
    const touch = getFirstTouch();
    if (!touch) return;
    for (const key of [
      "landing_path",
      "referrer_domain",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
      "utm_term",
    ] as const) {
      const value = touch[key];
      if (typeof value === "string" && value && value.length <= 500)
        form.set(key, value);
    }
  } catch {
    // Attribution must never prevent a submission.
  }
}
