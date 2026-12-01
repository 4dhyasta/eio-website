import { ExternalLink } from "lucide-react";
import type { Tower } from "@/lib/data";

export function TowerArt({
  tower,
  variant,
  label,
  badge,
}: {
  tower: Tower;
  variant: "card" | "detail";
  label: string;
  badge?: string;
}) {
  return (
    <div className={`tower-art tower-art-${variant}`}>
      <div className="tower-art-missing">
        <strong>{tower.gameCode}</strong>
        {tower.wikiImagePage ? (
          <a href={tower.wikiImagePage.sourceUrl} target="_blank" rel="noreferrer">
            Lihat gambar di {tower.wikiImagePage.wikiName} <ExternalLink size={12} />
          </a>
        ) : (
          <span>Gambar belum tersedia di wiki</span>
        )}
      </div>
      <span className="tower-art-label">{label}</span>
      {badge && <span className="difficulty-tag tower-art-badge">{badge}</span>}
    </div>
  );
}
