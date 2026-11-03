import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { VideoForm } from "@/components/admin/VideoForm";
import { createClient, getStaff } from "@/lib/supabase/server";

export const metadata = { title: "வீடியோவைத் திருத்து" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> };

export default async function EditVideoPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { from } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: v }, { data: categories }, { staff }] = await Promise.all([
    supabase.from("videos").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id, name").order("sort_order"),
    getStaff(),
  ]);
  if (!v) notFound();
  const back = from === "categories" ? { href: "/admin/categories", label: "பிரிவுகளுக்குத் திரும்பு" } : { href: "/admin/videos", label: "வீடியோக்களுக்குத் திரும்பு" };
  const crumbs = from === "categories" ? [{ label: "பிரிவுகள்", href: "/admin/categories" }] : [{ label: "வீடியோக்கள்", href: "/admin/videos" }];

  return (
    <div>
      <AdminPageHeader
        title="வீடியோவைத் திருத்து"
        back={back}
        crumbs={[...crumbs, { label: v.title }]}
        liveHref={v.is_published ? `/videos/${v.slug}` : null}
      />
      <VideoForm
        canDelete={staff?.role === "admin"}
        categories={categories ?? []}
        initial={{
          id: v.id,
          slug: v.slug,
          title: v.title,
          description: v.description,
          youtubeVideoId: v.youtube_video_id,
          categoryId: v.category_id,
          thumbnail: v.thumbnail ?? "",
          durationLabel: v.duration_label ?? "",
          isFeatured: v.is_featured,
          isPublished: v.is_published,
          publishedAt: v.published_at,
        }}
      />
    </div>
  );
}
