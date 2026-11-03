import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin · Teakadai Politics" },
  robots: { index: false, follow: false },
};

// Everything under /admin depends on the signed-in user, so never prerender it
export const dynamic = "force-dynamic";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-paper-deep/60">{children}</div>;
}
