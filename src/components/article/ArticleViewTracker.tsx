"use client";

import { useEffect } from "react";

/**
 * Adds one view for this article, once per browser session. Only the article's
 * slug is sent; nothing about the reader is stored. Automated browsers are not counted.
 */
export function ArticleViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key || navigator.webdriver) return;
    const seen = `viewed:${slug}`;
    try {
      if (sessionStorage.getItem(seen)) return;
      sessionStorage.setItem(seen, "1");
    } catch {
      // Storage blocked: count the view anyway
    }
    fetch(`${url}/rest/v1/rpc/record_article_view`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ p_slug: slug }),
      keepalive: true,
    }).catch(() => {});
  }, [slug]);
  return null;
}
