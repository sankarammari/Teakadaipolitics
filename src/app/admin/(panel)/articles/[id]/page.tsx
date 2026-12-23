import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { rowToInput } from "@/lib/article-input";
import { createClient, getStaff } from "@/lib/supabase/server";

export const metadata = { title: "கட்டுரையைத் திருத்து" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function EditArticlePage({ params, searchParams }: Props) {
  const { id } = await params;
  const { from } = await searchParams;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: article }, { data: categories }, { data: others }, { staff }] = await Promise.all([
    supabase.from("articles").select("*, article_tags(tags(name))").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id, name").order("sort_order"),
    supabase.from("articles").select("id, title").in("status", ["published", "archived"]).neq("id", id).order("published_at", { ascending: false }).limit(500),
    getStaff(),
  ]);
  if (!article) notFound();
  const back = from === "categories" ? { href: "/admin/categories", label: "பிரிவுகளுக்குத் திரும்பு" } : { href: "/admin/articles", label: "கட்டுரைகளுக்குத் திரும்பு" };
  const crumbs = from === "categories" ? [{ label: "பிரிவுகள்", href: "/admin/categories" }] : [{ label: "கட்டுரைகள்", href: "/admin/articles" }];

  return (
    <div className="max-w-7xl">
      <AdminPageHeader
        title="கட்டுரையைத் திருத்து"
        back={back}
        crumbs={[...crumbs, { label: article.title }]}
        liveHref={article.status === "draft" ? null : `/articles/${article.slug}`}
      />
      <ArticleForm
        canDelete={staff?.role === "admin"}
        categories={categories ?? []}
        otherArticles={others ?? []}
        initial={rowToInput(article, (article.article_tags ?? []).map((t) => t.tags?.name).filter((n): n is string => Boolean(n)))}
      />
    </div>
  );
}
