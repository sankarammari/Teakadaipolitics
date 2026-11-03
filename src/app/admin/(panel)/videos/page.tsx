import { Plus } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "வீடியோக்கள்" };

export default async function AdminVideos() {
  const supabase = await createClient();
  const { data: videos } = await supabase
    .from("videos")
    .select("id, title, slug, youtube_video_id, is_published, is_featured, published_at, categories(name)")
    .order("published_at", { ascending: false });

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="headline text-[2rem]">வீடியோக்கள்</h1>
        <Link href="/admin/videos/new" className="inline-flex items-center gap-2 rounded-full bg-tea px-5 py-2.5 font-semibold text-on-night hover:opacity-90">
          <Plus className="size-4" aria-hidden /> புதிய வீடியோ
        </Link>
      </div>
      <ul className="mt-6 divide-y divide-rule rounded-xl border border-rule bg-card">
        {(videos ?? []).map((v) => (
          <li key={v.id}>
            <Link href={`/admin/videos/${v.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-paper-deep/60">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{v.title}</span>
                <span className="text-xs text-ink-soft">{v.categories?.name} · {formatDate(v.published_at)}</span>
              </span>
              <span className="flex gap-2 text-xs font-bold">
                {!v.youtube_video_id && <span className="rounded-full bg-amber/20 px-2.5 py-0.5 text-tea">விரைவில்</span>}
                <span className={`rounded-full px-2.5 py-0.5 ${v.is_published ? "bg-analysis/15 text-analysis" : "bg-ink-soft/15 text-ink-soft"}`}>
                  {v.is_published ? "தளத்தில்" : "மறைவு"}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {!videos?.length && <li className="px-5 py-8 text-center text-ink-soft">வீடியோக்கள் இல்லை.</li>}
      </ul>
    </div>
  );
}
