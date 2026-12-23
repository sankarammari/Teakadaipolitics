import { Zap } from "lucide-react";

/** Shown until the end time an editor sets on the article. */
export function BreakingBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#b3261e] px-2.5 py-0.5 text-xs font-bold text-white">
      <Zap className="size-3" fill="currentColor" aria-hidden /> முக்கியச் செய்தி
    </span>
  );
}
