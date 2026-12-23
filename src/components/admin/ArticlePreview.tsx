"use client";

import { Monitor, Smartphone } from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArticleBody } from "@/components/article/ArticleBody";
import { KeyPoints } from "@/components/article/KeyPoints";
import { BreakingBadge } from "@/components/common/BreakingBadge";
import { ContentTypeBadge } from "@/components/common/ContentTypeBadge";
import { CoverImage } from "@/components/common/CoverImage";
import { PhotoCredit } from "@/components/common/PhotoCredit";
import type { ArticleInput } from "@/lib/article-input";
import { cleanBlocks } from "@/lib/blocks";

/**
 * The article as readers will see it. It renders into an iframe so the phone
 * view uses the site's real small-screen styles, not just a narrow box.
 */
export function ArticlePreview({ article }: { article: ArticleInput }) {
  const [phone, setPhone] = useState(true);
  const [body, setBody] = useState<HTMLElement | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const { blocks, error } = cleanBlocks(article.content);

  const prepare = () => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    for (const { name, value } of document.documentElement.attributes) {
      // Without data-anim-on nothing waits for a scroll animation
      if (name !== "data-anim-on") doc.documentElement.setAttribute(name, value);
    }
    doc.head.replaceChildren(...[...document.querySelectorAll('link[rel="stylesheet"], style')].map((n) => doc.importNode(n, true)));
    setBody(doc.body);
  };

  const tab = "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-semibold aria-pressed:bg-night aria-pressed:text-on-night";

  return (
    <div className="mt-3">
      <div className="inline-flex rounded-full border border-rule p-0.5">
        <button type="button" aria-pressed={phone} onClick={() => setPhone(true)} className={tab}>
          <Smartphone className="size-4" aria-hidden /> மொபைல்
        </button>
        <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)} className={tab}>
          <Monitor className="size-4" aria-hidden /> கணினி
        </button>
      </div>
      {error && <p className="mt-2 font-semibold text-opinion">{error}</p>}
      <iframe
        ref={frame}
        title="கட்டுரை முன்னோட்டம்"
        srcDoc="<!doctype html><html><head></head><body></body></html>"
        onLoad={prepare}
        className={`mx-auto mt-3 h-[44rem] rounded-xl border border-rule bg-paper ${phone ? "w-full max-w-[390px]" : "w-full"}`}
      />
      {body &&
        createPortal(
          <article className="no-anim px-4 py-6 md:px-8">
            <div className="flex flex-wrap items-center gap-3">
              {article.breakingUntil && Date.parse(article.breakingUntil) > Date.now() && <BreakingBadge />}
              <ContentTypeBadge type={article.contentType} />
            </div>
            <h1 className="headline mt-2 text-[2.1rem] sm:text-[2.7rem]">{article.title || "தலைப்பு"}</h1>
            <p className="mt-4 max-w-3xl font-serif text-xl leading-relaxed text-ink-soft">{article.excerpt}</p>
            {article.coverImage && (
              <figure className="mt-6">
                <CoverImage key={article.coverImage} src={article.coverImage} alt={article.coverAlt} aspect="aspect-[16/9]" sizes="100vw" />
                <figcaption className="mt-2 text-sm text-ink-soft">
                  {article.coverAlt}
                  <PhotoCredit credit={article.coverCredit.author ? article.coverCredit : undefined} />
                </figcaption>
              </figure>
            )}
            <div className="mt-8 max-w-[40rem]">
              <KeyPoints points={article.keyPoints.filter((p) => p.trim())} />
              <ArticleBody blocks={blocks} />
            </div>
          </article>,
          body,
        )}
    </div>
  );
}
