import type { Article, Author, Category, Video } from "@/types";

/**
 * The only way pages read content. `SupabaseContentRepository` is used when
 * the Supabase env vars are set; `MockContentRepository` (Markdown files) is
 * the fallback. Both implement this contract, so pages stay unchanged.
 *
 * Nothing here ever returns drafts.
 */
export interface ContentRepository {
  /** Current (published) articles, newest first. Feeds, categories and the homepage use these. */
  getArticles(): Promise<Article[]>;
  /** Older articles moved to the archive, newest first. Listed only on /archive. */
  getArchivedArticles(): Promise<Article[]>;
  /** Published or archived, so old links keep working. */
  getArticleBySlug(slug: string): Promise<Article | null>;
  /** Ids of this week's most-viewed articles, best first. Empty when views aren't available. */
  getTrendingIds(): Promise<string[]>;
  getCategories(): Promise<Category[]>;
  getCategoryBySlug(slug: string): Promise<Category | null>;
  getVideos(): Promise<Video[]>;
  getVideoBySlug(slug: string): Promise<Video | null>;
  getAuthors(): Promise<Author[]>;
}
