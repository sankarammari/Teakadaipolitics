"use client";

import { ExternalLink, FileText, FolderTree, Inbox, LayoutDashboard, LogOut, PlaySquare, Settings, Sigma } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/admin/actions";
import { BrandMark } from "@/components/common/BrandMark";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const links = [
  { href: "/admin", label: "டாஷ்போர்டு", icon: LayoutDashboard },
  { href: "/admin/articles", label: "கட்டுரைகள்", icon: FileText },
  { href: "/admin/categories", label: "பிரிவுகள்", icon: FolderTree },
  { href: "/admin/videos", label: "வீடியோக்கள்", icon: PlaySquare },
  { href: "/admin/messages", label: "செய்திகள் (Inbox)", icon: Inbox },
  { href: "/admin/numbers", label: "எண்கள்", icon: Sigma },
  { href: "/admin/settings", label: "தள அமைப்புகள்", icon: Settings, adminOnly: true },
];

export function AdminNav({ email, role }: { email: string; role: "admin" | "editor" }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <aside className="border-b border-rule bg-card lg:sticky lg:top-0 lg:h-dvh lg:border-b-0 lg:border-r">
      <div className="flex h-full flex-col gap-4 p-4 lg:p-5">
        <div className="flex items-center justify-between gap-3">
          <Link href="/admin" aria-label="Admin முகப்பு">
            <BrandMark size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <form action={signOut} className="lg:hidden">
              <button aria-label="வெளியேறு" title={email} className="grid size-9 place-items-center rounded-full border border-rule hover:border-ink">
                <LogOut className="size-4" aria-hidden />
              </button>
            </form>
          </div>
        </div>

        <nav aria-label="Admin" className="-mx-1 flex gap-1 overflow-x-auto lg:mx-0 lg:flex-col">
          {links.filter((l) => !("adminOnly" in l) || role === "admin").map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={active(href) ? "page" : undefined}
              className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-[0.95rem] font-semibold text-ink-soft hover:bg-paper-deep hover:text-ink aria-[current=page]:bg-night aria-[current=page]:text-on-night"
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          ))}
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-[0.95rem] font-semibold text-ink-soft hover:bg-paper-deep hover:text-ink"
          >
            <ExternalLink className="size-4" aria-hidden />
            தளத்தைப் பார்
          </a>
        </nav>

        <div className="mt-auto hidden border-t border-rule pt-4 text-sm lg:block">
          <p className="truncate font-semibold" title={email}>
            {email}
          </p>
          <p className="text-ink-soft">{role === "admin" ? "Admin" : "Editor"}</p>
          <form action={signOut} className="mt-3">
            <button className="inline-flex items-center gap-2 rounded-full border border-rule px-3.5 py-1.5 font-semibold hover:border-ink">
              <LogOut className="size-4" aria-hidden /> வெளியேறு
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
