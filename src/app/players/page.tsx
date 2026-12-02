import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ChevronRight, Search, Users } from "lucide-react";
import { AppShell, AdminBadge } from "@/components/app-shell";
import { PreviewNotice } from "@/components/preview-notice";
import { SectionHeading } from "@/components/section-heading";
import { getRequestContext } from "@/lib/i18n";
import { getCommunityData } from "@/lib/data";
import { translate } from "@/lib/messages";

export default async function PlayersPage() {
  const { language } = await getRequestContext();
  const { players, preview } = await getCommunityData(language);
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) => translate(language, key, values);
  return (
    <AppShell>
      <SectionHeading eyebrow={t("theClimbers")} title={t("playerList")} description={t("playersDescription")} action={<div className="count-pill"><Users size={15} /> {t("playersCount", { count: players.length })}</div>} />
      {preview && <PreviewNotice language={language} />}
      <div className="list-toolbar">
        <div className="search-field"><Search size={16} /><span>{t("sortByHardest")}</span></div>
        <span className="toolbar-note">{t("rankedByHardest")} <i /></span>
      </div>
      <div className="content-card player-table">
        <div className="table-head player-grid"><span>{t("rank")}</span><span>{t("playerColumn")}</span><span>{t("hardestCompletion")}</span><span>{t("verifiedCompletionCount")}</span><span /></div>
        {players.map((player, index) => (
          <Link className="table-row player-grid" href={`/players/${encodeURIComponent(player.username)}`} key={player.id}>
            <span className={`table-rank${index < 3 ? " rank-first" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
            <span className="table-player">
              <span className="avatar">{player.avatarUrl ? <Image src={player.avatarUrl} alt="" width={30} height={30} unoptimized /> : player.username.charAt(0).toUpperCase()}</span>
              <span><strong>{player.username}{player.role === "admin" && <AdminBadge />}</strong><small>@{player.robloxUsername}</small></span>
            </span>
            <span><strong className="table-difficulty">{player.hardest}</strong><small className="table-sub">{t("highestVerifiedCompletion")}</small></span>
            <span className="clear-count">{String(player.total).padStart(2, "0")} <small>{t("completions")}</small></span>
            <ChevronRight size={17} className="row-chevron" />
          </Link>
        ))}
        {players.length === 0 && <div className="empty-state"><Users size={22} /><strong>{t("noPlayers")}</strong><span>{t("firstPlayer")}</span><Link href="/signup">{t("createAccountLink")} <ArrowUpRight size={14} /></Link></div>}
      </div>
      <p className="list-footnote">{t("rankingNote")}</p>
    </AppShell>
  );
}
