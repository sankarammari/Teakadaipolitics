import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { weekNumbers as fallbackNumbers, type WeekNumber } from "@/data/numbers";
import type { Database } from "./supabase/database.types";

/*
 * Homepage "இந்த வாரம் எண்களில்" cards, edited in /admin/numbers
 * (table public.week_numbers). Falls back to src/data/numbers.ts when
 * Supabase isn't configured, the table is missing, or it is empty.
 */
export const getWeekNumbers = cache(async (): Promise<WeekNumber[]> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return fallbackNumbers;
  try {
    const { data, error } = await createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      .from("week_numbers")
      .select("*")
      .order("sort_order")
      .order("created_at");
    if (error) throw error;
    if (!data?.length) return fallbackNumbers;
    return data.map((r) => ({
      value: Number(r.value),
      decimals: r.decimals || undefined,
      prefix: r.prefix || undefined,
      suffix: r.suffix || undefined,
      label: r.label,
      articleSlug: r.article_slug,
    }));
  } catch (e) {
    console.warn("week numbers: using src/data/numbers.ts:", e instanceof Error ? e.message : e);
    return fallbackNumbers;
  }
});
