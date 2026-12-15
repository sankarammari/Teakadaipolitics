import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { primaryNav, siteConfig, type SocialPlatform } from "@/config/site";
import type { Database } from "./supabase/database.types";

/*
 * Site-wide settings edited in /admin/settings (table public.site_settings).
 * The stored JSON is merged over the defaults in src/config/site.ts, so the
 * site keeps working without Supabase, before the migration runs, or if a
 * field is left empty.
 */

export interface NavItem {
  label: string;
  href: string;
}

export interface Announcement {
  enabled: boolean;
  text: string;
  href: string;
}

export interface SiteSettings {
  tagline: string;
  description: string;
  contactEmail: string;
  social: Record<SocialPlatform, string>;
  nav: NavItem[];
  announcement: Announcement;
}

export const defaultSiteSettings: SiteSettings = {
  tagline: siteConfig.tagline,
  description: siteConfig.description,
  contactEmail: siteConfig.contactEmail,
  social: { ...siteConfig.social },
  nav: primaryNav.map((n) => ({ label: n.label, href: n.href })),
  announcement: { enabled: false, text: "", href: "" },
};

const str = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.trim() : fallback);

/** Turns whatever is stored into a complete, valid SiteSettings. */
export function normalizeSettings(raw: unknown): SiteSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = defaultSiteSettings;
  const social = (r.social && typeof r.social === "object" ? r.social : {}) as Record<string, unknown>;
  const ann = (r.announcement && typeof r.announcement === "object" ? r.announcement : {}) as Record<string, unknown>;
  const nav = Array.isArray(r.nav)
    ? r.nav
        .map((n) => n as Record<string, unknown>)
        .filter((n) => typeof n?.label === "string" && typeof n?.href === "string" && n.label.trim() && n.href.trim())
        .map((n) => ({ label: (n.label as string).trim(), href: (n.href as string).trim() }))
    : [];

  return {
    tagline: str(r.tagline, d.tagline),
    description: str(r.description, d.description),
    contactEmail: str(r.contactEmail, d.contactEmail),
    // An empty string is meaningful here: it shows the account as "coming soon".
    social: Object.fromEntries(
      (Object.keys(d.social) as SocialPlatform[]).map((k) => [k, typeof social[k] === "string" ? (social[k] as string).trim() : d.social[k]]),
    ) as Record<SocialPlatform, string>,
    nav: nav.length ? nav : d.nav,
    announcement: {
      enabled: ann.enabled === true && typeof ann.text === "string" && ann.text.trim() !== "",
      text: typeof ann.text === "string" ? ann.text.trim() : "",
      href: typeof ann.href === "string" ? ann.href.trim() : "",
    },
  };
}

/** Settings for the public site. Cached per render; falls back to defaults on any error. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return defaultSiteSettings;
  try {
    const { data, error } = await createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      .from("site_settings")
      .select("settings")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw error;
    return normalizeSettings(data?.settings);
  } catch (e) {
    console.warn("site settings: using defaults:", e instanceof Error ? e.message : e);
    return defaultSiteSettings;
  }
});
