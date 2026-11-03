import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { serializeArticleBody } from "@/lib/markdown";
import { createClient, getStaff } from "@/lib/supabase/server";
import type { ContentBlock, SourceLink } from "@/types";

export const metadata = { title: "கட்டுரையைத் திருத்து" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function EditArticlePage({ params, searchParams }: Props) {
  const { id } = await params;
  const { from } = await searchParams;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: article }, { data: categories }, { staff }] = await Promise.all([
    supabase.from("articles").select("*, article_tags(tags(name))").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id, name").order("sort_order"),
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
        initial={{
          id: article.id,
          slug: article.slug,
          title: article.title,
          excerpt: article.excerpt,
          body: serializeArticleBody((article.content ?? []) as unknown as ContentBlock[]),
          contentType: article.content_type,
          categoryId: article.category_id,
          status: article.status,
          isFeatured: article.is_featured,
          trendingScore: article.trending_score,
          publishedAt: article.published_at,
          coverImage: article.cover_image ?? "",
          coverAlt: article.cover_alt,
          seoTitle: article.seo_title ?? "",
          seoDescription: article.seo_description ?? "",
          sources: (article.sources ?? []) as unknown as SourceLink[],
          tags: (article.article_tags ?? []).map((t) => t.tags?.name).filter((n): n is string => Boolean(n)),
        }}
      />
    </div>
  );
}
