"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { saveSiteSettings } from "@/app/admin/actions";
import type { SocialPlatform } from "@/config/site";
import type { SiteSettings } from "@/lib/site-settings";

const socialFields: { key: SocialPlatform; name: string }[] = [
  { key: "facebook", name: "Facebook" },
  { key: "youtube", name: "YouTube" },
  { key: "instagram", name: "Instagram" },
  { key: "x", name: "X (Twitter)" },
];

const field = "mt-1.5 w-full rounded-lg border border-rule bg-card px-3 py-2 focus:border-ink";
const label = "text-sm font-semibold";
const section = "rounded-2xl border border-rule bg-card/60 p-5 sm:p-6";

export function SettingsForm({ initial, defaults, updatedAt }: { initial: SiteSettings; defaults: SiteSettings; updatedAt: string | null }) {
  const [form, setForm] = useState<SiteSettings>(initial);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setMessage(null);
  };

  const setNav = (i: number, key: "label" | "href", value: string) =>
    set("nav", form.nav.map((n, j) => (j === i ? { ...n, [key]: value } : n)));
  const moveNav = (i: number, d: -1 | 1) => {
    const nav = [...form.nav];
    [nav[i], nav[i + d]] = [nav[i + d], nav[i]];
    set("nav", nav);
  };

  const save = () =>
    startTransition(async () => {
      const res = await saveSiteSettings(form);
      setMessage(res.ok ? { ok: true, text: "சேமிக்கப்பட்டது. தளத்தில் உடனே தெரியும்." } : { ok: false, text: res.error });
    });

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {/* Announcement */}
      <section className={section}>
        <h2 className="headline text-xl">அறிவிப்புப் பட்டை</h2>
        <p className="mt-1 text-sm text-ink-soft">தளத்தின் மேலே ஒரு வண்ணப் பட்டையில் தெரியும். முக்கியச் செய்தி, நேரலை, நிகழ்ச்சி அறிவிப்புக்குப் பயன்படுத்துங்கள்.</p>
        <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={form.announcement.enabled}
            onChange={(e) => set("announcement", { ...form.announcement, enabled: e.target.checked })}
            className="size-4 accent-[var(--color-tea)]"
          />
          அறிவிப்பைக் காட்டு
        </label>
        <div className="mt-3 grid gap-4 sm:grid-cols-[2fr_1fr]">
          <label className="block">
            <span className={label}>அறிவிப்பு உரை</span>
            <input value={form.announcement.text} maxLength={160} onChange={(e) => set("announcement", { ...form.announcement, text: e.target.value })} className={field} placeholder="எ.கா. இன்று இரவு 8 மணிக்கு நேரலை விவாதம்" />
          </label>
          <label className="block">
            <span className={label}>இணைப்பு (விருப்பம்)</span>
            <input value={form.announcement.href} onChange={(e) => set("announcement", { ...form.announcement, href: e.target.value })} className={field} placeholder="/articles/... அல்லது https://" />
          </label>
        </div>
      </section>

      {/* Identity */}
      <section className={section}>
        <h2 className="headline text-xl">இதழ் விவரங்கள்</h2>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className={label}>Tagline (தலைப்பு வாசகம்)</span>
            <input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} className={field} placeholder={defaults.tagline} />
          </label>
          <label className="block">
            <span className={label}>தள விளக்கம் (Google, பகிர்வுகளில் தெரியும்)</span>
            <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} className={field} placeholder={defaults.description} />
          </label>
          <label className="block">
            <span className={label}>தொடர்பு மின்னஞ்சல்</span>
            <input type="email" value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} className={field} placeholder={defaults.contactEmail} />
          </label>
        </div>
      </section>

      {/* Social */}
      <section className={section}>
        <h2 className="headline text-xl">சமூக ஊடகக் கணக்குகள்</h2>
        <p className="mt-1 text-sm text-ink-soft">காலியாக விட்டால் &quot;கணக்கு விரைவில்&quot; என்று காட்டும்.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {socialFields.map(({ key, name }) => (
            <label key={key} className="block">
              <span className={label}>{name}</span>
              <input type="url" value={form.social[key]} onChange={(e) => set("social", { ...form.social, [key]: e.target.value })} className={field} placeholder="https://" />
            </label>
          ))}
        </div>
      </section>

      {/* Navigation */}
      <section className={section}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="headline text-xl">முதன்மை மெனு</h2>
          <button type="button" onClick={() => set("nav", defaults.nav)} className="text-sm font-semibold text-tea hover:underline">
            இயல்புநிலைக்குத் திருப்பு
          </button>
        </div>
        <ol className="mt-4 space-y-2">
          {form.nav.map((n, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 rounded-lg bg-paper-deep/60 p-2.5 sm:flex-nowrap">
              <span className="w-6 text-center text-sm font-bold text-ink-soft">{i + 1}</span>
              <input aria-label="மெனு பெயர்" value={n.label} onChange={(e) => setNav(i, "label", e.target.value)} className="min-w-0 flex-1 rounded-md border border-rule bg-card px-2.5 py-1.5" placeholder="பெயர்" />
              <input aria-label="இணைப்பு" value={n.href} onChange={(e) => setNav(i, "href", e.target.value)} className="min-w-0 flex-1 rounded-md border border-rule bg-card px-2.5 py-1.5 font-mono text-sm" placeholder="/category/..." />
              <div className="flex gap-1">
                <button type="button" aria-label="மேலே" disabled={i === 0} onClick={() => moveNav(i, -1)} className="grid size-8 place-items-center rounded-md border border-rule hover:border-ink disabled:opacity-30">
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button type="button" aria-label="கீழே" disabled={i === form.nav.length - 1} onClick={() => moveNav(i, 1)} className="grid size-8 place-items-center rounded-md border border-rule hover:border-ink disabled:opacity-30">
                  <ArrowDown className="size-4" aria-hidden />
                </button>
                <button type="button" aria-label="நீக்கு" disabled={form.nav.length <= 1} onClick={() => set("nav", form.nav.filter((_, j) => j !== i))} className="grid size-8 place-items-center rounded-md border border-rule text-opinion hover:border-opinion disabled:opacity-30">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => set("nav", [...form.nav, { label: "", href: "/" }])} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-rule px-3.5 py-1.5 text-sm font-semibold hover:border-ink">
          <Plus className="size-4" aria-hidden /> மெனு உருப்படி சேர்
        </button>
      </section>

      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-4 border-t border-rule bg-paper/95 px-1 py-4 backdrop-blur">
        <button type="submit" disabled={pending} className="rounded-full bg-tea px-6 py-2.5 font-semibold text-on-night hover:opacity-90 disabled:opacity-60">
          {pending ? "சேமிக்கிறது…" : "அமைப்புகளைச் சேமி"}
        </button>
        {message && (
          <p role="status" className={`text-sm font-semibold ${message.ok ? "text-tea" : "text-opinion"}`}>
            {message.text}
          </p>
        )}
        {!message && updatedAt && <p className="text-sm text-ink-soft">கடைசியாக மாற்றியது: {new Date(updatedAt).toLocaleString("ta-IN")}</p>}
      </div>
    </form>
  );
}
