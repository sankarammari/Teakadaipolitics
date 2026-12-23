"use client";

import { AlertCircle, CheckCircle2, Circle, ExternalLink, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deleteArticle, saveArticle } from "@/app/admin/actions";
import { publishChecks, type ArticleInput } from "@/lib/article-input";
import type { SourceLink } from "@/types";
import { ArticlePreview } from "./ArticlePreview";
import { BlockEditor } from "./BlockEditor";
import { ImageDrop } from "./ImageDrop";
import { RevisionHistory } from "./RevisionHistory";

export interface CategoryOption {
  id: string;
  name: string;
}

interface Props {
  initial: ArticleInput;
  categories: CategoryOption[];
  /** For the "read next" picker */
  otherArticles: { id: string; title: string }[];
  canDelete: boolean;
}

/** ISO string <-> value for <input type="datetime-local"> in the browser's timezone */
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);
const splitTags = (text: string) => [...new Set(text.split(/[,،]/).map((t) => t.trim()).filter(Boolean))];
const shortTime = (iso: string) => new Date(iso).toLocaleString("ta-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** English words of the title, or the date and time for an all-Tamil title. */
const suggestSlug = (title: string) => {
  const words = title.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return words.join("").length >= 8 ? words.join("-").slice(0, 70) : `news-${toLocalInput(new Date().toISOString()).replace(/\D/g, "")}`;
};

type Backup = { at: string; form: ArticleInput };

/** updatedAt changes on every save, so it doesn't count as an edit. */
const contentKey = (form: ArticleInput) => JSON.stringify({ ...form, updatedAt: undefined });

export function ArticleForm({ initial, categories, otherArticles, canDelete }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<ArticleInput>(initial);
  const [tagsText, setTagsText] = useState(initial.tags.join(", "));
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  // What the server has; anything different is unsaved
  const [saved, setSaved] = useState(initial);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [backupChecked, setBackupChecked] = useState(false);
  const [backedUpAt, setBackedUpAt] = useState("");
  // Changing this reloads the block editor with form.content
  const [editorKey, setEditorKey] = useState(0);
  const leaving = useRef(false);

  const set = <K extends keyof ArticleInput>(key: K, value: ArticleInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const storageKey = `article-backup:${initial.id ?? "new"}`;
  const dirty = useMemo(() => contentKey(form) !== contentKey(saved), [form, saved]);
  const checks = useMemo(() => publishChecks(form), [form]);
  const blocked = checks.filter((c) => c.required && !c.ok);

  // ---- Auto-save: a copy in this browser, offered back after a crash or closed tab
  useEffect(() => {
    try {
      const found = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Backup | null;
      if (found && contentKey(found.form) !== contentKey(initial)) setBackup(found);
      else localStorage.removeItem(storageKey);
    } catch {
      // Storage blocked or unreadable: carry on without backups
    }
    setBackupChecked(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the page opens
  }, []);

  useEffect(() => {
    // While an older backup is waiting for an answer, don't write over it
    if (!dirty || !backupChecked || backup) return;
    const timer = setTimeout(() => {
      if (leaving.current) return;
      const at = new Date().toISOString();
      try {
        localStorage.setItem(storageKey, JSON.stringify({ at, form } satisfies Backup));
        setBackedUpAt(at);
      } catch {
        setBackedUpAt("");
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [form, dirty, backupChecked, backup, storageKey]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (!leaving.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const clearBackup = () => {
    try {
      localStorage.removeItem(storageKey);
    } catch {}
    setBackup(null);
    setBackedUpAt("");
  };

  const load = (next: ArticleInput) => {
    setForm(next);
    setTagsText(next.tags.join(", "));
    setEditorKey((k) => k + 1);
    setTab("write");
  };

  const submit = (status: ArticleInput["status"] = form.status) => {
    const payload: ArticleInput = { ...form, status };
    if (status === "published" && blocked.length) {
      return setMessage({ ok: false, text: `வெளியிட இவை தேவை: ${blocked.map((c) => c.label).join(", ")}.` });
    }
    setMessage(null);
    startTransition(async () => {
      let result;
      try {
        result = await saveArticle(payload);
      } catch {
        return setMessage({ ok: false, text: "சேமிக்க முடியவில்லை: இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயலுங்கள்." });
      }
      if (!result.ok) return setMessage({ ok: false, text: result.error });
      const now = { ...payload, id: result.id, updatedAt: result.updatedAt };
      setSaved(now);
      // Keep anything typed while the save was running
      setForm((f) => ({ ...f, status, id: result.id, updatedAt: result.updatedAt }));
      clearBackup();
      const scheduled = status === "published" && payload.publishedAt && Date.parse(payload.publishedAt) > Date.now();
      setMessage({ ok: true, text: scheduled ? "திட்டமிடப்பட்டது." : status === "published" ? "வெளியிடப்பட்டது." : "சேமிக்கப்பட்டது." });
      if (!payload.id && result.id) {
        leaving.current = true;
        router.replace(`/admin/articles/${result.id}`);
      } else router.refresh();
    });
  };

  const remove = () => {
    if (!form.id || !confirm("இந்தக் கட்டுரையை நிரந்தரமாக நீக்கவா? இதைத் திரும்பப் பெற முடியாது. (மறைக்க மட்டும் வேண்டுமானால் 'காப்பகம்' நிலையைப் பயன்படுத்துங்கள்.)")) return;
    startTransition(async () => {
      const result = await deleteArticle(form.id!);
      if (!result.ok) return setMessage({ ok: false, text: result.error });
      leaving.current = true;
      clearBackup();
      router.replace("/admin/articles");
    });
  };

  const setSource = (i: number, key: keyof SourceLink, value: string) =>
    set("sources", form.sources.map((s, j) => (j === i ? { ...s, [key]: value } : s)));

  const field = "mt-1.5 w-full rounded-lg border border-rule bg-card px-3 py-2 focus:border-ink";
  const label = "text-sm font-semibold";
  const card = "rounded-xl border border-rule bg-card p-4";

  return (
    <form onSubmit={(e) => e.preventDefault()} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      {/* Main column */}
      <div className="min-w-0 space-y-4">
        {backup && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-tea bg-tea-light px-4 py-3">
            <p className="min-w-0 flex-1 text-sm">
              <strong>சேமிக்காத மாற்றங்கள் உள்ளன</strong> ({shortTime(backup.at)}
              {backup.form.title ? `, “${backup.form.title.slice(0, 60)}”` : ""}).
              {initial.updatedAt && backup.form.updatedAt !== initial.updatedAt && " அதன்பிறகு இந்தக் கட்டுரை வேறு இடத்தில் மாற்றப்பட்டுள்ளது; மீட்டெடுத்தால் சரிபார்த்துச் சேமியுங்கள்."}
            </p>
            <button
              type="button"
              onClick={() => {
                load({ ...backup.form, id: initial.id, updatedAt: initial.updatedAt });
                setBackup(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-tea px-4 py-1.5 text-sm font-semibold text-on-night"
            >
              <RotateCcw className="size-4" aria-hidden /> மீட்டெடு
            </button>
            <button type="button" onClick={clearBackup} className="rounded-full border border-rule bg-card px-4 py-1.5 text-sm font-semibold hover:border-ink">
              வேண்டாம்
            </button>
          </div>
        )}

        <div>
          <label htmlFor="title" className={label}>தலைப்பு</label>
          <input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} className={`${field} headline text-xl`} />
        </div>
        <div>
          <label htmlFor="slug" className={label}>Slug (இணைய முகவரி)</label>
          <div className="mt-1.5 flex items-center rounded-lg border border-rule bg-card focus-within:border-ink">
            <span className="pl-3 text-sm text-ink-soft">/articles/</span>
            <input
              id="slug"
              value={form.slug}
              onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-"))}
              placeholder="chennai-rain-update"
              className="min-w-0 flex-1 bg-transparent px-1 py-2 outline-none"
            />
            {!form.slug && (
              <button type="button" onClick={() => set("slug", suggestSlug(form.title))} className="mr-2 rounded-full border border-rule px-3 py-0.5 text-sm font-semibold hover:border-ink">
                தானாக உருவாக்கு
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            {saved.status !== "draft" && form.slug !== saved.slug
              ? "கவனம்: ஏற்கெனவே பகிர்ந்த பழைய இணைப்புகள் வேலை செய்யாது."
              : "ஆங்கிலச் சிறிய எழுத்துகள், எண்கள், '-' மட்டும். வெளியிட்ட பிறகு மாற்ற வேண்டாம்."}
          </p>
        </div>
        <div>
          <label htmlFor="excerpt" className={label}>சுருக்கம்</label>
          <textarea id="excerpt" rows={2} value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="keyPoints" className={label}>சுருக்கமாக: முக்கியப் புள்ளிகள் (விருப்பம்)</label>
          <textarea
            id="keyPoints"
            rows={3}
            value={form.keyPoints.join("\n")}
            onChange={(e) => set("keyPoints", e.target.value ? e.target.value.split("\n") : [])}
            placeholder="ஒரு வரிக்கு ஒரு புள்ளி"
            className={field}
          />
        </div>

        <div>
          <div className="inline-flex rounded-full border border-rule bg-card p-0.5 text-sm font-semibold">
            {(["write", "preview"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
                className="rounded-full px-4 py-1.5 aria-pressed:bg-night aria-pressed:text-on-night"
              >
                {t === "write" ? "எழுது" : "முன்னோட்டம்"}
              </button>
            ))}
          </div>
          {/* Hidden, not removed, so the editor keeps its state behind the preview */}
          <div hidden={tab !== "write"}>
            <BlockEditor key={editorKey} initial={form.content} imageName={form.slug} onChange={(content) => set("content", content)} />
          </div>
          {tab === "preview" && <ArticlePreview article={form} />}
        </div>
      </div>

      {/* Side column */}
      <div className="space-y-4">
        <div className={card}>
          <div className="grid gap-3">
            <div>
              <label htmlFor="status" className={label}>நிலை</label>
              <select id="status" value={form.status} onChange={(e) => set("status", e.target.value as ArticleInput["status"])} className={field}>
                <option value="draft">வரைவு</option>
                <option value="published">வெளியிடு</option>
                <option value="archived">காப்பகம்</option>
              </select>
            </div>
            <div>
              <label htmlFor="publishedAt" className={label}>வெளியீட்டு நேரம்</label>
              <input
                id="publishedAt"
                type="datetime-local"
                value={toLocalInput(form.publishedAt)}
                onChange={(e) => set("publishedAt", fromLocalInput(e.target.value))}
                className={field}
              />
              <p className="mt-1 text-xs text-ink-soft">காலியாக விட்டால் வெளியிடும் நேரம். எதிர்கால நேரம் = திட்டமிட்ட வெளியீடு.</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} className="size-4 accent-[var(--color-tea)]" />
              சிறப்புக் கட்டுரை (முகப்பில் முதன்மை)
            </label>
            <BreakingField value={form.breakingUntil} onChange={(v) => set("breakingUntil", v)} />

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={pending}
                onClick={() => submit()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-ink px-4 py-2 font-semibold hover:bg-night hover:text-on-night disabled:opacity-60"
              >
                <Save className="size-4" aria-hidden /> {pending ? "சேமிக்கிறது…" : "சேமி"}
              </button>
              {form.status !== "published" && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => submit("published")}
                  className="flex-1 rounded-full bg-tea px-4 py-2 font-semibold text-on-night hover:opacity-90 disabled:opacity-60"
                >
                  வெளியிடு
                </button>
              )}
            </div>
            {message && (
              <p role="status" className={`flex items-start gap-2 text-sm font-semibold ${message.ok ? "text-analysis" : "text-opinion"}`}>
                {message.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> : <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />}
                {message.text}
              </p>
            )}
            {dirty && (
              <p className="text-xs text-ink-soft">
                இன்னும் சேமிக்கவில்லை.{backedUpAt && ` இந்த உலாவியில் நகல் உள்ளது (${shortTime(backedUpAt)}).`}
              </p>
            )}
            {saved.id && saved.status !== "draft" && (
              <a href={`/articles/${saved.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-tea hover:underline">
                தளத்தில் பார் <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </div>

        <div className={card}>
          <p className={label}>வெளியிடத் தயாரா?</p>
          <ul className="mt-2 space-y-1 text-sm">
            {checks.map((c) => (
              <li key={c.label} className={`flex items-start gap-2 ${c.ok ? "text-ink-soft" : c.required ? "font-semibold text-opinion" : ""}`}>
                {c.ok ? <CheckCircle2 className="mt-1 size-4 shrink-0 text-analysis" aria-hidden /> : <Circle className="mt-1 size-4 shrink-0" aria-hidden />}
                <span>
                  {c.label}
                  {!c.ok && (c.required ? " (கட்டாயம்)" : " (பரிந்துரை)")}
                  {c.ok && <span className="sr-only"> சரி</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={card}>
          <div className="grid gap-3">
            <div>
              <label htmlFor="category" className={label}>பிரிவு</label>
              <select id="category" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={field}>
                <option value="">தேர்ந்தெடுங்கள்</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="contentType" className={label}>வகை</label>
              <select id="contentType" value={form.contentType} onChange={(e) => set("contentType", e.target.value as ArticleInput["contentType"])} className={field}>
                <option value="news">செய்தி</option>
                <option value="analysis">பகுப்பாய்வு</option>
                <option value="opinion">கருத்து</option>
              </select>
            </div>
            <div>
              <label htmlFor="tags" className={label}>குறிச்சொற்கள்</label>
              <input
                id="tags"
                value={tagsText}
                onChange={(e) => {
                  setTagsText(e.target.value);
                  set("tags", splitTags(e.target.value));
                }}
                placeholder="சென்னை, தேர்தல்"
                className={field}
              />
              <p className="mt-1 text-xs text-ink-soft">காற்புள்ளியால் பிரியுங்கள்.</p>
            </div>
            <div>
              <label htmlFor="trending" className={label}>பெஞ்சு பேச்சு மதிப்பெண்</label>
              <input id="trending" type="number" min={0} value={form.trendingScore} onChange={(e) => set("trendingScore", Number(e.target.value))} className={field} />
              <p className="mt-1 text-xs text-ink-soft">வாசகர் பார்வைகள் முதலில் வரும்; மீதி இடங்களுக்கு மட்டும் இந்த மதிப்பெண்.</p>
            </div>
          </div>
        </div>

        <div className={card}>
          <p className={`${label} mb-2`}>அட்டைப் படம்</p>
          <ImageDrop
            src={form.coverImage}
            name={form.slug}
            // The old photo's credit must not end up under a new photo
            onChange={(coverImage) => setForm((f) => ({ ...f, coverImage, coverAlt: "", coverCredit: { author: "", license: "", sourceUrl: "" } }))}
          />
          <label htmlFor="coverAlt" className={`${label} mt-3 block`}>படத்தின் விளக்கம் (alt)</label>
          <input id="coverAlt" value={form.coverAlt} onChange={(e) => set("coverAlt", e.target.value)} className={field} />
          <label htmlFor="creditAuthor" className={`${label} mt-3 block`}>படம் எடுத்தவர் / நிறுவனம்</label>
          <input id="creditAuthor" value={form.coverCredit.author} onChange={(e) => set("coverCredit", { ...form.coverCredit, author: e.target.value })} className={field} />
          <div className="grid grid-cols-2 gap-2">
            <input aria-label="உரிமம்" placeholder="உரிமம் (CC BY 4.0)" value={form.coverCredit.license} onChange={(e) => set("coverCredit", { ...form.coverCredit, license: e.target.value })} className={field} />
            <input aria-label="படத்தின் ஆதார இணைப்பு" placeholder="https://" value={form.coverCredit.sourceUrl} onChange={(e) => set("coverCredit", { ...form.coverCredit, sourceUrl: e.target.value })} className={field} />
          </div>
        </div>

        <div className={card}>
          <p className={label}>ஆதாரங்கள்</p>
          <div className="mt-2 space-y-3">
            {form.sources.map((s, i) => (
              <div key={i} className="space-y-1.5 rounded-lg bg-paper-deep/60 p-2.5">
                <input aria-label="ஆதாரத்தின் பெயர்" placeholder="ஆதாரத்தின் பெயர்" value={s.label} onChange={(e) => setSource(i, "label", e.target.value)} className="w-full rounded-md border border-rule bg-card px-2.5 py-1.5 text-sm" />
                <div className="flex gap-1.5">
                  <input aria-label="இணைப்பு" placeholder="https://" value={s.url} onChange={(e) => setSource(i, "url", e.target.value)} className="min-w-0 flex-1 rounded-md border border-rule bg-card px-2.5 py-1.5 text-sm" />
                  <button type="button" onClick={() => set("sources", form.sources.filter((_, j) => j !== i))} className="grid size-8 place-items-center rounded-md text-ink-soft hover:text-opinion">
                    <X className="size-4" aria-hidden />
                    <span className="sr-only">ஆதாரத்தை நீக்கு</span>
                  </button>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => set("sources", [...form.sources, { label: "", url: "" }])} className="inline-flex items-center gap-1 text-sm font-semibold text-tea hover:underline">
              <Plus className="size-4" aria-hidden /> ஆதாரம் சேர்
            </button>
          </div>
        </div>

        <RelatedPicker options={otherArticles} value={form.relatedIds} onChange={(ids) => set("relatedIds", ids)} />

        <details className={card}>
          <summary className={`${label} cursor-pointer`}>SEO (விருப்பம்)</summary>
          <div className="mt-3 grid gap-3">
            <div>
              <label htmlFor="seoTitle" className={label}>SEO தலைப்பு</label>
              <input id="seoTitle" value={form.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} className={field} />
            </div>
            <div>
              <label htmlFor="seoDescription" className={label}>SEO விளக்கம்</label>
              <textarea id="seoDescription" rows={3} value={form.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} className={field} />
            </div>
          </div>
        </details>

        {initial.id && (
          <RevisionHistory
            articleId={initial.id}
            onRestore={(fields) => {
              load({ ...form, ...fields });
              setMessage({ ok: true, text: "பழைய பதிப்பு படிவத்தில் ஏற்றப்பட்டது. சரிபார்த்து 'சேமி' அழுத்துங்கள்." });
            }}
          />
        )}

        {canDelete && form.id && (
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            className="inline-flex items-center gap-2 text-sm font-semibold text-opinion hover:underline disabled:opacity-60"
          >
            <Trash2 className="size-4" aria-hidden /> கட்டுரையை நீக்கு
          </button>
        )}
      </div>
    </form>
  );
}

/** Breaking label with an end time, so nobody has to remember to take it off. */
function BreakingField({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const active = value !== null && Date.parse(value) > Date.now();
  return (
    <div>
      <label htmlFor="breaking" className="text-sm font-semibold">முக்கியச் செய்தி அடையாளம்</label>
      <select
        id="breaking"
        value={active ? "on" : ""}
        onChange={(e) => {
          const hours = Number(e.target.value);
          if (hours) onChange(new Date(Date.now() + hours * 3600_000).toISOString());
          else if (!e.target.value) onChange(null);
        }}
        className="mt-1.5 w-full rounded-lg border border-rule bg-card px-3 py-2 focus:border-ink"
      >
        <option value="">இல்லை</option>
        {active && <option value="on">{shortTime(value)} வரை</option>}
        {[3, 6, 12, 24].map((h) => (
          <option key={h} value={h}>அடுத்த {h} மணி நேரம்</option>
        ))}
      </select>
    </div>
  );
}

/** Up to three hand-picked "read next" articles; empty places are filled automatically. */
function RelatedPicker({ options, value, onChange }: { options: Props["otherArticles"]; value: string[]; onChange: (ids: string[]) => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = q ? options.filter((o) => !value.includes(o.id) && o.title.toLowerCase().includes(q)).slice(0, 6) : [];

  return (
    <div className="rounded-xl border border-rule bg-card p-4">
      <p className="text-sm font-semibold">அடுத்துப் படிக்க (விருப்பம்)</p>
      <p className="mt-0.5 text-xs text-ink-soft">அதிகபட்சம் 3. காலி இடங்கள் தானாக நிரம்பும்.</p>
      <ul className="mt-2 space-y-1.5">
        {value.map((id) => (
          <li key={id} className="flex items-start gap-1.5 rounded-lg bg-paper-deep/60 px-2.5 py-1.5 text-sm">
            <span className="min-w-0 flex-1">{options.find((o) => o.id === id)?.title ?? "தளத்தில் இல்லாத கட்டுரை"}</span>
            <button type="button" onClick={() => onChange(value.filter((x) => x !== id))} className="grid size-6 shrink-0 place-items-center text-ink-soft hover:text-opinion">
              <X className="size-4" aria-hidden />
              <span className="sr-only">நீக்கு</span>
            </button>
          </li>
        ))}
      </ul>
      {value.length < 3 && (
        <input
          type="search"
          aria-label="கட்டுரையைத் தேடு"
          placeholder="தலைப்பில் தேடு"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          // Enter here must not submit the whole article
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          className="mt-2 w-full rounded-lg border border-rule bg-card px-3 py-2 text-sm focus:border-ink"
        />
      )}
      {matches.length > 0 && value.length < 3 && (
        <ul className="mt-1 divide-y divide-rule rounded-lg border border-rule">
          {matches.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                onClick={() => {
                  onChange([...value, o.id]);
                  setQuery("");
                }}
                className="w-full px-2.5 py-1.5 text-left text-sm hover:bg-paper-deep"
              >
                {o.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
