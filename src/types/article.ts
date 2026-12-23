import type { Author } from "./author";
import type { ImageCredit } from "./image";

export type ContentType = "news" | "analysis" | "opinion";
/** "archived": still public (old links work), listed only on /archive. */
export type PublishStatus = "draft" | "published" | "archived";

/** A source the article relies on. Shown in the "Sources" list under the body. */
export interface SourceLink {
  label: string;
  url: string;
}

/**
 * Article bodies are stored as typed blocks instead of HTML so the same
 * renderer works for mock data now and for API (rich-text JSON) later.
 * `fact` and `statement` exist so reporting, attributed quotes and opinion
 * are visually distinct on the page.
 */
export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "quote"; text: string; attribution?: string }
  | { type: "fact"; text: string; source?: SourceLink }
  | {
      type: "statement";
      text: string;
      speaker: string;
      role?: string;
      source?: SourceLink;
    }
  /** Horizontal bar chart; bars grow in when scrolled into view. */
  | {
      type: "chart";
      title: string;
      unit?: string;
      bars: { label: string; value: number; display?: string; highlight?: boolean }[];
      note?: string;
      source?: SourceLink;
    }
  /** Dated sequence of events, oldest first. */
  | { type: "timeline"; title?: string; items: { date: string; text: string }[] }
  /** Picture inside the article. `credit` is a plain photographer/agency line. */
  | { type: "image"; src: string; alt: string; caption?: string; credit?: string }
  /** YouTube video, loaded only when the reader presses play. */
  | { type: "video"; youtubeId: string; title: string };

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: ContentBlock[];
  coverImage: string;
  coverAlt: string;
  coverCredit?: ImageCredit;
  /** Category id (see `Category.id`). */
  category: string;
  tags: string[];
  author: Author;
  publishedAt: string;
  updatedAt?: string;
  readingTime: number;
  featured: boolean;
  status: PublishStatus;
  contentType: ContentType;
  sources?: SourceLink[];
  /** Breaking-news label; the editor sets when it ends. */
  breaking?: boolean;
  /** "In brief" points shown above the body. */
  keyPoints?: string[];
  /** Article ids an editor picked for "read next"; the rest are filled automatically. */
  relatedIds?: string[];
  seoTitle?: string;
  seoDescription?: string;
  /** Editor's ranking for the "Bench talk" list, used after articles ranked by real views. */
  trendingScore?: number;
}
