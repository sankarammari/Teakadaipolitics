import type { Article, ContentType, Video } from "@/types";
import { MockContentRepository } from "./mock-repository";
import type { ContentRepository } from "./repository";
import { SupabaseContentRepository } from "./supabase-repository";

/*
 * Content comes from Supabase (edited in /admin) whenever the Supabase env vars
 * are set. Without them (e.g. a fresh clone) the site falls back to the
 * Markdown files in content/articles so it still builds and runs.
 */
export const usingSupabase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

export const repository: ContentRepository = usingSupabase ? new SupabaseContentRepository() : new MockContentRepository();

/** Current and archived articles, for search, saved items, credits and the sitemap. */
export async function getAllPublicArticles(): Promise<Article[]> {
  const [current, archived] = await Promise.all([repository.getArticles(), repository.getArchivedArticles()]);
  return [...current, ...archived];
}

export async function getArticlesByCategory(categoryId: string): Promise<Article[]> {
  return (await repository.getArticles()).filter((a) => a.category === categoryId);
}

/**
 * Current pieces of these types first, then archived ones. Analysis and opinion
 * age more slowly than news, so the analysis section never goes empty after a
 * round of archiving.
 */
export async function getArticlesByType(...types: ContentType[]): Promise<Article[]> {
  const [current, archived] = await Promise.all([repository.getArticles(), repository.getArchivedArticles()]);
  return [...current, ...archived].filter((a) => types.includes(a.contentType));
}

export async function getTrendingArticles(limit = 5): Promise<Article[]> {
  return [...(await repository.getArticles())]
    .sort((a, b) => (b.trendingScore ?? 0) - (a.trendingScore ?? 0))
    .slice(0, limit);
}

/** Same category first, then shared tags, excluding the article itself. */
export async function getRelatedArticles(article: Article, limit = 3): Promise<Article[]> {
  const score = (other: Article) =>
    (other.category === article.category ? 2 : 0) +
    other.tags.filter((t) => article.tags.includes(t)).length;

  return (await repository.getArticles())
    .filter((a) => a.id !== article.id)
    .map((a) => ({ a, s: score(a) }))
    .filter(({ s }) => s > 0)
    .sort((x, y) => y.s - x.s)
    .slice(0, limit)
    .map(({ a }) => a);
}

export async function getRelatedVideos(video: Video, limit = 3): Promise<Video[]> {
  const all = (await repository.getVideos()).filter((v) => v.id !== video.id);
  const same = all.filter((v) => v.category === video.category);
  return [...same, ...all.filter((v) => v.category !== video.category)].slice(0, limit);
}

export async function getCategoryMap() {
  return new Map((await repository.getCategories()).map((c) => [c.id, c]));
}
