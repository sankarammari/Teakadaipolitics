const styles = {
  published: { label: "வெளியானது", cls: "bg-analysis/15 text-analysis" },
  draft: { label: "வரைவு", cls: "bg-tea/15 text-tea" },
  scheduled: { label: "திட்டமிட்டது", cls: "bg-news/15 text-news" },
  archived: { label: "காப்பகம்", cls: "bg-ink-soft/15 text-ink-soft" },
} as const;

export function StatusBadge({ status }: { status: keyof typeof styles }) {
  const s = styles[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${s.cls}`}>{s.label}</span>;
}
