"use server";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/*
 * Saves a contact-form message for /admin/messages. Runs with the publishable
 * key: RLS lets anyone insert but nobody except staff read. Limits and the
 * per-email flood guard are enforced again in the database.
 */

export type SendResult = { ok: true } | { ok: false; reason: "invalid" | "limited" | "error" };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function sendContactMessage(input: { name: string; email: string; subject: string; message: string; website?: string }): Promise<SendResult> {
  // Honeypot filled in: a bot. Pretend success so it doesn't retry.
  if (input.website) return { ok: true };

  const row = {
    name: String(input.name ?? "").trim().slice(0, 120),
    email: String(input.email ?? "").trim().slice(0, 200),
    subject: String(input.subject ?? "").trim().slice(0, 200),
    message: String(input.message ?? "").trim().slice(0, 5000),
  };
  if (!row.name || !EMAIL.test(row.email) || !row.subject || row.message.length < 10) return { ok: false, reason: "invalid" };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { ok: false, reason: "error" };

  const { error } = await createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    .from("contact_messages")
    .insert(row);
  if (error) {
    if (/rate limit/i.test(error.message)) return { ok: false, reason: "limited" };
    console.error("contact message not saved:", error.message);
    return { ok: false, reason: "error" };
  }
  return { ok: true };
}
