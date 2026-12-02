import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Mountain, Trophy, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TowerArt } from "@/components/tower-art";
import { getCommunityData } from "@/lib/data";
import { getRequestContext } from "@/lib/i18n";
import { translate } from "@/lib/messages";

export default async function TowerProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { language } = await getRequestContext();
  const { towers, players, preview } = await getCommunityData(language);
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) => translate(language, key, values);
  const tower = towers.find((item) => item.slug === slug);
  if (!tower) notFound();
  const victors = players.filter((player) => player.completedTowerIds.includes(tower.id));

  return (
    <AppShell>
      {preview && <div className="preview-inline">{t("victorPreviewUnavailable")}</div>}
      <Link href="/towers" className="back-link"><ArrowLeft size={15} /> {t("backToTowerList")}</Link>
      <section className="tower-detail-hero">
        <TowerArt tower={tower} variant="detail" label={`${tower.gameCode} / #${tower.sourceRank ?? "—"}`} language={language} />
        <div className="tower-detail-copy">
          <div className="eyebrow"><span /> {tower.gameCode} · {tower.game}</div>
          <h1>{tower.name}</h1>
          <div className="tower-detail-tags">
            <span className="difficulty-tag">{tower.difficulty} · {tower.difficultyRank?.toFixed(2) ?? "—"}</span>
            <a href={tower.gameUrl} target="_blank" rel="noreferrer" className="button button-outline">{t("robloxGameLink")} <ExternalLink size={14} /></a>
            {tower.sourceUrl && <a href={tower.sourceUrl} target="_blank" rel="noreferrer" className="button button-outline">{t("sclpEntry")} <ExternalLink size={14} /></a>}
          </div>
        </div>
      </section>
      <div className="profile-metrics">
        <div className="content-card profile-metric"><span className="eyebrow"><span /> {t("completionCount", { count: tower.clears })}</span><strong>{String(tower.clears).padStart(2, "0")}</strong><small>{t("confirmedCompletions")}</small></div>
        <div className="content-card profile-metric"><span className="eyebrow"><span /> {t("sclpRank")}</span><strong>#{tower.sourceRank ?? "—"}</strong><small>{tower.difficulty} · {tower.difficultyRank?.toFixed(2) ?? "—"}</small></div>
        <div className="content-card profile-metric"><span className="eyebrow"><span /> {t("location")}</span><strong className="difficulty-metric">{tower.location || "—"}</strong><small>{tower.gameCode} · {tower.game}</small></div>
      </div>
      <section className="content-card profile-completions">
        <div className="card-heading"><div><div className="eyebrow"><span /> {t("theClimbers")}</div><h2>{t("completionList")}</h2></div><span className="count-pill"><Users size={14} /> {t("playersCount", { count: victors.length })}</span></div>
        <div className="victory-list">
          {victors.map((player) => <Link className="victory-row" href={`/players/${encodeURIComponent(player.username)}`} key={player.id}><span className="avatar">{player.username.slice(0, 1).toUpperCase()}</span><span><strong>{player.username}</strong><small>@{player.robloxUsername} · {player.selfReportedTowerIds.includes(tower.id) ? t("selfReported") : t("verified")}</small></span><Trophy size={15} /></Link>)}
          {victors.length === 0 && <div className="empty-state compact-empty"><Mountain size={20} /><strong>{t("noVerifiedCompletionForTower")}</strong><span>{t("selfReportedAppearImmediately")}</span></div>}
        </div>
      </section>
    </AppShell>
  );
}
