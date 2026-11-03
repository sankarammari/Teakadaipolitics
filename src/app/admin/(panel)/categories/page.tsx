import { CategoryManager } from "@/components/admin/CategoryManager";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "பிரிவுகள்" };

export default async function AdminCategories() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("*, articles(id, slug, title, status, published_at, updated_at), videos(id, slug, title, is_published, published_at)")
    .order("sort_order")
    .order("updated_at", { referencedTable: "articles", ascending: false })
    .order("published_at", { referencedTable: "videos", ascending: false });

  return (
    <div className="max-w-7xl">
      <CategoryManager
        categories={(data ?? []).map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description,
          sortOrder: c.sort_order,
          isActive: c.is_active,
          articles: c.articles.map((a) => ({ id: a.id, slug: a.slug, title: a.title, status: a.status, date: a.published_at ?? a.updated_at })),
          videos: c.videos.map((v) => ({ id: v.id, slug: v.slug, title: v.title, isPublished: v.is_published, date: v.published_at })),
        }))}
      />
    </div>
  );
}
