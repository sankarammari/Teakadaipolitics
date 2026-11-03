import { ArrowLeft, ChevronRight, ExternalLink } from "lucide-react";
import Link from "next/link";

type Crumb = { label: string; href?: string };

/**
 * Top of every inner admin page: a clear back button, where you are
 * (breadcrumbs), the page title, and optionally a link to the live page.
 */
export function AdminPageHeader({
  title,
  back,
  crumbs,
  liveHref,
}: {
  title: string;
  back: { href: string; label: string };
  crumbs: Crumb[];
  liveHref?: string | null;
}) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link
          href={back.href}
          className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-card px-4 py-1.5 text-sm font-semibold hover:bg-night hover:text-on-night"
        >
          <ArrowLeft className="size-4" aria-hidden /> {back.label}
        </Link>
        <nav aria-label="இருப்பிடம்" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
            <li>
              <Link href="/admin" className="hover:text-ink hover:underline">
                டாஷ்போர்டு
              </Link>
            </li>
            {crumbs.map((c) => (
              <li key={c.label} className="flex min-w-0 items-center gap-1">
                <ChevronRight className="size-3.5 shrink-0" aria-hidden />
                {c.href ? (
                  <Link href={c.href} className="hover:text-ink hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="max-w-[28ch] truncate font-semibold text-ink">
                    {c.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <h1 className="headline text-[2rem]">{title}</h1>
        {liveHref && (
          <a
            href={liveHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-tea hover:underline"
          >
            <ExternalLink className="size-4" aria-hidden /> தளத்தில் பார்
          </a>
        )}
      </div>
    </div>
  );
}
