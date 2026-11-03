import { FilePlus2, Search, Star } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "கட்டுரைகள்" };

const STATUSES = [
  { value: "", label: "அனைத்தும்" },
  { value: "published", label: "வெளியானவை" },
  { value: "draft", label: "வரைவுகள்" },
  { value: "archived", label: "காப்பகம்" },
] as const;

type Props = { searchParams: Promise<{ q?: string; status?: string; category?: string }> };

export default async function AdminArticles({ searchParams }: Props) {
  const { q = "", status = "", category = "" } = await searchParams;
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("id, name").order("sort_order");

  let query = supabase
    .from("articles")
    .select("id, title, slug, status, is_featured, published_at, updated_at, categories(name)")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (status === "published" || status === "draft" || status === "archived") query = query.eq("status", status);
  if (categories?.some((c) => c.id === category)) query = query.eq("category_id", category);
  if (q.trim()) query = query.ilike("title", `%${q.trim().replace(/[%_]/g, "")}%`);
  const { data: articles, error } = await query;

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="headline text-[2rem]">கட்டுரைகள்</h1>
        <Link href="/admin/articles/new" className="inline-flex items-center gap-2 rounded-full bg-tea px-5 py-2.5 font-semibold text-on-night hover:opacity-90">
          <FilePlus2 className="size-4" aria-hidden /> புதிய கட்டுரை
        </Link>
      </div>

      <form className="mt-6 flex flex-wrap items-center gap-3" role="search">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <label htmlFor="q" className="sr-only">தலைப்பில் தேடு</label>
          <input id="q" name="q" defaultValue={q} placeholder="தலைப்பில் தேடு" className="w-full rounded-lg border border-rule bg-card py-2 pl-9 pr-3 focus:border-ink" />
        </div>
        <label htmlFor="status" className="sr-only">நிலை</label>
        <select id="status" name="status" defaultValue={status} className="rounded-lg border border-rule bg-card px-3 py-2">
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <label htmlFor="category" className="sr-only">பிரிவு</label>
        <select id="category" name="category" defaultValue={category} className="rounded-lg border border-rule bg-card px-3 py-2">
          <option value="">எல்லாப் பிரிவுகளும்</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button className="rounded-full border-2 border-ink px-4 py-1.5 font-semibold hover:bg-night hover:text-on-night">தேடு</button>
      </form>

      {error && <p className="mt-4 text-opinion">ஏற்ற முடியவில்லை: {error.message}</p>}

      <div className="mt-5 overflow-x-auto rounded-xl border border-rule bg-card">
        <table className="w-full min-w-[42rem] text-left text-sm">
          <thead className="border-b border-rule text-ink-soft">
            <tr>
              <th className="px-4 py-3 font-semibold">தலைப்பு</th>
              <th className="px-4 py-3 font-semibold">பிரிவு</th>
              <th className="px-4 py-3 font-semibold">நிலை</th>
              <th className="px-4 py-3 font-semibold">வெளியீடு</th>
              <th className="px-4 py-3 font-semibold">மாற்றியது</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {(articles ?? []).map((a) => (
              <tr key={a.id} className="hover:bg-paper-deep/60">
                <td className="max-w-md px-4 py-3">
                  <Link href={`/admin/articles/${a.id}`} className="font-semibold hover:text-tea hover:underline">
                    {a.is_featured && <Star className="mr-1 inline size-3.5 fill-tea text-tea" aria-label="சிறப்பு" />}
                    {a.title}
                  </Link>
                  <span className="block truncate text-xs text-ink-soft">/{a.slug}</span>
                </td>
                <td className="px-4 py-3 text-ink-soft">{a.categories?.name}</td>
                <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{a.published_at ? formatDate(a.published_at) : "—"}</td>
                <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{formatDate(a.updated_at)}</td>
              </tr>
            ))}
            {!articles?.length && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-ink-soft">கட்டுரைகள் இல்லை.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
