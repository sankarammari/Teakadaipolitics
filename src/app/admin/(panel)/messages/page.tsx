import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { MessageList } from "@/components/admin/MessageList";
import { createClient, getStaff } from "@/lib/supabase/server";

export const metadata = { title: "செய்திகள் (Inbox)" };

const tabs = [
  { key: "new", label: "புதியவை" },
  { key: "read", label: "படித்தவை" },
  { key: "archived", label: "காப்பகம்" },
] as const;

type Tab = (typeof tabs)[number]["key"];

export default async function AdminMessages({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: raw } = await searchParams;
  const tab: Tab = tabs.some((t) => t.key === raw) ? (raw as Tab) : "new";
  const { staff } = await getStaff();
  const supabase = await createClient();

  const [{ data, error }, ...counts] = await Promise.all([
    supabase.from("contact_messages").select("*").eq("status", tab).order("created_at", { ascending: false }).limit(200),
    ...tabs.map((t) => supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", t.key)),
  ]);

  return (
    <div className="max-w-5xl">
      <AdminPageHeader title="வாசகர் செய்திகள்" back={{ href: "/admin", label: "டாஷ்போர்டு" }} crumbs={[{ label: "செய்திகள்" }]} liveHref="/contact" />

      <nav aria-label="வகை" className="mb-5 inline-flex rounded-full border border-rule p-0.5 text-sm font-semibold">
        {tabs.map((t, i) => (
          <Link
            key={t.key}
            href={`/admin/messages?tab=${t.key}`}
            aria-current={t.key === tab ? "page" : undefined}
            className="rounded-full px-4 py-1.5 aria-[current=page]:bg-night aria-[current=page]:text-on-night"
          >
            {t.label} <span className="opacity-70">({counts[i].count ?? 0})</span>
          </Link>
        ))}
      </nav>

      {error ? (
        <p className="rounded-lg border border-opinion/40 bg-card p-4 text-sm">
          செய்திகளைப் படிக்க முடியவில்லை ({error.message}). <code>supabase/migrations/20261215092000_contact_messages.sql</code> இயக்கப்பட்டதா எனச் சரிபாருங்கள்.
        </p>
      ) : (
        <MessageList
          messages={(data ?? []).map((m) => ({ id: m.id, name: m.name, email: m.email, subject: m.subject, message: m.message, status: m.status, createdAt: m.created_at }))}
          canDelete={staff?.role === "admin"}
        />
      )}
    </div>
  );
}
