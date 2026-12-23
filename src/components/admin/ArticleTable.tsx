"use client";

import { Archive, Send, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { bulkUpdateArticles, type BulkAction } from "@/app/admin/actions";
import { StatusBadge } from "./StatusBadge";

export interface ArticleRow {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published" | "scheduled" | "archived";
  isFeatured: boolean;
  category: string;
  published: string;
  updated: string;
  /** null: view counts aren't available yet */
  views: number | null;
  weekViews: number;
}

const BULK: { action: BulkAction; label: string }[] = [
  { action: "publish", label: "வெளியிடு" },
  { action: "draft", label: "வரைவாக்கு" },
  { action: "archive", label: "காப்பகத்துக்கு" },
  { action: "feature", label: "சிறப்பாக்கு" },
  { action: "unfeature", label: "சிறப்பை நீக்கு" },
];

const number = new Intl.NumberFormat("en-IN");

/** Article list with row buttons and checkboxes for changing several at once. */
export function ArticleTable({ rows }: { rows: ArticleRow[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  // A new search can remove rows that were ticked; never act on hidden ones
  const ticked = rows.filter((r) => selected.includes(r.id)).map((r) => r.id);
  const allTicked = rows.length > 0 && ticked.length === rows.length;

  const run = (ids: string[], action: BulkAction) => {
    const takesDown = action === "draft" && rows.some((r) => ids.includes(r.id) && r.status !== "draft");
    if (takesDown && !confirm("வரைவாக்கினால் இவை தளத்தில் இருந்து மறைந்துவிடும். தொடரவா?")) return;
    setMessage(null);
    startTransition(async () => {
      const result = await bulkUpdateArticles(ids, action);
      if (!result.ok) return setMessage({ ok: false, text: result.error });
      setSelected([]);
      setMessage({ ok: !result.note, text: result.note ?? "மாற்றப்பட்டது." });
      router.refresh();
    });
  };

  const iconButton = "grid size-8 place-items-center rounded-full text-ink-soft hover:bg-paper-deep hover:text-ink disabled:opacity-50";

  return (
    <div className="mt-5">
      {ticked.length > 0 && (
        <div className="sticky top-2 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-tea bg-tea-light px-4 py-2.5">
          <span className="mr-2 font-semibold">{ticked.length} தேர்வு</span>
          {BULK.map((b) => (
            <button
              key={b.action}
              type="button"
              disabled={pending}
              onClick={() => run(ticked, b.action)}
              className="rounded-full border border-rule bg-card px-3.5 py-1 text-sm font-semibold hover:border-ink disabled:opacity-60"
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
      {message && (
        <p role="status" className={`mb-3 font-semibold ${message.ok ? "text-analysis" : "text-opinion"}`}>
          {message.text}
        </p>
      )}

      <div className="relative overflow-x-auto rounded-xl border border-rule bg-card">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <thead className="border-b border-rule text-ink-soft">
            <tr>
              <th className="w-10 py-3 pl-4">
                <input
                  type="checkbox"
                  aria-label="அனைத்தையும் தேர்ந்தெடு"
                  checked={allTicked}
                  onChange={() => setSelected(allTicked ? [] : rows.map((r) => r.id))}
                  className="size-4 accent-[var(--color-tea)]"
                />
              </th>
              <th className="px-3 py-3 font-semibold">தலைப்பு</th>
              <th className="px-3 py-3 font-semibold">பிரிவு</th>
              <th className="px-3 py-3 font-semibold">நிலை</th>
              <th className="px-3 py-3 text-right font-semibold">பார்வைகள்</th>
              <th className="px-3 py-3 font-semibold">வெளியீடு</th>
              <th className="px-3 py-3 font-semibold">மாற்றியது</th>
              <th className="px-3 py-3 font-semibold">
                <span className="sr-only">செயல்கள்</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.map((a) => {
              const live = a.status === "published" || a.status === "scheduled";
              return (
                <tr key={a.id} className="hover:bg-paper-deep/60">
                  <td className="py-3 pl-4">
                    <input
                      type="checkbox"
                      aria-label={`தேர்ந்தெடு: ${a.title}`}
                      checked={selected.includes(a.id)}
                      onChange={() => setSelected((s) => (s.includes(a.id) ? s.filter((x) => x !== a.id) : [...s, a.id]))}
                      className="size-4 accent-[var(--color-tea)]"
                    />
                  </td>
                  <td className="max-w-md px-3 py-3">
                    <Link href={`/admin/articles/${a.id}`} className="font-semibold hover:text-tea hover:underline">
                      {a.title}
                    </Link>
                    <span className="block truncate text-xs text-ink-soft">/{a.slug}</span>
                  </td>
                  <td className="px-3 py-3 text-ink-soft">{a.category}</td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                    {a.views === null ? (
                      "—"
                    ) : (
                      <>
                        <span className="font-semibold">{number.format(a.views)}</span>
                        <span className="block text-xs text-ink-soft">7 நாள்: {number.format(a.weekViews)}</span>
                      </>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{a.published}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{a.updated}</td>
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-0.5">
                      <button
                        type="button"
                        disabled={pending}
                        aria-pressed={a.isFeatured}
                        title={a.isFeatured ? "சிறப்பை நீக்கு" : "சிறப்பாக்கு"}
                        onClick={() => run([a.id], a.isFeatured ? "unfeature" : "feature")}
                        className={iconButton}
                      >
                        <Star className={`size-4 ${a.isFeatured ? "fill-tea text-tea" : ""}`} aria-hidden />
                        <span className="sr-only">சிறப்பு</span>
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        title={live ? "காப்பகத்துக்கு" : "வெளியிடு"}
                        onClick={() => run([a.id], live ? "archive" : "publish")}
                        className={iconButton}
                      >
                        {live ? <Archive className="size-4" aria-hidden /> : <Send className="size-4" aria-hidden />}
                        <span className="sr-only">{live ? "காப்பகத்துக்கு" : "வெளியிடு"}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-ink-soft">
                  கட்டுரைகள் இல்லை.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
