"use client";

import { AlertCircle, CheckCircle2, ExternalLink, ImagePlus, Plus, Save, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { deleteArticle, saveArticle, type ArticleInput } from "@/app/admin/actions";
import { ArticleBody } from "@/components/article/ArticleBody";
import { parseArticleBody } from "@/lib/markdown";
import { createClient } from "@/lib/supabase/client";
import type { SourceLink } from "@/types";

export interface CategoryOption {
  id: string;
  name: string;
}

interface Props {
  initial: ArticleInput;
  categories: CategoryOption[];
  canDelete: boolean;
}

// Snippets the toolbar inserts at the cursor (format: content/README.md)
const SNIPPETS = {
  heading: "\n## துணைத் தலைப்பு\n",
  list: "\n- முதல் புள்ளி\n- இரண்டாவது புள்ளி\n",
  fact: "\n> [!fact] உறுதிசெய்யப்பட்ட தகவல் இங்கே.\n> source: ஆதாரத்தின் பெயர் | https://\n",
  statement: "\n> [!statement] ஒருவர் சொன்னது இங்கே.\n> speaker: பெயர்\n> role: பதவி\n> source: ஆதாரத்தின் பெயர் | https://\n",
  quote: "\n> மேற்கோள் வாக்கியம்.\n> — மேற்கோள் யாருடையது\n",
  chart:
    '\n```chart\n{\n  "title": "வரைபடத் தலைப்பு",\n  "unit": "₹",\n  "bars": [\n    { "label": "தமிழ்நாடு", "value": 37, "highlight": true },\n    { "label": "பிற மாநிலம்", "value": 20 }\n  ]\n}\n```\n',
  timeline: "\n### நடந்தது என்ன?\n\n```timeline\n1 அக்டோபர் | முதல் நிகழ்வு\n5 அக்டோபர் | அடுத்த நிகழ்வு\n```\n",
} as const;

const SNIPPET_LABELS: Record<keyof typeof SNIPPETS, string> = {
  heading: "தலைப்பு",
  list: "பட்டியல்",
  fact: "தகவல்",
  statement: "கூற்று",
  quote: "மேற்கோள்",
  chart: "வரைபடம்",
  timeline: "காலவரிசை",
};

/** ISO string <-> value for <input type="datetime-local"> in the browser's timezone */
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);

