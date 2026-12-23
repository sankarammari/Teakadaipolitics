import { cleanBlocks } from "@/lib/blocks";
import type { Enums, Tables } from "@/lib/supabase/database.types";
import type { ContentBlock, ImageCredit, SourceLink } from "@/types";

/** What the admin article form edits and saveArticle() receives. */
export interface ArticleInput {
  id?: string;
  /** updated_at when the form was loaded; saving fails if someone else saved since. */
  updatedAt?: string;
  slug: string;
  title: string;
  excerpt: string;
  content: ContentBlock[];
  keyPoints: string[];
  contentType: Enums<"content_type">;
  categoryId: string;
  status: Enums<"article_status">;
  isFeatured: boolean;
  breakingUntil: string | null;
  trendingScore: number;
  publishedAt: string | null;
  coverImage: string;
  coverAlt: string;
  coverCredit: ImageCredit;
  seoTitle: string;
  seoDescription: string;
  sources: SourceLink[];
  tags: string[];
  relatedIds: string[];
}

const NO_CREDIT: ImageCredit = { author: "", license: "", sourceUrl: "" };

export const emptyArticle = (categoryId = ""): ArticleInput => ({
  slug: "",
  title: "",
  excerpt: "",
  content: [],
  keyPoints: [],
  contentType: "news",
  categoryId,
  status: "draft",
  isFeatured: false,
  breakingUntil: null,
  trendingScore: 0,
  publishedAt: null,
  coverImage: "",
  coverAlt: "",
  coverCredit: NO_CREDIT,
  seoTitle: "",
  seoDescription: "",
  sources: [],
  tags: [],
  relatedIds: [],
});

type ArticleRow = Tables<"articles">;

/** The parts of an article that version history covers. */
export function versionedFields(row: ArticleRow) {
  return {
    title: row.title,
    excerpt: row.excerpt,
    content: (row.content ?? []) as unknown as ContentBlock[],
    // ?? []: the column is missing until the article_tools migration has run
    keyPoints: (row.key_points ?? []) as unknown as string[],
    coverImage: row.cover_image ?? "",
    coverAlt: row.cover_alt,
    coverCredit: { ...NO_CREDIT, ...((row.cover_credit ?? {}) as Partial<ImageCredit>) },
    seoTitle: row.seo_title ?? "",
    seoDescription: row.seo_description ?? "",
    sources: (row.sources ?? []) as unknown as SourceLink[],
  };
}

export const rowToInput = (row: ArticleRow, tags: string[]): ArticleInput => ({
  ...versionedFields(row),
  id: row.id,
  updatedAt: row.updated_at,
  slug: row.slug,
  contentType: row.content_type,
  categoryId: row.category_id,
  status: row.status,
  isFeatured: row.is_featured,
  breakingUntil: row.breaking_until ?? null,
  trendingScore: row.trending_score,
  publishedAt: row.published_at,
  tags,
  relatedIds: row.related_ids ?? [],
});

export interface Check {
  label: string;
  ok: boolean;
  /** Required checks stop publishing; the others are advice. */
  required: boolean;
}

/** The "ready to publish?" list. Shown in the form and enforced again on the server. */
export function publishChecks(a: ArticleInput): Check[] {
  const { blocks, error } = cleanBlocks(a.content);
  const images = blocks.filter((b) => b.type === "image");
  return [
    { label: "தலைப்பு", ok: Boolean(a.title.trim()), required: true },
    { label: "Slug (இணைய முகவரி)", ok: Boolean(a.slug.trim()), required: true },
    { label: "பிரிவு", ok: Boolean(a.categoryId), required: true },
    { label: "சுருக்கம்", ok: Boolean(a.excerpt.trim()), required: true },
    { label: "கட்டுரை உள்ளடக்கம்", ok: blocks.length > 0 && !error, required: true },
    { label: "அட்டைப் படம்", ok: Boolean(a.coverImage), required: false },
    { label: "எல்லாப் படங்களுக்கும் விளக்கம் (alt)", ok: (!a.coverImage || Boolean(a.coverAlt.trim())) && images.every((b) => b.alt), required: false },
    { label: "குறைந்தது ஒரு ஆதாரம்", ok: a.sources.some((s) => s.url.trim()), required: false },
    { label: "குறிச்சொற்கள்", ok: a.tags.length > 0, required: false },
  ];
}
