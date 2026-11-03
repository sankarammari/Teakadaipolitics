"use client";

import { AlertCircle, LogIn } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Only allow redirects back into the admin area
  const next = params.get("next");
  const target = next && next.startsWith("/admin") && !next.startsWith("/admin/login") ? next : "/admin";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setError(
        error.message.includes("Invalid login") ? "மின்னஞ்சல் அல்லது கடவுச்சொல் தவறு." : `உள்நுழைய முடியவில்லை: ${error.message}`,
      );
      setBusy(false);
      return;
    }
    router.replace(target);
    router.refresh();
  };

  const field = "mt-1.5 w-full rounded-lg border border-rule bg-card px-3.5 py-2.5 focus:border-ink";

  return (
    <form onSubmit={onSubmit} className="mt-6 grid gap-4">
      <div>
        <label htmlFor="email" className="text-sm font-semibold">
          மின்னஞ்சல்
        </label>
        <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-semibold">
          கடவுச்சொல்
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={field}
        />
      </div>
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-opinion/10 px-3 py-2 text-sm font-semibold text-opinion">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-night px-5 py-2.5 font-semibold text-on-night hover:bg-night/85 disabled:opacity-60"
      >
        <LogIn className="size-4" aria-hidden />
        {busy ? "உள்நுழைகிறது…" : "உள்நுழை"}
      </button>
    </form>
  );
}
