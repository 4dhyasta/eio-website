import Image from "next/image";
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
  const imageSource = tower.wikiImagePage;
  const imageUrl = imageSource?.imageUrl;
  return (
    <div className={`tower-art tower-art-${variant}${imageUrl ? " tower-art-has-image" : ""}`}>
      {imageUrl && imageSource ? (
        <>
          <Image
            className="tower-art-image"
            src={imageUrl}
            alt={`${tower.name} tower`}
            fill
            sizes={variant === "card" ? "(max-width: 850px) 100vw, 33vw" : "(max-width: 850px) 100vw, 50vw"}
            unoptimized
          />
          <a className="tower-art-source" href={imageSource.sourceUrl} target="_blank" rel="noreferrer">
            {imageSource.wikiName} <ExternalLink size={12} />
          </a>
        </>
      ) : (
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
      )}
      <span className="tower-art-label">{label}</span>
      {badge && <span className="difficulty-tag tower-art-badge">{badge}</span>}
    </div>
  );
}
