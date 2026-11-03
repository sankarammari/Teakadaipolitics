"use client";

import { AlertCircle, CheckCircle2, ChevronDown, ExternalLink, FileText, Pencil, PlaySquare, Plus, Save, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveCategory, type CategoryInput } from "@/app/admin/actions";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "./StatusBadge";

type ArticleRef = { id: string; slug: string; title: string; status: "draft" | "published" | "archived"; date: string };
type VideoRef = { id: string; slug: string; title: string; isPublished: boolean; date: string };
export type CategoryWithCounts = CategoryInput & { articles: ArticleRef[]; videos: VideoRef[] };

const PREVIEW = 5;

/** "2 வெளியானவை · 3 காப்பகம்": the public category page lists only the published ones. */
function ArticleBreakdown({ articles }: { articles: ArticleRef[] }) {
  const n = (s: ArticleRef["status"]) => articles.filter((a) => a.status === s).length;
  const parts = [
    { count: n("published"), label: "வெளியானவை", cls: "text-analysis" },
    { count: n("archived"), label: "காப்பகம்", cls: "text-ink-soft" },
    { count: n("draft"), label: "வரைவு", cls: "text-tea" },
  ].filter((p) => p.count > 0);
  if (parts.length < 2) return null;
  return (
    <span className="basis-full text-xs font-semibold sm:order-last">
      {parts.map((p, i) => (
        <span key={p.label} className={p.cls}>
          {i > 0 && <span className="text-ink-soft"> · </span>}
          {p.count} {p.label}
        </span>
      ))}
    </span>
  );
}

function ContentPanel({ cat, tab, setTab }: { cat: CategoryWithCounts; tab: "articles" | "videos"; setTab: (t: "articles" | "videos") => void }) {
  const isArticles = tab === "articles";
  const items = isArticles
    ? cat.articles.map((a) => ({
        id: a.id,
        title: a.title,
        date: a.date,
        badge: <StatusBadge status={a.status} />,
        href: `/admin/articles/${a.id}?from=categories`,
        live: a.status !== "draft" && cat.isActive ? `/articles/${a.slug}` : null,
      }))
    : cat.videos.map((v) => ({
        id: v.id,
        title: v.title,
        date: v.date,
        badge: <StatusPill active={v.isPublished} />,
        href: `/admin/videos/${v.id}?from=categories`,
        live: v.isPublished && cat.isActive ? `/videos/${v.slug}` : null,
      }));
  const actionCls =
    "inline-flex items-center gap-1 rounded-full border border-rule bg-card px-2.5 py-1 text-xs font-semibold hover:border-ink";
  const tabCls = "rounded-full px-3 py-1 text-xs font-bold aria-selected:bg-night aria-selected:text-on-night text-ink-soft hover:text-ink";

  return (
    <div className="mt-3 rounded-xl bg-paper p-3">
      <div role="tablist" className="flex gap-1">
        <button type="button" role="tab" aria-selected={isArticles} onClick={() => setTab("articles")} className={tabCls}>
          கட்டுரைகள் ({cat.articles.length})
        </button>
        <button type="button" role="tab" aria-selected={!isArticles} onClick={() => setTab("videos")} className={tabCls}>
          வீடியோக்கள் ({cat.videos.length})
        </button>
      </div>

      <ul className="mt-2 divide-y divide-rule">
        {items.slice(0, PREVIEW).map((it) => (
          <li key={it.id} className="py-2.5">
            <div className="flex items-start justify-between gap-3">
              <Link href={it.href} className="line-clamp-2 min-w-0 text-sm font-semibold leading-snug hover:text-tea hover:underline">
                {it.title}
              </Link>
              <span className="shrink-0">{it.badge}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="mr-auto text-xs text-ink-soft">{formatDate(it.date)}</span>
              <Link href={it.href} className={`${actionCls} hover:bg-night hover:text-on-night`}>
                <Pencil className="size-3" aria-hidden /> திருத்து
              </Link>
              {it.live && (
                <a href={it.live} target="_blank" rel="noopener noreferrer" className={actionCls}>
                  <ExternalLink className="size-3" aria-hidden /> பார்
                </a>
              )}
            </div>
          </li>
        ))}
        {!items.length && <li className="py-3 text-center text-sm text-ink-soft">இந்தப் பிரிவில் இன்னும் எதுவும் இல்லை.</li>}
      </ul>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-2.5">
        <Link
          href={isArticles ? `/admin/articles/new?category=${cat.id}` : `/admin/videos/new?category=${cat.id}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-tea px-3.5 py-1.5 text-sm font-semibold text-on-night hover:opacity-90"
        >
          <Plus className="size-3.5" aria-hidden /> {isArticles ? "கட்டுரை சேர்" : "வீடியோ சேர்"}
        </Link>
        {isArticles && cat.articles.length > PREVIEW && (
          <Link href={`/admin/articles?category=${cat.id}`} className="text-sm font-semibold text-ink-soft hover:text-ink hover:underline">
            அனைத்தையும் பார் ({cat.articles.length}) →
          </Link>
        )}
        {!isArticles && cat.videos.length > PREVIEW && (
          <Link href="/admin/videos" className="text-sm font-semibold text-ink-soft hover:text-ink hover:underline">
            அனைத்தையும் பார் →
          </Link>
        )}
      </div>
    </div>
  );
}

type Msg = { ok: boolean; text: string } | null;

function StatusPill({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
        active ? "bg-analysis/15 text-analysis" : "bg-ink-soft/15 text-ink-soft"
      }`}
    >
      <span className={`size-1.5 rounded-full ${active ? "bg-analysis" : "bg-ink-soft"}`} aria-hidden />
      {active ? "செயலில்" : "மறைவு"}
    </span>
  );
}

