import { licenseUrl } from "@/data/image-credits";
import type { ImageCredit } from "@/types";

/** "படம்: Author / விக்கிமீடியா காமன்ஸ், CC BY-SA 4.0" line under a picture. */
export function PhotoCredit({ credit, className = "" }: { credit?: ImageCredit; className?: string }) {
  if (!credit) return null;
  const license = licenseUrl(credit.license);
  const name = /wikimedia\.org/.test(credit.sourceUrl) ? `${credit.author} / விக்கிமீடியா காமன்ஸ்` : credit.author;
  return (
    <p className={`text-xs text-ink-soft ${className}`}>
      படம்:{" "}
      {credit.sourceUrl ? (
        <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
          {name}
        </a>
      ) : (
        name
      )}
      {credit.license && ", "}
      {license ? (
        <a href={license} target="_blank" rel="noopener noreferrer license" className="underline-offset-2 hover:underline">
          {credit.license}
        </a>
      ) : (
        credit.license
      )}
    </p>
  );
}
