import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { defaultSiteSettings, normalizeSettings } from "@/lib/site-settings";
import { createClient, getStaff } from "@/lib/supabase/server";

export const metadata = { title: "தள அமைப்புகள்" };

export default async function AdminSettings() {
  const { staff } = await getStaff();
  const header = <AdminPageHeader title="தள அமைப்புகள்" back={{ href: "/admin", label: "டாஷ்போர்டு" }} crumbs={[{ label: "தள அமைப்புகள்" }]} liveHref="/" />;

  if (staff?.role !== "admin") {
    return (
      <div className="max-w-3xl">
        {header}
        <p className="rounded-lg border border-rule bg-card p-5 text-ink-soft">தள அமைப்புகளை admin மட்டுமே மாற்ற முடியும்.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from("site_settings").select("settings, updated_at").eq("id", 1).maybeSingle();

  return (
    <div className="max-w-4xl">
      {header}
      {error && (
        <p className="mb-5 rounded-lg border border-opinion/40 bg-card p-4 text-sm">
          அமைப்புகளைப் படிக்க முடியவில்லை ({error.message}). <code>supabase/migrations/20261215090000_site_settings.sql</code> இயக்கப்பட்டதா எனச்
          சரிபாருங்கள். கீழே இயல்புநிலை மதிப்புகள் காட்டப்படுகின்றன.
        </p>
      )}
      <SettingsForm initial={data ? normalizeSettings(data.settings) : defaultSiteSettings} defaults={defaultSiteSettings} updatedAt={data?.updated_at ?? null} />
    </div>
  );
}
