import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { VideoForm } from "@/components/admin/VideoForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "புதிய வீடியோ" };

type Props = { searchParams: Promise<{ category?: string }> };

export default async function NewVideoPage({ searchParams }: Props) {
  const { category = "" } = await searchParams;
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("id, name").order("sort_order");
  const categoryId = categories?.some((c) => c.id === category) ? category : "";
  const from = categoryId ? "categories" : "";
  const back = from === "categories" ? { href: "/admin/categories", label: "பிரிவுகளுக்குத் திரும்பு" } : { href: "/admin/videos", label: "வீடியோக்களுக்குத் திரும்பு" };
  const crumbs = from === "categories" ? [{ label: "பிரிவுகள்", href: "/admin/categories" }] : [{ label: "வீடியோக்கள்", href: "/admin/videos" }];
  return (
    <div>
      <AdminPageHeader title="புதிய வீடியோ" back={back} crumbs={[...crumbs, { label: "புதிய வீடியோ" }]} />
      <VideoForm
        canDelete={false}
        categories={categories ?? []}
        initial={{
          slug: "",
          title: "",
          description: "",
          youtubeVideoId: "",
          categoryId,
          thumbnail: "",
          durationLabel: "",
          isFeatured: false,
          isPublished: true,
          publishedAt: new Date().toISOString(),
        }}
      />
    </div>
  );
}
