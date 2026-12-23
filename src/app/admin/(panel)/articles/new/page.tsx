import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { emptyArticle } from "@/lib/article-input";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "புதிய கட்டுரை" };

type Props = { searchParams: Promise<{ category?: string }> };

export default async function NewArticlePage({ searchParams }: Props) {
  const { category = "" } = await searchParams;
  const supabase = await createClient();
  const [{ data: categories }, { data: others }] = await Promise.all([
    supabase.from("categories").select("id, name").order("sort_order"),
    supabase.from("articles").select("id, title").in("status", ["published", "archived"]).order("published_at", { ascending: false }).limit(500),
  ]);
  // Pre-select the category when coming from the categories page
  const categoryId = categories?.some((c) => c.id === category) ? category : "";
  const from = categoryId ? "categories" : "";
  const back = from === "categories" ? { href: "/admin/categories", label: "பிரிவுகளுக்குத் திரும்பு" } : { href: "/admin/articles", label: "கட்டுரைகளுக்குத் திரும்பு" };
  const crumbs = from === "categories" ? [{ label: "பிரிவுகள்", href: "/admin/categories" }] : [{ label: "கட்டுரைகள்", href: "/admin/articles" }];

  return (
    <div className="max-w-7xl">
      <AdminPageHeader title="புதிய கட்டுரை" back={back} crumbs={[...crumbs, { label: "புதிய கட்டுரை" }]} />
      <ArticleForm
        canDelete={false}
        categories={categories ?? []}
        otherArticles={others ?? []}
        initial={emptyArticle(categoryId)}
      />
    </div>
  );
}
