"use client";

import { History } from "lucide-react";
import { useState } from "react";
import { versionedFields } from "@/lib/article-input";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";

type Version = { id: string; savedAt: string; fields: ReturnType<typeof versionedFields> };

const time = new Intl.DateTimeFormat("ta-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Earlier saved versions. Restoring only fills the form; nothing changes until the editor saves. */
export function RevisionHistory({ articleId, onRestore }: { articleId: string; onRestore: (fields: Version["fields"]) => void }) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    const { data, error } = await createClient()
      .from("article_revisions")
      .select("id, saved_at, snapshot")
      .eq("article_id", articleId)
      .order("saved_at", { ascending: false });
    if (error) return setError("பழைய பதிப்புகளை ஏற்ற முடியவில்லை. article_tools migration இயக்கப்பட்டதா என்று பாருங்கள்.");
    setVersions((data ?? []).map((r) => ({ id: r.id, savedAt: r.saved_at, fields: versionedFields(r.snapshot as unknown as Tables<"articles">) })));
  };

  return (
    <details className="rounded-xl border border-rule bg-card p-4" onToggle={(e) => e.currentTarget.open && load()}>
      <summary className="cursor-pointer text-sm font-semibold">
        <History className="mr-1.5 inline size-4" aria-hidden />
        பழைய பதிப்புகள்
      </summary>
      {error && <p className="mt-2 text-sm text-opinion">{error}</p>}
      {versions?.length === 0 && <p className="mt-2 text-sm text-ink-soft">இன்னும் பழைய பதிப்பு இல்லை.</p>}
      <ul className="mt-2 max-h-72 divide-y divide-rule overflow-y-auto">
        {versions?.map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="min-w-0">
              <span className="block font-semibold">{time.format(new Date(v.savedAt))}</span>
              <span className="block truncate text-ink-soft">{v.fields.title}</span>
            </span>
            <button type="button" onClick={() => onRestore(v.fields)} className="shrink-0 rounded-full border border-rule px-3 py-1 font-semibold hover:border-ink">
              மீட்டெடு
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
