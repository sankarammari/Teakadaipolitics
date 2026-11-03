"use client";

import { AlertCircle, CheckCircle2, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteVideo, saveVideo, type VideoInput } from "@/app/admin/actions";
import { parseYouTubeId } from "@/lib/youtube";
import type { CategoryOption } from "./ArticleForm";

const toLocalInput = (iso: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function VideoForm({ initial, categories, canDelete }: { initial: VideoInput; categories: CategoryOption[]; canDelete: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof VideoInput>(k: K, val: VideoInput[K]) => setV((x) => ({ ...x, [k]: val }));

  const ytId = parseYouTubeId(v.youtubeVideoId);
  const ytInvalid = v.youtubeVideoId.trim() !== "" && !ytId;

  const save = () =>
    start(async () => {
      // Store the bare id even when a full YouTube URL was pasted
      const payload = { ...v, youtubeVideoId: ytId ?? v.youtubeVideoId };
      const r = await saveVideo(payload);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      setMsg({ ok: true, text: "சேமிக்கப்பட்டது." });
      if (!v.id && r.id) router.replace(`/admin/videos/${r.id}`);
      else router.refresh();
    });

  const remove = () => {
    if (!v.id || !confirm("இந்த வீடியோவை நீக்கவா?")) return;
    start(async () => {
      const r = await deleteVideo(v.id!);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      router.replace("/admin/videos");
    });
  };

  const field = "mt-1.5 w-full rounded-lg border border-rule bg-card px-3 py-2 focus:border-ink";
  const label = "text-sm font-semibold";

  return (
    <form onSubmit={(e) => (e.preventDefault(), save())} className="grid max-w-3xl gap-4 rounded-xl border border-rule bg-card p-5">
      <div>
        <label htmlFor="title" className={label}>தலைப்பு</label>
        <input id="title" required value={v.title} onChange={(e) => set("title", e.target.value)} className={field} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="slug" className={label}>Slug</label>
          <input id="slug" required value={v.slug} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} className={field} />
        </div>
        <div>
          <label htmlFor="category" className={label}>பிரிவு</label>
          <select id="category" required value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={field}>
            <option value="">தேர்ந்தெடுங்கள்</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="desc" className={label}>விளக்கம்</label>
        <textarea id="desc" rows={3} value={v.description} onChange={(e) => set("description", e.target.value)} className={field} />
      </div>
      <div>
        <label htmlFor="yt" className={label}>YouTube இணைப்பு அல்லது ID</label>
        <input
          id="yt"
          value={v.youtubeVideoId}
          onChange={(e) => set("youtubeVideoId", e.target.value)}
          placeholder="https://www.youtube.com/watch?v=… (காலியாக விட்டால் 'விரைவில்')"
          aria-invalid={ytInvalid}
          className={`${field} ${ytInvalid ? "border-opinion" : ""}`}
        />
        <p className={`mt-1 text-xs ${ytInvalid ? "font-semibold text-opinion" : "text-ink-soft"}`}>
          {ytInvalid ? "இது சரியான YouTube இணைப்பு அல்ல." : ytId ? `வீடியோ ID: ${ytId}` : "வீடியோ பதிவேற்றியதும் இணைப்பைச் சேர்க்கவும்."}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="thumb" className={label}>சிறுபடம் (URL)</label>
          <input id="thumb" value={v.thumbnail} onChange={(e) => set("thumbnail", e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="dur" className={label}>நீளம்</label>
          <input id="dur" value={v.durationLabel} onChange={(e) => set("durationLabel", e.target.value)} placeholder="12 நிமிடம்" className={field} />
        </div>
        <div>
          <label htmlFor="pub" className={label}>வெளியீட்டு நேரம்</label>
          <input id="pub" type="datetime-local" value={toLocalInput(v.publishedAt)} onChange={(e) => set("publishedAt", e.target.value ? new Date(e.target.value).toISOString() : "")} className={field} />
        </div>
      </div>
      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={v.isPublished} onChange={(e) => set("isPublished", e.target.checked)} className="size-4" /> தளத்தில் காட்டு
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={v.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} className="size-4" /> சிறப்பு வீடியோ
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || ytInvalid}
          className="inline-flex items-center gap-2 rounded-full bg-night px-5 py-2 font-semibold text-on-night hover:bg-night/85 disabled:opacity-60"
        >
          <Save className="size-4" aria-hidden /> {pending ? "சேமிக்கிறது…" : "சேமி"}
        </button>
        {canDelete && v.id && (
          <button type="button" onClick={remove} disabled={pending} className="inline-flex items-center gap-1.5 text-sm font-semibold text-opinion hover:underline">
            <Trash2 className="size-4" aria-hidden /> நீக்கு
          </button>
        )}
        {msg && (
          <p role="status" className={`flex items-center gap-1.5 text-sm font-semibold ${msg.ok ? "text-analysis" : "text-opinion"}`}>
            {msg.ok ? <CheckCircle2 className="size-4" aria-hidden /> : <AlertCircle className="size-4" aria-hidden />} {msg.text}
          </p>
        )}
      </div>
    </form>
  );
}
