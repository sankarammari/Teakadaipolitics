import { ArrowUp } from "lucide-react";
import { Footer } from "./Footer";
import { Header } from "./Header";

/** Public-site chrome: header, main content, footer and back-to-top. Not used by /admin. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <a
        href="#top"
        className="to-top fixed bottom-5 right-5 z-30 grid size-12 place-items-center rounded-full bg-night text-on-night shadow-lg hover:bg-tea"
      >
        <ArrowUp className="size-5" aria-hidden />
        <span className="sr-only">மேலே செல்ல</span>
      </a>
    </>
  );
}
