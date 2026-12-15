import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { NumbersForm } from "@/components/admin/NumbersForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "எண்கள்" };

export default async function AdminNumbers() {
  const supabase = await createClient();
  const [{ data: rows, error }, { data: articles }] = await Promise.all([
    supabase.from("week_numbers").select("*").order("sort_order").order("created_at"),
    supabase.from("articles").select("slug, title, published_at").in("status", ["published", "archived"]).order("published_at", { ascending: false }).limit(200),
  ]);

  return (
    <div className="max-w-4xl">
      <AdminPageHeader title="இந்த வாரம் எண்களில்" back={{ href: "/admin", label: "டாஷ்போர்டு" }} crumbs={[{ label: "எண்கள்" }]} liveHref="/" />
      <p className="mb-5 text-ink-soft">முகப்புப் பக்கத்தில் தெரியும் எண் அட்டைகள். ஒவ்வொன்றும் ஒரு கட்டுரைக்கு இணைக்கும். 4 எண்கள் சிறப்பாகத் தெரியும்.</p>
      {error && (
        <p className="mb-5 rounded-lg border border-opinion/40 bg-card p-4 text-sm">
          எண்களைப் படிக்க முடியவில்லை ({error.message}). <code>supabase/migrations/20261215091000_week_numbers.sql</code> இயக்கப்பட்டதா எனச் சரிபாருங்கள்.
        </p>
      )}
      <NumbersForm
        initial={(rows ?? []).map((r) => ({
          value: Number(r.value),
          decimals: r.decimals,
          prefix: r.prefix,
          suffix: r.suffix,
          label: r.label,
          articleSlug: r.article_slug,
        }))}
        articles={(articles ?? []).map((a) => ({ slug: a.slug, title: a.title }))}
      />
    </div>
  );
}
