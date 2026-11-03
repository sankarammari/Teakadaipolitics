import { SiteShell } from "@/components/layout/SiteShell";

// Public pages are cached and rebuilt in the background at most every 5 minutes.
// Saving in /admin refreshes them immediately (revalidatePath in admin/actions.ts).
export const revalidate = 300;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
