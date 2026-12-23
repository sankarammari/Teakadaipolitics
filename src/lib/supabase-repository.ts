import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { authorById } from "@/data/authors";
import { estimateReadingTime } from "@/lib/markdown";
import type { Article, Category, ContentBlock, ImageCredit, SourceLink, Video } from "@/types";
import type { ContentRepository } from "./repository";
import type { Database } from "./supabase/database.types";

/*
 * Reads the public site's content from Supabase with the publishable key.
 * Row Level Security only lets anonymous readers see published articles,
 * published videos and active categories, so drafts can never leak here.
 *
 * Categories are exposed by slug (Category.id = slug, Article.category = slug)
 * so pages and components written for the Markdown data keep working.
 */

function client() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const credit = (value: unknown): ImageCredit | undefined => {
  const c = value as Partial<ImageCredit> | null;
  return c?.author ? { author: c.author, license: c.license ?? "", sourceUrl: c.sourceUrl ?? "" } : undefined;
};

const fail = (what: string, error: { message: string }): never => {
  throw new Error(`Supabase: could not load ${what}: ${error.message}`);
};

// cache(): a page calls these several times while rendering; hit the database once per render.
// Published and archived together (one query); the class below splits them.
const loadPublicArticles = cache(async (): Promise<Article[]> => {
  const { data, error } = await client()
    .from("articles")
    .select("*, categories!inner(slug, is_active), article_tags(tags(name))")
    .in("status", ["published", "archived"])
    .eq("categories.is_active", true)
    .order("published_at", { ascending: false });
  if (error) fail("articles", error);

  return (data ?? []).map((a) => {
    const content = (a.content ?? []) as unknown as ContentBlock[];
    return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    content,
    coverImage: a.cover_image ?? "",
    coverAlt: a.cover_alt ?? "",
    coverCredit: credit(a.cover_credit),
    category: a.categories.slug,
    tags: a.article_tags.map((t) => t.tags?.name).filter((n): n is string => Boolean(n)),
    author: authorById("a-desk"),
    publishedAt: a.published_at!,
    updatedAt: a.updated_at,
    readingTime: a.reading_time ?? estimateReadingTime(content),
    featured: a.is_featured,
    status: a.status === "archived" ? ("archived" as const) : ("published" as const),
    contentType: a.content_type,
    sources: (a.sources ?? []) as unknown as SourceLink[],
    trendingScore: a.trending_score,
    breaking: Boolean(a.breaking_until && Date.parse(a.breaking_until) > Date.now()),
    // ?? []: these columns are missing until the article_tools migration has run
    keyPoints: (a.key_points ?? []) as unknown as string[],
    relatedIds: a.related_ids ?? [],
    seoTitle: a.seo_title ?? undefined,
    seoDescription: a.seo_description ?? undefined,
    };
  });
});

// Views are a nicety: if they can't be read the editor's ranking is used instead
const loadTrendingIds = cache(async (): Promise<string[]> => {
  const { data, error } = await client().rpc("trending_article_ids");
  return error ? [] : (data ?? []).map((r) => r.article_id);
});

const loadCategories = cache(async (): Promise<Category[]> => {
  const { data, error } = await client().from("categories").select("name, slug, description").eq("is_active", true).order("sort_order");
  if (error) fail("categories", error);
  return (data ?? []).map((c) => ({ id: c.slug, name: c.name, slug: c.slug, description: c.description }));
});

const loadVideos = cache(async (): Promise<Video[]> => {
  const { data, error } = await client()
    .from("videos")
    .select("*, categories!inner(slug, is_active)")
    .eq("is_published", true)
    .eq("categories.is_active", true)
    .order("published_at", { ascending: false });
  if (error) fail("videos", error);

  return (data ?? []).map((v) => ({
    id: v.id,
    slug: v.slug,
    title: v.title,
    description: v.description,
    youtubeVideoId: v.youtube_video_id,
    channelName: v.channel_name,
    thumbnail: v.thumbnail ?? "",
    thumbnailCredit: credit(v.thumbnail_credit),
    category: v.categories.slug,
    publishedAt: v.published_at,
    featured: v.is_featured,
    durationLabel: v.duration_label ?? undefined,
  }));
});

export class SupabaseContentRepository implements ContentRepository {
  async getArticles() {
    return (await loadPublicArticles()).filter((a) => a.status === "published");
  }

  async getArchivedArticles() {
    return (await loadPublicArticles()).filter((a) => a.status === "archived");
  }

  async getArticleBySlug(slug: string) {
    return (await loadPublicArticles()).find((a) => a.slug === slug) ?? null;
  }

  getTrendingIds() {
    return loadTrendingIds();
  }

  getCategories() {
    return loadCategories();
  }

  async getCategoryBySlug(slug: string) {
    return (await loadCategories()).find((c) => c.slug === slug) ?? null;
  }

  getVideos() {
    return loadVideos();
  }

  async getVideoBySlug(slug: string) {
    return (await loadVideos()).find((v) => v.slug === slug) ?? null;
  }

  async getAuthors() {
    return [authorById("a-desk")];
  }
}