export function ArticleForm({ initial, categories, canDelete }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<ArticleInput>(initial);
  const [tagsText, setTagsText] = useState(initial.tags.join(", "));
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const set = <K extends keyof ArticleInput>(key: K, value: ArticleInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const preview = useMemo(() => {
    try {
      return { blocks: parseArticleBody(form.body), error: null };
    } catch (e) {
      return { blocks: [], error: (e as Error).message };
    }
  }, [form.body]);

  const insert = (snippet: string) => {
    const el = bodyRef.current;
    if (!el) return set("body", form.body + snippet);
    const { selectionStart: s, selectionEnd: e } = el;
    const next = form.body.slice(0, s) + snippet + form.body.slice(e);
    set("body", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + snippet.length, s + snippet.length);
    });
  };

  const upload = async (file: File) => {
    if (!file.type.startsWith("image/")) return setMessage({ ok: false, text: "படக் கோப்பு மட்டும் (JPG, PNG, WebP)." });
    if (file.size > 5 * 1024 * 1024) return setMessage({ ok: false, text: "படம் 5 MB-க்குள் இருக்க வேண்டும்." });
    setUploading(true);
    setMessage(null);
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `articles/${form.slug || "cover"}-${Date.now()}.${ext}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from("media").upload(path, file, { cacheControl: "31536000", upsert: false });
    setUploading(false);
    if (error) return setMessage({ ok: false, text: `படம் பதிவேற்ற முடியவில்லை: ${error.message}` });
    set("coverImage", supabase.storage.from("media").getPublicUrl(path).data.publicUrl);
  };

  const submit = (status?: ArticleInput["status"]) => {
    setMessage(null);
    const payload: ArticleInput = {
      ...form,
      status: status ?? form.status,
      tags: tagsText.split(/[,،]/).map((t) => t.trim()).filter(Boolean),
    };
    startTransition(async () => {
      const result = await saveArticle(payload);
      if (!result.ok) return setMessage({ ok: false, text: result.error });
      setForm(payload);
      setMessage({ ok: true, text: payload.status === "published" ? "வெளியிடப்பட்டது." : "சேமிக்கப்பட்டது." });
      if (!form.id && result.id) router.replace(`/admin/articles/${result.id}`);
      else router.refresh();
    });
  };

  const remove = () => {
    if (!form.id || !confirm("இந்தக் கட்டுரையை நிரந்தரமாக நீக்கவா? இதைத் திரும்பப் பெற முடியாது.")) return;
    startTransition(async () => {
      const result = await deleteArticle(form.id!);
      if (!result.ok) return setMessage({ ok: false, text: result.error });
      router.replace("/admin/articles");
    });
  };

  const setSource = (i: number, key: keyof SourceLink, value: string) =>
    set("sources", form.sources.map((s, j) => (j === i ? { ...s, [key]: value } : s)));

  const field = "mt-1.5 w-full rounded-lg border border-rule bg-card px-3 py-2 focus:border-ink";
  const label = "text-sm font-semibold";
  const card = "rounded-xl border border-rule bg-card p-4";

  return (
    <form onSubmit={(e) => (e.preventDefault(), submit())} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      {/* Main column */}
      <div className="min-w-0 space-y-4">
        <div>
          <label htmlFor="title" className={label}>தலைப்பு</label>
          <input id="title" required value={form.title} onChange={(e) => set("title", e.target.value)} className={`${field} headline text-xl`} />
        </div>
        <div>
          <label htmlFor="slug" className={label}>Slug (இணைய முகவரி)</label>
          <div className="mt-1.5 flex items-center rounded-lg border border-rule bg-card focus-within:border-ink">
            <span className="pl-3 text-sm text-ink-soft">/articles/</span>
            <input
              id="slug"
              required
              value={form.slug}
              onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-"))}
              placeholder="chennai-rain-update"
              className="min-w-0 flex-1 bg-transparent px-1 py-2 outline-none"
            />
          </div>
          <p className="mt-1 text-xs text-ink-soft">ஆங்கிலச் சிறிய எழுத்துகள், எண்கள், &apos;-&apos; மட்டும். வெளியிட்ட பிறகு மாற்ற வேண்டாம்.</p>
        </div>
        <div>
          <label htmlFor="excerpt" className={label}>சுருக்கம்</label>
          <textarea id="excerpt" rows={2} value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} className={field} />
        </div>

        <div className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="tablist" className="inline-flex rounded-full border border-rule p-0.5 text-sm font-semibold">
              {(["write", "preview"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className="rounded-full px-4 py-1.5 aria-selected:bg-night aria-selected:text-on-night"
                >
                  {t === "write" ? "எழுது" : "முன்னோட்டம்"}
                </button>
              ))}
            </div>
            {tab === "write" && (
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(SNIPPETS) as (keyof typeof SNIPPETS)[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => insert(SNIPPETS[k])}
                    className="inline-flex items-center gap-1 rounded-full border border-rule px-2.5 py-1 text-xs font-semibold hover:border-ink"
                  >
                    <Plus className="size-3" aria-hidden /> {SNIPPET_LABELS[k]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {tab === "write" ? (
            <textarea
              ref={bodyRef}
              aria-label="கட்டுரை உள்ளடக்கம்"
              value={form.body}
              onChange={(e) => set("body", e.target.value)}
              rows={24}
              className="mt-3 w-full rounded-lg border border-rule bg-paper px-3.5 py-3 font-mono text-[0.92rem] leading-relaxed focus:border-ink"
            />
          ) : (
            <div className="no-anim mt-4 min-h-40">
              {preview.error ? (
                <p className="text-opinion">முன்னோட்டத்தில் பிழை: {preview.error}</p>
              ) : (
                <ArticleBody blocks={preview.blocks} />
              )}
            </div>
          )}
          {tab === "write" && preview.error && <p className="mt-2 text-sm font-semibold text-opinion">{preview.error}</p>}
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
            {form.id && initial.status === "published" && (
              <a href={`/articles/${initial.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-tea hover:underline">
                தளத்தில் பார் <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </div>

        <div className={card}>
          <div className="grid gap-3">
            <div>
              <label htmlFor="category" className={label}>பிரிவு</label>
              <select id="category" required value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={field}>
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
              <label htmlFor="trending" className={label}>பெஞ்சு பேச்சு மதிப்பெண்</label>
              <input id="trending" type="number" min={0} value={form.trendingScore} onChange={(e) => set("trendingScore", Number(e.target.value))} className={field} />
            </div>
            <div>
              <label htmlFor="tags" className={label}>குறிச்சொற்கள்</label>
              <input id="tags" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="சென்னை, தேர்தல்" className={field} />
              <p className="mt-1 text-xs text-ink-soft">காற்புள்ளியால் பிரியுங்கள்.</p>
            </div>
          </div>
        </div>

        <div className={card}>
          <p className={label}>அட்டைப் படம்</p>
          {form.coverImage ? (
            <div className="relative mt-2 aspect-[16/10] overflow-hidden rounded-lg bg-paper-deep">
              <Image src={form.coverImage} alt={form.coverAlt || ""} fill sizes="20rem" unoptimized className="object-cover" />
              <button
                type="button"
                onClick={() => set("coverImage", "")}
                className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-night/80 text-on-night"
              >
                <X className="size-4" aria-hidden />
                <span className="sr-only">படத்தை நீக்கு</span>
              </button>
            </div>
          ) : (
            <label className="mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-rule px-4 py-6 text-center text-sm text-ink-soft hover:border-ink">
              <ImagePlus className="size-6" aria-hidden />
              {uploading ? "பதிவேற்றுகிறது…" : "படத்தைத் தேர்ந்தெடுங்கள் (5 MB வரை)"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </label>
          )}
          <label htmlFor="coverAlt" className={`${label} mt-3 block`}>படத்தின் விளக்கம் (alt)</label>
          <input id="coverAlt" value={form.coverAlt} onChange={(e) => set("coverAlt", e.target.value)} className={field} />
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
