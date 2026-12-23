import { FilePlus2, Search } from "lucide-react";
import Link from "next/link";
import { ArticleTable } from "@/components/admin/ArticleTable";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "கட்டுரைகள்" };

const STATUSES = [
  { value: "", label: "அனைத்தும்" },
  { value: "published", label: "வெளியானவை" },
  { value: "draft", label: "வரைவுகள்" },
  { value: "archived", label: "காப்பகம்" },
] as const;

type Props = { searchParams: Promise<{ q?: string; status?: string; category?: string; sort?: string }> };

export default async function AdminArticles({ searchParams }: Props) {
  const { q = "", status = "", category = "", sort = "" } = await searchParams;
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
  // Views fail quietly: the counts are missing until the article_tools migration has run
  const [{ data: articles, error }, { data: totals }] = await Promise.all([query, supabase.rpc("article_view_totals")]);
  const views = new Map((totals ?? []).map((t) => [t.article_id, t]));
  const now = Date.now();
  const rows = (articles ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    status: a.status === "published" && a.published_at && Date.parse(a.published_at) > now ? ("scheduled" as const) : a.status,
    isFeatured: a.is_featured,
    category: a.categories?.name ?? "",
    published: a.published_at ? formatDate(a.published_at) : "—",
    updated: formatDate(a.updated_at),
    views: totals ? (views.get(a.id)?.total ?? 0) : null,
    weekViews: views.get(a.id)?.last_7_days ?? 0,
  }));
  if (sort === "views") rows.sort((a, b) => b.weekViews - a.weekViews || (b.views ?? 0) - (a.views ?? 0));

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
        <label htmlFor="sort" className="sr-only">வரிசை</label>
        <select id="sort" name="sort" defaultValue={sort} className="rounded-lg border border-rule bg-card px-3 py-2">
          <option value="">சமீபத்தில் மாற்றியவை</option>
          <option value="views">இந்த வாரம் அதிகம் படித்தவை</option>
        </select>
        <button className="rounded-full border-2 border-ink px-4 py-1.5 font-semibold hover:bg-night hover:text-on-night">தேடு</button>
      </form>

      {error && <p className="mt-4 text-opinion">ஏற்ற முடியவில்லை: {error.message}</p>}

      <ArticleTable rows={rows} />
    </div>
  );
}
