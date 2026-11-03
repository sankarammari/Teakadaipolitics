import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "டாஷ்போர்டு" };

export default async function AdminDashboard() {
  const supabase = await createClient();
  const count = (status: "draft" | "published" | "archived") =>
    supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", status);

  const [published, drafts, archived, videos, recent] = await Promise.all([
    count("published"),
    count("draft"),
    count("archived"),
    supabase.from("videos").select("id", { count: "exact", head: true }),
    supabase.from("articles").select("id, title, status, updated_at").order("updated_at", { ascending: false }).limit(6),
  ]);

  const stats = [
    { label: "வெளியானவை", value: published.count ?? 0, href: "/admin/articles?status=published" },
    { label: "வரைவுகள்", value: drafts.count ?? 0, href: "/admin/articles?status=draft" },
    { label: "காப்பகம்", value: archived.count ?? 0, href: "/admin/articles?status=archived" },
    { label: "வீடியோக்கள்", value: videos.count ?? 0, href: "/admin/videos" },
  ];

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="headline text-[2rem]">டாஷ்போர்டு</h1>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-2 rounded-full bg-tea px-5 py-2.5 font-semibold text-on-night hover:opacity-90"
        >
          <FilePlus2 className="size-4" aria-hidden /> புதிய கட்டுரை
        </Link>
      </div>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="card-lift block rounded-xl border border-rule bg-card p-5 hover:border-tea">
              <span className="font-brand text-[2.4rem] font-black leading-none text-tea [font-stretch:75%]">{s.value}</span>
              <span className="mt-2 block text-sm text-ink-soft">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-10">
        <h2 className="headline text-[1.4rem]">சமீபத்தில் மாற்றியவை</h2>
        <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule bg-card">
          {(recent.data ?? []).map((a) => (
            <li key={a.id}>
              <Link href={`/admin/articles/${a.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-paper-deep/60">
                <span className="min-w-0 flex-1 truncate font-semibold">{a.title}</span>
                <span className="flex items-center gap-3 text-sm text-ink-soft">
                  <StatusBadge status={a.status} />
                  {formatDate(a.updated_at)}
                </span>
              </Link>
            </li>
          ))}
          {!recent.data?.length && <li className="px-5 py-6 text-ink-soft">இன்னும் கட்டுரைகள் இல்லை.</li>}
        </ul>
      </section>
    </div>
  );
}
