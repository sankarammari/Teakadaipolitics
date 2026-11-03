import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/**
 * Supabase client for Server Components and Server Actions. It reads the
 * session from cookies, so every query runs as the signed-in user and RLS
 * decides what they may see or change. Never uses a service-role key.
 */
export async function createClient() {
  const { url, key } = supabaseEnv();
  const cookieStore = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only;
          // middleware.ts refreshes the session instead.
        }
      },
    },
  });
}

export type StaffMember = { userId: string; email: string; role: Database["public"]["Enums"]["staff_role"] };

/** The signed-in user if they are staff, otherwise null. Uses getUser(), which verifies the token with Supabase. */
export async function getStaff(): Promise<{ staff: StaffMember | null; signedIn: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { staff: null, signedIn: false };
  const { data } = await supabase.from("staff").select("role").eq("user_id", user.id).maybeSingle();
  return {
    signedIn: true,
    staff: data ? { userId: user.id, email: user.email ?? "", role: data.role } : null,
  };
}
