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

/**
 * Most-viewed articles of the last 7 days, topped up by the editor's ranking.
 * `byViews` is true only when every article listed earned its place by views,
 * so the page never claims "most read" for an editor's pick.
 */
export async function getTrending(limit = 5): Promise<{ articles: Article[]; byViews: boolean }> {
  const [all, ids] = await Promise.all([repository.getArticles(), repository.getTrendingIds()]);
  const byId = new Map(all.map((a) => [a.id, a]));
  const viewed = ids.map((id) => byId.get(id)).filter((a): a is Article => Boolean(a));
  const rest = all.filter((a) => !ids.includes(a.id)).sort((a, b) => (b.trendingScore ?? 0) - (a.trendingScore ?? 0));
  const articles = [...viewed, ...rest].slice(0, limit);
  return { articles, byViews: articles.length > 0 && viewed.length >= articles.length };
}

/** The editor's picks first, then same category and shared tags, excluding the article itself. */
export async function getRelatedArticles(article: Article, limit = 3): Promise<Article[]> {
  const score = (other: Article) =>
    (other.category === article.category ? 2 : 0) +
    other.tags.filter((t) => article.tags.includes(t)).length;

  const others = (await getAllPublicArticles()).filter((a) => a.id !== article.id);
  const picked = (article.relatedIds ?? []).map((id) => others.find((a) => a.id === id)).filter((a): a is Article => Boolean(a));

  const automatic = others
    .filter((a) => a.status === "published" && !picked.includes(a))
    .map((a) => ({ a, s: score(a) }))
    .filter(({ s }) => s > 0)
    .sort((x, y) => y.s - x.s)
    .map(({ a }) => a);
  return [...picked, ...automatic].slice(0, limit);
}

export async function getRelatedVideos(video: Video, limit = 3): Promise<Video[]> {
  const all = (await repository.getVideos()).filter((v) => v.id !== video.id);
  const same = all.filter((v) => v.category === video.category);
  return [...same, ...all.filter((v) => v.category !== video.category)].slice(0, limit);
}

export async function getCategoryMap() {
  return new Map((await repository.getCategories()).map((c) => [c.id, c]));
}
