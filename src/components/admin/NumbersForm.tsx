"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { saveWeekNumbers, type WeekNumberInput } from "@/app/admin/actions";

const input = "w-full rounded-md border border-rule bg-card px-2.5 py-1.5";
const label = "text-xs font-bold uppercase tracking-wide text-ink-soft";
const empty: WeekNumberInput = { value: 0, decimals: 0, prefix: "", suffix: "", label: "", articleSlug: "" };

export function NumbersForm({ initial, articles }: { initial: WeekNumberInput[]; articles: { slug: string; title: string }[] }) {
  const [items, setItems] = useState<WeekNumberInput[]>(initial);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const update = (next: WeekNumberInput[]) => {
    setItems(next);
    setMessage(null);
  };
  const set = <K extends keyof WeekNumberInput>(i: number, key: K, value: WeekNumberInput[K]) =>
    update(items.map((n, j) => (j === i ? { ...n, [key]: value } : n)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    update(next);
  };
  const preview = (n: WeekNumberInput) =>
    `${n.prefix}${(Number.isFinite(n.value) ? n.value : 0).toLocaleString("en-IN", { minimumFractionDigits: n.decimals, maximumFractionDigits: n.decimals })}${n.suffix}`;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await saveWeekNumbers(items);
          setMessage(res.ok ? { ok: true, text: "சேமிக்கப்பட்டது. முகப்புப் பக்கத்தில் உடனே தெரியும்." } : { ok: false, text: res.error });
        });
      }}
    >
      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-rule p-5 text-center text-ink-soft">
          எண்கள் இல்லை. காலியாகச் சேமித்தால் முகப்பில் பழைய இயல்புநிலை எண்கள் காட்டப்படும்.
        </p>
      )}
      <ol className="space-y-4">
        {items.map((n, i) => (
          <li key={i} className="rounded-2xl border border-rule bg-card/60 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="font-brand text-3xl font-black text-tea [font-stretch:75%]">{preview(n)}</p>
              <div className="flex gap-1">
                <button type="button" aria-label="மேலே" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-8 place-items-center rounded-md border border-rule hover:border-ink disabled:opacity-30">
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button type="button" aria-label="கீழே" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="grid size-8 place-items-center rounded-md border border-rule hover:border-ink disabled:opacity-30">
                  <ArrowDown className="size-4" aria-hidden />
                </button>
                <button type="button" aria-label="நீக்கு" onClick={() => update(items.filter((_, j) => j !== i))} className="grid size-8 place-items-center rounded-md border border-rule text-opinion hover:border-opinion">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr_1fr_1fr]">
              <label className="block">
                <span className={label}>முன்னொட்டு</span>
                <input value={n.prefix} onChange={(e) => set(i, "prefix", e.target.value)} className={input} placeholder="₹" />
              </label>
              <label className="block">
                <span className={label}>எண்</span>
                <input type="number" step="any" value={Number.isFinite(n.value) ? n.value : ""} onChange={(e) => set(i, "value", e.target.valueAsNumber)} className={input} />
              </label>
              <label className="block">
                <span className={label}>பின்னொட்டு</span>
                <input value={n.suffix} onChange={(e) => set(i, "suffix", e.target.value)} className={input} placeholder="% / கோடி" />
              </label>
              <label className="block">
                <span className={label}>தசமம்</span>
                <input type="number" min={0} max={3} value={n.decimals} onChange={(e) => set(i, "decimals", Math.min(3, Math.max(0, e.target.valueAsNumber || 0)))} className={input} />
              </label>
            </div>
            <label className="mt-3 block">
              <span className={label}>விளக்கம்</span>
              <textarea rows={2} value={n.label} onChange={(e) => set(i, "label", e.target.value)} className={input} />
            </label>
            <label className="mt-3 block">
              <span className={label}>இணைக்கும் கட்டுரை</span>
              <select value={n.articleSlug} onChange={(e) => set(i, "articleSlug", e.target.value)} className={input}>
                <option value="">கட்டுரையைத் தேர்ந்தெடுங்கள்…</option>
                {n.articleSlug && !articles.some((a) => a.slug === n.articleSlug) && <option value={n.articleSlug}>{n.articleSlug} (கிடைக்கவில்லை)</option>}
                {articles.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.title}
                  </option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ol>

      <button type="button" disabled={items.length >= 8} onClick={() => update([...items, { ...empty }])} className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3.5 py-1.5 text-sm font-semibold hover:border-ink disabled:opacity-40">
        <Plus className="size-4" aria-hidden /> எண் சேர்
      </button>

      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-4 border-t border-rule bg-paper/95 px-1 py-4 backdrop-blur">
        <button type="submit" disabled={pending} className="rounded-full bg-tea px-6 py-2.5 font-semibold text-on-night hover:opacity-90 disabled:opacity-60">
          {pending ? "சேமிக்கிறது…" : "எண்களைச் சேமி"}
        </button>
        {message && (
          <p role="status" className={`text-sm font-semibold ${message.ok ? "text-tea" : "text-opinion"}`}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