function Feedback({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p role="status" className={`flex items-center gap-1.5 text-sm font-semibold ${msg.ok ? "text-analysis" : "text-opinion"}`}>
      {msg.ok ? <CheckCircle2 className="size-4 shrink-0" aria-hidden /> : <AlertCircle className="size-4 shrink-0" aria-hidden />}
      {msg.text}
    </p>
  );
}

function CategoryEditor({
  initial,
  isNew,
  onDone,
}: {
  initial: CategoryInput;
  isNew?: boolean;
  onDone: (saved: boolean) => void;
}) {
  const router = useRouter();
  const [c, setC] = useState(initial);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof CategoryInput>(k: K, v: CategoryInput[K]) => setC((x) => ({ ...x, [k]: v }));
  const idp = initial.id ?? "new";

  const save = () =>
    start(async () => {
      const r = await saveCategory(c);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      router.refresh();
      onDone(true);
    });

  const field = "mt-1.5 w-full rounded-lg border border-rule bg-paper px-3 py-2 text-[0.95rem] focus:border-ink";
  const label = "text-xs font-bold uppercase tracking-wide text-ink-soft";

  return (
    <form
      onSubmit={(e) => (e.preventDefault(), save())}
      className={`flex flex-col gap-4 rounded-2xl border-2 bg-card p-5 shadow-sm ${isNew ? "border-dashed border-tea" : "border-ink"}`}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-bold">{isNew ? "புதிய பிரிவு" : "பிரிவைத் திருத்து"}</h3>
        <button type="button" onClick={() => onDone(false)} aria-label="ரத்து" className="grid size-8 place-items-center rounded-full hover:bg-paper-deep">
          <X className="size-4" aria-hidden />
        </button>
      </div>

      <div>
        <label htmlFor={`name-${idp}`} className={label}>பெயர்</label>
        <input id={`name-${idp}`} required autoFocus value={c.name} onChange={(e) => set("name", e.target.value)} className={field} />
      </div>

      <div>
        <label htmlFor={`slug-${idp}`} className={label}>இணைப்பு (slug)</label>
        <div className="mt-1.5 flex items-center rounded-lg border border-rule bg-paper focus-within:border-ink">
          <span className="pl-3 text-sm text-ink-soft">/category/</span>
          <input
            id={`slug-${idp}`}
            required
            value={c.slug}
            onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
            className="w-full rounded-lg bg-transparent py-2 pr-3 font-mono text-sm outline-none"
          />
        </div>
        {!isNew && c.slug !== initial.slug && (
          <p className="mt-1 text-xs font-semibold text-opinion">கவனம்: slug மாறினால் பழைய இணைப்புகள் வேலை செய்யாது.</p>
        )}
      </div>

      <div>
        <label htmlFor={`desc-${idp}`} className={label}>விளக்கம்</label>
        <textarea id={`desc-${idp}`} rows={3} value={c.description} onChange={(e) => set("description", e.target.value)} className={`${field} resize-y leading-relaxed`} />
      </div>

      <div className="flex flex-wrap items-end gap-5">
        <div className="w-24">
          <label htmlFor={`order-${idp}`} className={label}>வரிசை</label>
          <input id={`order-${idp}`} type="number" min={0} value={c.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} className={field} />
        </div>
        <label className="flex cursor-pointer items-center gap-3 pb-2 text-sm font-semibold">
          <span className="relative inline-flex">
            <input type="checkbox" checked={c.isActive} onChange={(e) => set("isActive", e.target.checked)} className="peer sr-only" />
            <span className="h-6 w-11 rounded-full bg-ink-soft/30 transition-colors peer-checked:bg-analysis peer-focus-visible:ring-2 peer-focus-visible:ring-ink" />
            <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
          </span>
          தளத்தில் காட்டு
        </label>
      </div>

      <Feedback msg={msg} />

      <div className="flex gap-2 border-t border-rule pt-4">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-night px-5 py-2 text-sm font-semibold text-on-night hover:bg-night/85 disabled:opacity-60"
        >
          {isNew ? <Plus className="size-4" aria-hidden /> : <Save className="size-4" aria-hidden />}
          {pending ? "சேமிக்கிறது…" : isNew ? "சேர்" : "சேமி"}
        </button>
        <button type="button" onClick={() => onDone(false)} className="rounded-full px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-paper-deep hover:text-ink">
          ரத்து
        </button>
      </div>
    </form>
  );
}

