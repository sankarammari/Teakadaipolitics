"use client";

import {
  ArrowDown, ArrowUp, BarChart3, Bold, FileCheck2, GripVertical, Heading, History, Image as ImageIcon, Link2, List,
  MessageSquareQuote, PlaySquare, Plus, Quote, Trash2, Type, X, type LucideIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isHttpUrl } from "@/lib/blocks";
import { parseArticleBody } from "@/lib/markdown";
import { parseYouTubeId } from "@/lib/youtube";
import type { ContentBlock, SourceLink } from "@/types";
import { ImageDrop } from "./ImageDrop";

type Kind = ContentBlock["type"];
type Of<K extends Kind> = Extract<ContentBlock, { type: K }>;
type Item = { key: string; block: ContentBlock };

const KINDS: { kind: Kind; label: string; icon: LucideIcon; empty: ContentBlock }[] = [
  { kind: "paragraph", label: "பத்தி", icon: Type, empty: { type: "paragraph", text: "" } },
  { kind: "heading", label: "துணைத் தலைப்பு", icon: Heading, empty: { type: "heading", level: 2, text: "" } },
  { kind: "image", label: "படம்", icon: ImageIcon, empty: { type: "image", src: "", alt: "" } },
  { kind: "video", label: "வீடியோ", icon: PlaySquare, empty: { type: "video", youtubeId: "", title: "" } },
  { kind: "list", label: "பட்டியல்", icon: List, empty: { type: "list", items: [""] } },
  { kind: "quote", label: "மேற்கோள்", icon: Quote, empty: { type: "quote", text: "" } },
  { kind: "statement", label: "ஒருவரின் கூற்று", icon: MessageSquareQuote, empty: { type: "statement", text: "", speaker: "" } },
  { kind: "fact", label: "உறுதியான தகவல்", icon: FileCheck2, empty: { type: "fact", text: "" } },
  { kind: "chart", label: "வரைபடம்", icon: BarChart3, empty: { type: "chart", title: "", bars: [{ label: "", value: 0 }, { label: "", value: 0 }] } },
  { kind: "timeline", label: "காலவரிசை", icon: History, empty: { type: "timeline", items: [{ date: "", text: "" }] } },
];
const kindOf = (kind: Kind) => KINDS.find((k) => k.kind === kind)!;

let counter = 0;
const newItem = (block: ContentBlock): Item => ({ key: `b${counter++}`, block });

const field = "w-full rounded-lg border border-rule bg-paper px-3 py-2 focus:border-ink";
const small = "grid size-8 shrink-0 place-items-center rounded-md text-ink-soft hover:bg-paper-deep hover:text-ink disabled:opacity-30";

/**
 * Article body as a list of parts (paragraph, picture, quote…), each with its
 * own small form. Enter starts a new paragraph; pasting a whole story splits
 * it into paragraphs. Remount (change `key`) to load different content.
 */
