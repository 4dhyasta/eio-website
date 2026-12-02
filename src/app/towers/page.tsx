import Link from "next/link";
import { ArrowUpRight, ExternalLink, Mountain, Search, Trophy } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PreviewNotice } from "@/components/preview-notice";
import { SectionHeading } from "@/components/section-heading";
import { TowerArt } from "@/components/tower-art";
import { GAMES } from "@/lib/games";
import { getCommunityData } from "@/lib/data";
import { getRequestContext } from "@/lib/i18n";
import { translate } from "@/lib/messages";

type TowerSearchParams = { game?: string; search?: string };

export default async function TowersPage({ searchParams }: { searchParams: Promise<TowerSearchParams> }) {
  const params = await searchParams;
  const { language } = await getRequestContext();
  const { towers, preview } = await getCommunityData(language);
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) => translate(language, key, values);
  const selectedGame = GAMES.find((game) => game.code === params.game) ?? GAMES[0];
  const search = (params.search ?? "").trim().toLocaleLowerCase();
  const selectedTowers = towers
    .filter((tower) => tower.gameCode === selectedGame.code)
    .filter((tower) => !search || tower.name.toLocaleLowerCase().includes(search))
    .sort((a, b) => (b.difficultyRank ?? 0) - (a.difficultyRank ?? 0) || a.name.localeCompare(b.name));

  return (
    <AppShell>
      <SectionHeading eyebrow={t("towerListEyebrow")} title={t("towerList")} action={<div className="count-pill"><Mountain size={15} /> {t("towersCount", { count: selectedTowers.length })}</div>} />
      {preview && <PreviewNotice language={language} />}

      <nav className="game-tabs" aria-label={t("filterGame")}>
        {GAMES.map((game) => {
          const count = towers.filter((tower) => tower.gameCode === game.code).length;
          return (
            <Link className={`game-tab${selectedGame.code === game.code ? " active" : ""}`} href={`/towers?game=${game.code}`} key={game.code}>
              <span>{game.code}</span><strong>{game.name}</strong><small>{t("towersCount", { count })}</small>
            </Link>
          );
        })}
      </nav>

      <div className="list-toolbar">
        <form action="/towers" method="get" className="tower-search">
          <input type="hidden" name="game" value={selectedGame.code} />
          <label className="search-field"><Search size={16} /><input type="search" name="search" defaultValue={params.search ?? ""} placeholder={t("searchTowers")} /></label>
          <button type="submit" className="button button-outline">{t("search")}</button>
        </form>
        <a className="toolbar-note" href="https://sclp.pro/?page=towers" target="_blank" rel="noreferrer">{t("sourceSclp")} <ExternalLink size={13} /></a>
      </div>

      <div className="tower-card-grid">
        {selectedTowers.map((tower) => (
          <article className="content-card tower-card" key={tower.id}>
            <TowerArt
              tower={tower}
              variant="card"
              label={`#${tower.sourceRank ?? "—"} · ${tower.gameCode}`}
              badge={`${tower.difficulty} · ${tower.difficultyRank?.toFixed(2) ?? "—"}`}
              language={language}
            />
            <div className="tower-card-body">
              <span className="eyebrow"><span /> {tower.game}</span>
              <h2>{tower.name}</h2>
              <div className="tower-card-meta">
                <span>{tower.location || "—"}</span>
                <span><Trophy size={14} /> {tower.clears} {t("victors")}</span>
              </div>
              <div className="tower-card-links">
                <Link className="tower-card-link" href={`/towers/${tower.slug}`}>{t("towerProfileLink")} <ArrowUpRight size={15} /></Link>
                <a className="tower-source-link" href={tower.gameUrl} target="_blank" rel="noreferrer">Roblox <ExternalLink size={13} /></a>
              </div>
            </div>
          </article>
        ))}
        {selectedTowers.length === 0 && <div className="content-card tower-empty"><strong>{t("noMatchingTower")}</strong></div>}
      </div>
    </AppShell>
  );
}