function CategoryCard({ cat, onEdit, flash }: { cat: CategoryWithCounts; onEdit: () => void; flash: boolean }) {
  const [open, setOpen] = useState<"articles" | "videos" | null>(null);
  const toggle = (t: "articles" | "videos") => setOpen((o) => (o === t ? null : t));
  const countCls =
    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 -mx-1 hover:bg-paper-deep aria-expanded:bg-paper-deep aria-expanded:text-ink";
  return (
    <article
      className={`group flex flex-col rounded-2xl border bg-card p-5 transition-shadow hover:shadow-md ${
        flash ? "border-analysis ring-2 ring-analysis/30" : "border-rule"
      } ${cat.isActive ? "" : "opacity-75"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-full bg-paper-deep text-xs font-bold text-ink-soft" title="வரிசை">
            {cat.sortOrder}
          </span>
          <StatusPill active={cat.isActive} />
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1 text-sm font-semibold hover:border-ink hover:bg-night hover:text-on-night"
        >
          <Pencil className="size-3.5" aria-hidden /> திருத்து
        </button>
      </div>

      <h3 className="headline mt-4 text-[1.35rem] leading-snug">{cat.name}</h3>
      <a
        href={`/category/${cat.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-flex w-fit items-center gap-1 font-mono text-xs text-ink-soft hover:text-tea hover:underline"
      >
        /category/{cat.slug} <ExternalLink className="size-3" aria-hidden />
      </a>

      <p className="mt-3 line-clamp-3 flex-1 text-[0.92rem] leading-relaxed text-ink-soft">
        {cat.description || <span className="italic">விளக்கம் இல்லை</span>}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-rule pt-3 text-sm">
        <button type="button" aria-expanded={open === "articles"} onClick={() => toggle("articles")} className={countCls}>
          <FileText className="size-4 text-tea" aria-hidden />
          <strong>{cat.articles.length}</strong> <span className="text-ink-soft">கட்டுரைகள்</span>
        </button>
        <ArticleBreakdown articles={cat.articles} />
        <button type="button" aria-expanded={open === "videos"} onClick={() => toggle("videos")} className={countCls}>
          <PlaySquare className="size-4 text-tea" aria-hidden />
          <strong>{cat.videos.length}</strong> <span className="text-ink-soft">வீடியோக்கள்</span>
        </button>
        <ChevronDown
          className={`ml-auto size-4 text-ink-soft transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </div>
      {open && <ContentPanel cat={cat} tab={open} setTab={setOpen} />}
    </article>
  );
}

export function CategoryManager({ categories }: { categories: CategoryWithCounts[] }) {
  const [editing, setEditing] = useState<string | null>(null); // category id or "new"
  const [flashId, setFlashId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Msg>(null);
  const next = Math.max(0, ...categories.map((c) => c.sortOrder)) + 1;
  const activeCount = categories.filter((c) => c.isActive).length;

  const done = (id: string | null, saved: boolean, isNew = false) => {
    setEditing(null);
    if (!saved) return;
    setNotice({ ok: true, text: isNew ? "புதிய பிரிவு சேர்க்கப்பட்டது." : "மாற்றங்கள் சேமிக்கப்பட்டன." });
    setFlashId(id);
    window.setTimeout(() => {
      setFlashId(null);
      setNotice(null);
    }, 3000);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="headline text-[2rem]">பிரிவுகள்</h1>
          <p className="mt-1 text-ink-soft">
            {categories.length} பிரிவுகள் · {activeCount} செயலில் · மறைவில் உள்ளவை தளத்தில் காட்டப்படாது
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          disabled={editing === "new"}
          className="inline-flex items-center gap-2 rounded-full bg-tea px-5 py-2.5 font-semibold text-on-night hover:opacity-90 disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden /> புதிய பிரிவு
        </button>
      </div>

      <div className="mt-3 min-h-6">
        <Feedback msg={notice} />
      </div>

      <div className="mt-3 grid items-start gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {editing === "new" && (
          <CategoryEditor
            isNew
            initial={{ name: "", slug: "", description: "", sortOrder: next, isActive: true }}
            onDone={(saved) => done(null, saved, true)}
          />
        )}
        {categories.map((c) =>
          editing === c.id ? (
            <CategoryEditor
              key={c.id}
              initial={{ id: c.id, name: c.name, slug: c.slug, description: c.description, sortOrder: c.sortOrder, isActive: c.isActive }}
              onDone={(saved) => done(c.id!, saved)}
            />
          ) : (
            <CategoryCard key={c.id} cat={c} flash={flashId === c.id} onEdit={() => setEditing(c.id!)} />
          ),
        )}
      </div>
    </div>
  );
}