export function BlockEditor({
  initial,
  imageName,
  onChange,
}: {
  initial: ContentBlock[];
  imageName: string;
  onChange: (blocks: ContentBlock[]) => void;
}) {
  const [items, setItems] = useState<Item[]>(() => (initial.length ? initial : [kindOf("paragraph").empty]).map(newItem));
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useRef<{ key: string; at?: number } | null>(null);

  const commit = (next: Item[]) => {
    const kept = next.length ? next : [newItem(kindOf("paragraph").empty)];
    setItems(kept);
    onChange(kept.map((i) => i.block));
  };

  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    const el = root.current?.querySelector<HTMLElement>(`[data-block="${target.key}"] :is(textarea, input:not([type="file"]))`);
    el?.focus();
    if (target.at !== undefined && el instanceof HTMLTextAreaElement) el.setSelectionRange(target.at, target.at);
  }, [items]);

  const update = (key: string, block: ContentBlock) => commit(items.map((i) => (i.key === key ? { key, block } : i)));

  const insertAfter = (index: number, kind: Kind) => {
    const item = newItem(structuredClone(kindOf(kind).empty));
    focusNext.current = { key: item.key };
    commit([...items.slice(0, index + 1), item, ...items.slice(index + 1)]);
  };

  const remove = (index: number, ask = true) => {
    const { block } = items[index];
    const empty = JSON.stringify(block) === JSON.stringify(kindOf(block.type).empty) || ("text" in block && !block.text.trim());
    if (ask && !empty && !confirm("இந்தப் பகுதியை நீக்கவா?")) return;
    commit(items.filter((_, i) => i !== index));
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    commit(next);
  };

  const paragraphKeys = (index: number, e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Tamil input methods use Enter to accept a word
    if (e.nativeEvent.isComposing) return;
    const { key, block } = items[index];
    if (block.type !== "paragraph") return;
    const { selectionStart, selectionEnd } = e.currentTarget;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const item = newItem({ type: "paragraph", text: block.text.slice(selectionEnd).trimStart() });
      focusNext.current = { key: item.key, at: 0 };
      commit([
        ...items.slice(0, index),
        { key, block: { ...block, text: block.text.slice(0, selectionStart).trimEnd() } },
        item,
        ...items.slice(index + 1),
      ]);
    } else if (e.key === "Backspace" && selectionStart === 0 && selectionEnd === 0 && index > 0) {
      const before = items[index - 1];
      if (before.block.type === "paragraph") {
        e.preventDefault();
        const text = before.block.text;
        focusNext.current = { key: before.key, at: text.length };
        const joined = [text, block.text].filter(Boolean).join(" ");
        commit([...items.slice(0, index - 1), { key: before.key, block: { type: "paragraph", text: joined } }, ...items.slice(index + 1)]);
      } else if (!block.text) {
        e.preventDefault();
        focusNext.current = { key: before.key };
        remove(index, false);
      }
    }
  };

  const paste = (index: number, e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData("text/plain").replace(/\r\n/g, "\n").trim();
    if (!text.includes("\n")) return;
    const { block } = items[index];
    if (block.type !== "paragraph") return;
    let blocks: ContentBlock[];
    try {
      // Word and WhatsApp put one newline between paragraphs; Markdown uses a blank line
      blocks = parseArticleBody(/\n\s*\n/.test(text) || /^(>|```)/m.test(text) ? text : text.replace(/\n/g, "\n\n"));
    } catch {
      return; // Not our format: let the browser paste it as plain text
    }
    if (!blocks.length) return;
    e.preventDefault();
    const { selectionStart, selectionEnd } = e.currentTarget;
    const before = block.text.slice(0, selectionStart).trim();
    const after = block.text.slice(selectionEnd).trim();
    const added = [
      ...(before ? [{ type: "paragraph", text: before } as const] : []),
      ...blocks,
      ...(after ? [{ type: "paragraph", text: after } as const] : []),
    ].map(newItem);
    focusNext.current = { key: added[added.length - 1].key };
    commit([...items.slice(0, index), ...added, ...items.slice(index + 1)]);
  };

  return (
    <div ref={root} className="mt-3">
      {items.map(({ key, block }, index) => {
        const { label, icon: Icon } = kindOf(block.type);
        return (
          <div key={key}>
            <section
              data-block={key}
              aria-label={`${index + 1}. ${label}`}
              onDragOver={(e) => {
                if (!dragging) return;
                e.preventDefault();
                setDropAt(key);
              }}
              onDrop={(e) => {
                if (!dragging) return;
                e.preventDefault();
                move(items.findIndex((i) => i.key === dragging), index);
                setDragging(null);
                setDropAt(null);
              }}
              className={`rounded-xl border bg-card p-3 focus-within:border-ink-soft ${
                dropAt === key && dragging !== key ? "border-tea ring-2 ring-tea/30" : "border-rule"
              } ${dragging === key ? "opacity-40" : ""}`}
            >
              <div className="mb-2 flex items-center gap-1">
                <span
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", label);
                    setDragging(key);
                  }}
                  onDragEnd={() => {
                    setDragging(null);
                    setDropAt(null);
                  }}
                  title="இழுத்து நகர்த்துங்கள்"
                  className="cursor-grab p-1 text-ink-soft active:cursor-grabbing"
                >
                  <GripVertical className="size-4" aria-hidden />
                </span>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
                  <Icon className="size-4" aria-hidden /> {label}
                </span>
                <span className="ml-auto flex">
                  <button type="button" title="மேலே" aria-label="மேலே நகர்த்து" disabled={index === 0} onClick={() => move(index, index - 1)} className={small}>
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                  <button type="button" title="கீழே" aria-label="கீழே நகர்த்து" disabled={index === items.length - 1} onClick={() => move(index, index + 1)} className={small}>
                    <ArrowDown className="size-4" aria-hidden />
                  </button>
                  <button type="button" title="நீக்கு" aria-label="பகுதியை நீக்கு" onClick={() => remove(index)} className={`${small} hover:text-opinion`}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </span>
              </div>
              <BlockFields
                block={block}
                imageName={imageName}
                onChange={(b) => update(key, b)}
                onKeyDown={(e) => paragraphKeys(index, e)}
                onPaste={(e) => paste(index, e)}
              />
            </section>
            <AddBlock last={index === items.length - 1} onAdd={(kind) => insertAfter(index, kind)} />
          </div>
        );
      })}
    </div>
  );
}

/** "+" between parts opens the choices; after the last part they are always shown. */
function AddBlock({ last, onAdd }: { last: boolean; onAdd: (kind: Kind) => void }) {
  const [open, setOpen] = useState(false);
  if (!open && !last) {
    return (
      <div className="group flex h-7 items-center justify-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="இங்கே புதிய பகுதி சேர்"
          className="grid size-6 place-items-center rounded-full border border-rule bg-card text-ink-soft hover:border-ink hover:text-ink"
        >
          <Plus className="size-3.5" aria-hidden />
          <span className="sr-only">இங்கே புதிய பகுதி சேர்</span>
        </button>
      </div>
    );
  }
  return (
    <div className="my-3 flex flex-wrap gap-1.5 rounded-xl bg-paper-deep/60 p-2.5">
      {KINDS.map(({ kind, label, icon: Icon }) => (
        <button
          key={kind}
          type="button"
          onClick={() => {
            setOpen(false);
            onAdd(kind);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-card px-3 py-1 text-sm font-semibold hover:border-ink"
        >
          <Icon className="size-3.5" aria-hidden /> {label}
        </button>
      ))}
      {!last && (
        <button type="button" onClick={() => setOpen(false)} className={small}>
          <X className="size-4" aria-hidden />
          <span className="sr-only">மூடு</span>
        </button>
      )}
    </div>
  );
}

interface TextProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Show the bold and link buttons */
  rich?: boolean;
  placeholder?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLTextAreaElement>;
  onPaste?: React.ClipboardEventHandler<HTMLTextAreaElement>;
}

/** Textarea that grows with its text, with optional bold and link buttons. */
function TextArea({ label, value, onChange, rich, placeholder, onKeyDown, onPaste }: TextProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);

  const wrap = (make: (selected: string) => string | null) => {
    const el = ref.current!;
    const { selectionStart: s, selectionEnd: e } = el;
    const next = make(value.slice(s, e));
    if (next === null) return;
    onChange(value.slice(0, s) + next + value.slice(e));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + next.length, s + next.length);
    });
  };
  const link = () =>
    wrap((selected) => {
      const url = prompt("இணைப்பு (https://…)", "https://")?.trim();
      if (!url) return null;
      if (!isHttpUrl(url)) {
        alert("https:// என்று தொடங்கும் சரியான இணைப்பு தேவை.");
        return null;
      }
      return `[${selected || "இணைப்பு"}](${url.replace(/\(/g, "%28").replace(/\)/g, "%29")})`;
    });

  return (
    <div>
      <textarea
        ref={ref}
        rows={1}
        aria-label={label}
        placeholder={placeholder ?? label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        className={`${field} block resize-none overflow-hidden leading-relaxed`}
      />
      {rich && (
        <div className="mt-1 flex gap-1">
          <button type="button" title="தேர்ந்தெடுத்த சொற்களைத் தடிமனாக்கு" onClick={() => wrap((t) => (t.trim() ? `**${t.trim()}**` : null))} className={small}>
            <Bold className="size-4" aria-hidden />
            <span className="sr-only">தடிமன்</span>
          </button>
          <button type="button" title="இணைப்பு சேர்" onClick={link} className={small}>
            <Link2 className="size-4" aria-hidden />
            <span className="sr-only">இணைப்பு</span>
          </button>
        </div>
      )}
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return <input type={type} aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} className={field} />;
}

function SourceFields({ source, onChange }: { source?: SourceLink; onChange: (s: SourceLink | undefined) => void }) {
  const set = (next: SourceLink) => onChange(next.label || next.url ? next : undefined);
  const s = source ?? { label: "", url: "" };
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Input label="ஆதாரத்தின் பெயர் (விருப்பம்)" value={s.label} onChange={(label) => set({ ...s, label })} />
      <Input label="ஆதார இணைப்பு https://" value={s.url} onChange={(url) => set({ ...s, url })} />
    </div>
  );
}

function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-sm font-semibold text-tea hover:underline">
      <Plus className="size-4" aria-hidden /> {label}
    </button>
  );
}

function RemoveRow({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" title="வரிசையை நீக்கு" onClick={onClick} className={small}>
      <X className="size-4" aria-hidden />
      <span className="sr-only">வரிசையை நீக்கு</span>
    </button>
  );
}

function BlockFields({
  block,
  imageName,
  onChange,
  onKeyDown,
  onPaste,
}: {
  block: ContentBlock;
  imageName: string;
  onChange: (b: ContentBlock) => void;
  onKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement>;
  onPaste: React.ClipboardEventHandler<HTMLTextAreaElement>;
}) {
  switch (block.type) {
    case "paragraph":
      return (
        <TextArea
          label="பத்தி"
          placeholder="இங்கே எழுதுங்கள். முழுச் செய்தியையும் ஒட்டினால் தானாகப் பத்திகளாகப் பிரியும்."
          rich
          value={block.text}
          onChange={(text) => onChange({ ...block, text })}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
        />
      );

    case "heading":
      return (
        <div className="flex gap-2">
          <Input label="துணைத் தலைப்பு" value={block.text} onChange={(text) => onChange({ ...block, text })} />
          <select
            aria-label="தலைப்பின் அளவு"
            value={block.level}
            onChange={(e) => onChange({ ...block, level: e.target.value === "3" ? 3 : 2 })}
            className="rounded-lg border border-rule bg-paper px-2"
          >
            <option value={2}>பெரியது</option>
            <option value={3}>சிறியது</option>
          </select>
        </div>
      );

    case "list":
      return (
        <div className="space-y-2">
          <TextArea label="ஒரு வரிக்கு ஒரு புள்ளி" rich value={block.items.join("\n")} onChange={(v) => onChange({ ...block, items: v.split("\n") })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={Boolean(block.ordered)} onChange={(e) => onChange({ ...block, ordered: e.target.checked || undefined })} className="size-4 accent-[var(--color-tea)]" />
            1, 2, 3 எண்களுடன்
          </label>
        </div>
      );

    case "quote":
      return (
        <div className="space-y-2">
          <TextArea label="மேற்கோள் வாக்கியம்" value={block.text} onChange={(text) => onChange({ ...block, text })} />
          <Input label="மேற்கோள் யாருடையது (விருப்பம்)" value={block.attribution ?? ""} onChange={(attribution) => onChange({ ...block, attribution })} />
        </div>
      );

    case "fact":
      return (
        <div className="space-y-2">
          <TextArea label="உறுதிசெய்யப்பட்ட தகவல்" rich value={block.text} onChange={(text) => onChange({ ...block, text })} />
          <SourceFields source={block.source} onChange={(source) => onChange({ ...block, source })} />
        </div>
      );

    case "statement":
      return (
        <div className="space-y-2">
          <TextArea label="அவர் சொன்னது" value={block.text} onChange={(text) => onChange({ ...block, text })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Input label="சொன்னவர் பெயர்" value={block.speaker} onChange={(speaker) => onChange({ ...block, speaker })} />
            <Input label="பதவி (விருப்பம்)" value={block.role ?? ""} onChange={(role) => onChange({ ...block, role })} />
          </div>
          <SourceFields source={block.source} onChange={(source) => onChange({ ...block, source })} />
        </div>
      );

    case "chart":
      return <ChartFields block={block} onChange={onChange} />;

    case "timeline":
      return (
        <div className="space-y-2">
          <Input label="காலவரிசைத் தலைப்பு (விருப்பம்)" value={block.title ?? ""} onChange={(title) => onChange({ ...block, title })} />
          {block.items.map((it, i) => {
            const set = (next: Partial<typeof it>) => onChange({ ...block, items: block.items.map((x, j) => (j === i ? { ...x, ...next } : x)) });
            return (
              <div key={i} className="grid grid-cols-[8rem_minmax(0,1fr)_auto] gap-2">
                <Input label="தேதி" value={it.date} onChange={(date) => set({ date })} />
                <Input label="நடந்தது" value={it.text} onChange={(text) => set({ text })} />
                <RemoveRow onClick={() => onChange({ ...block, items: block.items.filter((_, j) => j !== i) })} />
              </div>
            );
          })}
          <AddRow label="நிகழ்வு சேர்" onClick={() => onChange({ ...block, items: [...block.items, { date: "", text: "" }] })} />
        </div>
      );

    case "image":
      return (
        <div className="grid gap-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
          <ImageDrop src={block.src} name={imageName} onChange={(src) => onChange({ ...block, src })} />
          <div className="space-y-2">
            <Input label="படத்தில் என்ன இருக்கிறது (alt)" value={block.alt} onChange={(alt) => onChange({ ...block, alt })} />
            <Input label="படத்தின் கீழ் வரும் குறிப்பு (விருப்பம்)" value={block.caption ?? ""} onChange={(caption) => onChange({ ...block, caption })} />
            <Input label="படம் எடுத்தவர் / நிறுவனம் (விருப்பம்)" value={block.credit ?? ""} onChange={(credit) => onChange({ ...block, credit })} />
          </div>
        </div>
      );

    case "video": {
      const bad = block.youtubeId.trim() && !parseYouTubeId(block.youtubeId);
      return (
        <div className="space-y-2">
          <Input label="YouTube இணைப்பு" value={block.youtubeId} onChange={(youtubeId) => onChange({ ...block, youtubeId })} />
          {bad && <p className="text-sm font-semibold text-opinion">இது சரியான YouTube இணைப்பு அல்ல.</p>}
          <Input label="வீடியோ தலைப்பு" value={block.title} onChange={(title) => onChange({ ...block, title })} />
        </div>
      );
    }
  }
}

/** Keeps what is typed ("1.", "-") while passing the number up. */
function NumberInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  const shown = Number(text || 0) === value ? text : String(value);
  return (
    <input
      inputMode="decimal"
      aria-label="மதிப்பு"
      placeholder="மதிப்பு"
      value={shown}
      onChange={(e) => {
        const next = e.target.value.replace(/[^\d.-]/g, "");
        setText(next);
        const n = Number(next || 0);
        if (Number.isFinite(n)) onChange(n);
      }}
      className={field}
    />
  );
}

function ChartFields({ block, onChange }: { block: Of<"chart">; onChange: (b: ContentBlock) => void }) {
  const setBar = (i: number, next: Partial<(typeof block.bars)[number]>) =>
    onChange({ ...block, bars: block.bars.map((b, j) => (j === i ? { ...b, ...next } : b)) });
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_7rem]">
        <Input label="வரைபடத் தலைப்பு" value={block.title} onChange={(title) => onChange({ ...block, title })} />
        <Input label="அலகு (₹, %)" value={block.unit ?? ""} onChange={(unit) => onChange({ ...block, unit })} />
      </div>
      {block.bars.map((b, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_6rem_7rem_auto_auto] items-center gap-2">
          <Input label="பெயர்" value={b.label} onChange={(label) => setBar(i, { label })} />
          <NumberInput value={b.value} onChange={(value) => setBar(i, { value })} />
          <Input label="காட்டும் எழுத்து" value={b.display ?? ""} onChange={(display) => setBar(i, { display })} />
          <input
            type="checkbox"
            title="சிறப்பித்துக் காட்டு"
            aria-label="சிறப்பித்துக் காட்டு"
            checked={Boolean(b.highlight)}
            onChange={(e) => setBar(i, { highlight: e.target.checked || undefined })}
            className="size-4 accent-[var(--color-tea)]"
          />
          <RemoveRow onClick={() => onChange({ ...block, bars: block.bars.filter((_, j) => j !== i) })} />
        </div>
      ))}
      <AddRow label="வரிசை சேர்" onClick={() => onChange({ ...block, bars: [...block.bars, { label: "", value: 0 }] })} />
      <Input label="விளக்கக் குறிப்பு (விருப்பம்)" value={block.note ?? ""} onChange={(note) => onChange({ ...block, note })} />
      <SourceFields source={block.source} onChange={(source) => onChange({ ...block, source })} />
    </div>
  );
}
