import { ExternalLink } from "lucide-react";
import type { Tower } from "@/lib/data";
import { translate, type Language } from "@/lib/messages";

export function TowerArt({
  tower,
  variant,
  label,
  badge,
  language,
}: {
  tower: Tower;
  variant: "card" | "detail";
  label: string;
  badge?: string;
  language: Language;
}) {
  return (
    <div className={`tower-art tower-art-${variant}`}>
      <div className="tower-art-missing">
        <strong>{tower.gameCode}</strong>
        {tower.wikiImagePage ? (
          <a href={tower.wikiImagePage.sourceUrl} target="_blank" rel="noreferrer">
            {translate(language, "viewImageAt")} {tower.wikiImagePage.wikiName} <ExternalLink size={12} />
          </a>
        ) : (
          <span>{translate(language, "wikiImageUnavailable")}</span>
        )}
      </div>
      <span className="tower-art-label">{label}</span>
      {badge && <span className="difficulty-tag tower-art-badge">{badge}</span>}
    </div>
  );
}
