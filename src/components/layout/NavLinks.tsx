"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  label: string;
  href: string;
}

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();
  return (
    // One line always: tighter spacing on smaller desktops, and scroll rather than wrap if it still doesn't fit.
    <ul className="flex min-w-0 items-center gap-x-4 overflow-x-auto [scrollbar-width:none] xl:gap-x-6">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`block whitespace-nowrap border-b-[3px] py-3 text-[0.9rem] font-semibold transition-colors xl:text-[0.95rem] ${
                active ? "border-tea text-ink" : "border-transparent text-ink-soft hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
