import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ExternalLink, Mountain, Trophy } from "lucide-react";
import { AppShell, AdminBadge } from "@/components/app-shell";
import { getCommunityData } from "@/lib/data";
import { getRequestContext } from "@/lib/i18n";
import { translate } from "@/lib/messages";

export default async function PlayerProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const { language } = await getRequestContext();
  const { players, towers, preview } = await getCommunityData(language);
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) => translate(language, key, values);
  const player = players.find((item) => item.username.toLowerCase() === decodeURIComponent(username).toLowerCase());
  if (!player) notFound();

  return (
    <AppShell>
      {preview && <div className="preview-inline">{t("playerPreviewUnavailable")}</div>}
      <Link href="/players" className="back-link"><ArrowLeft size={15} /> {t("backToPlayers")}</Link>
      <section className="profile-hero">
        <div className="profile-banner">
          {player.bannerUrl && <Image className="profile-banner-image" src={player.bannerUrl} alt="" fill unoptimized />}
          <span>CLIMBER / {player.username.toUpperCase()}</span>
        </div>
        <div className="profile-main">
          <div className="avatar profile-avatar">{player.avatarUrl ? <Image src={player.avatarUrl} alt="" width={63} height={63} unoptimized /> : player.username.charAt(0).toUpperCase()}</div>
          <div className="profile-identity">
            <div className="profile-name">{player.username}{player.role === "admin" && <AdminBadge />}</div>
            <div className="profile-roblox">@{player.robloxUsername} <span className="profile-separator">·</span> {t("communityClimber")}</div>
          </div>
          {player.robloxUrl && <a className="button button-outline profile-roblox-link" href={player.robloxUrl} target="_blank" rel="noreferrer">{t("robloxProfileLink")} <ExternalLink size={14} /></a>}
        </div>
        {player.bio && <p className="profile-bio">{player.bio}</p>}
      </section>

      <section className="profile-metrics">
        <div className="content-card profile-metric"><span className="eyebrow"><span /> {t("hardestCompletion")}</span><strong>{player.hardest}</strong><small>{t("selfReportedBy")}</small></div>
        <div className="content-card profile-metric"><span className="eyebrow"><span /> {t("totalCompletions")}</span><strong>{String(player.total).padStart(2, "0")}</strong><small>{t("uniqueTowersCompleted")}</small></div>
        <div className="content-card profile-metric"><span className="eyebrow"><span /> {t("communityRank")}</span><strong>#{String(players.findIndex((entry) => entry.id === player.id) + 1).padStart(2, "0")}</strong><small>{t("rankByHardest")}</small></div>
      </section>

      <section className="content-card profile-completions">
        <div className="card-heading"><div><div className="eyebrow"><span /> {t("completionLog")}</div><h2>{t("victories")}</h2></div><span className="count-pill"><Trophy size={14} /> {t("completionCount", { count: player.total })}</span></div>
        <div className="victory-list">
          {towers.filter((tower) => player.completedTowerIds.includes(tower.id)).map((tower) => (
            <Link className="victory-row" href={`/towers/${tower.slug}`} key={tower.id}>
              <span className="victory-icon"><Mountain size={17} /></span><span><strong>{tower.name}</strong><small>{tower.difficulty} · {player.selfReportedTowerIds.includes(tower.id) ? t("selfReported") : t("verified")}</small></span><ArrowUpRight size={15} />
            </Link>
          ))}
          {player.completedTowerIds.length === 0 && <div className="empty-state compact-empty"><Trophy size={20} /><strong>{t("noCompletion")}</strong><span>{t("noVerifiedCompletionForPlayer")}</span></div>}
        </div>
      </section>
    </AppShell>
  );
}
