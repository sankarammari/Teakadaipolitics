import { parseYouTubeId } from "@/lib/youtube";
import type { ContentBlock, SourceLink } from "@/types";

/*
 * Checks and tidies article blocks before they are saved. The block editor
 * uses it for the live preview and the server action uses it again, so a bad
 * block (unknown image host, unsafe link) can never reach a public page.
 */

export const isHttpUrl = (s: string) => {
  try {
    return ["http:", "https:"].includes(new URL(s).protocol);
  } catch {
    return false;
  }
};

/** Pictures must come from this site or its Supabase media bucket; next/image refuses other hosts. */
export function isAllowedImage(src: string): boolean {
  if (/^\/(?!\/)/.test(src)) return true;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return Boolean(base && src.startsWith(`${base.replace(/\/$/, "")}/storage/v1/object/public/`));
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const opt = (v: unknown) => str(v) || undefined;

class BlockError extends Error {}

function source(value: unknown, name: string): SourceLink | undefined {
  const s = (value ?? {}) as Partial<SourceLink>;
  const label = str(s.label);
  const url = str(s.url);
  if (!label && !url) return undefined;
  if (!label || !isHttpUrl(url)) throw new BlockError(`${name}: ஆதாரத்துக்குப் பெயரும் https இணைப்பும் தேவை.`);
  return { label, url };
}

/** The tidied block, or null when it is empty and can be left out. */
function cleanBlock(raw: unknown): ContentBlock | null {
  const b = (raw ?? {}) as Record<string, unknown>;
  const text = str(b.text);
  switch (b.type) {
    case "paragraph":
      return text ? { type: "paragraph", text } : null;
    case "heading":
      return text ? { type: "heading", level: b.level === 3 ? 3 : 2, text } : null;
    case "list": {
      const items = (Array.isArray(b.items) ? b.items : []).map(str).filter(Boolean);
      return items.length ? { type: "list", ordered: b.ordered ? true : undefined, items } : null;
    }
    case "quote":
      return text ? { type: "quote", text, attribution: opt(b.attribution) } : null;
    case "fact":
      return text ? { type: "fact", text, source: source(b.source, "தகவல்") } : null;
    case "statement": {
      if (!text) return null;
      const speaker = str(b.speaker);
      if (!speaker) throw new BlockError("கூற்று: சொன்னவர் பெயர் தேவை.");
      return { type: "statement", text, speaker, role: opt(b.role), source: source(b.source, "கூற்று") };
    }
    case "chart": {
      const bars = (Array.isArray(b.bars) ? b.bars : [])
        .map((x: Record<string, unknown>) => ({
          label: str(x?.label),
          value: Number(x?.value),
          display: opt(x?.display),
          highlight: x?.highlight ? true : undefined,
        }))
        .filter((x) => x.label);
      const title = str(b.title);
      if (!title && !bars.length) return null;
      if (!title || !bars.length) throw new BlockError("வரைபடம்: தலைப்பும் குறைந்தது ஒரு வரிசையும் தேவை.");
      if (bars.some((x) => !Number.isFinite(x.value))) throw new BlockError("வரைபடம்: மதிப்பு எண்ணாக இருக்க வேண்டும்.");
      return { type: "chart", title, unit: opt(b.unit), bars, note: opt(b.note), source: source(b.source, "வரைபடம்") };
    }
    case "timeline": {
      const items = (Array.isArray(b.items) ? b.items : [])
        .map((x: Record<string, unknown>) => ({ date: str(x?.date), text: str(x?.text) }))
        .filter((x) => x.date || x.text);
      return items.length ? { type: "timeline", title: opt(b.title), items } : null;
    }
    case "image": {
      const src = str(b.src);
      if (!src) return null;
      if (!isAllowedImage(src)) throw new BlockError("படம்: admin-ல் பதிவேற்றிய படத்தை மட்டும் பயன்படுத்துங்கள்.");
      return { type: "image", src, alt: str(b.alt), caption: opt(b.caption), credit: opt(b.credit) };
    }
    case "video": {
      const link = str(b.youtubeId);
      if (!link) return null;
      const id = parseYouTubeId(link);
      if (!id) throw new BlockError("வீடியோ: சரியான YouTube இணைப்பு தேவை.");
      return { type: "video", youtubeId: id, title: str(b.title) };
    }
    default:
      throw new BlockError("தெரியாத பகுதி வகை.");
  }
}

export function cleanBlocks(raw: unknown): { blocks: ContentBlock[]; error: string | null } {
  const blocks: ContentBlock[] = [];
  let error: string | null = null;
  for (const [i, item] of (Array.isArray(raw) ? raw : []).entries()) {
    try {
      const block = cleanBlock(item);
      if (block) blocks.push(block);
    } catch (e) {
      if (!(e instanceof BlockError)) throw e;
      error ??= `பகுதி ${i + 1}: ${e.message}`;
    }
  }
  return { blocks, error };
}
