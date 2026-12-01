import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ChevronRight, Search, Users } from "lucide-react";
import { AppShell, AdminBadge } from "@/components/app-shell";
import { PreviewNotice } from "@/components/preview-notice";
import { SectionHeading } from "@/components/section-heading";
import { getCommunityData } from "@/lib/data";

export default async function PlayersPage() {
  const { players, preview } = await getCommunityData();
  return (
    <AppShell>
      <SectionHeading eyebrow="THE CLIMBERS" title="Player list" description="Kenali para climber dan lihat completion tersulit yang sudah terverifikasi." action={<div className="count-pill"><Users size={15} /> {players.length} players</div>} />
      {preview && <PreviewNotice />}
      <div className="list-toolbar">
        <div className="search-field"><Search size={16} /><span>Urutkan berdasarkan hardest completion</span></div>
        <span className="toolbar-note">RANKED BY HARDEST <i /></span>
      </div>
      <div className="content-card player-table">
        <div className="table-head player-grid"><span>RANK</span><span>PLAYER</span><span>HARDEST COMPLETION</span><span>VERIFIED CLEARS</span><span /></div>
        {players.map((player, index) => (
          <Link className="table-row player-grid" href={`/players/${encodeURIComponent(player.username)}`} key={player.id}>
            <span className={`table-rank${index < 3 ? " rank-first" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
            <span className="table-player">
              <span className="avatar">{player.avatarUrl ? <Image src={player.avatarUrl} alt="" width={30} height={30} unoptimized /> : player.username.charAt(0).toUpperCase()}</span>
              <span><strong>{player.username}{player.role === "admin" && <AdminBadge />}</strong><small>@{player.robloxUsername}</small></span>
            </span>
            <span><strong className="table-difficulty">{player.hardest}</strong><small className="table-sub">Highest verified clear</small></span>
            <span className="clear-count">{String(player.total).padStart(2, "0")} <small>clears</small></span>
            <ChevronRight size={17} className="row-chevron" />
          </Link>
        ))}
        {players.length === 0 && <div className="empty-state"><Users size={22} /><strong>Belum ada player terdaftar</strong><span>Jadilah climber pertama yang bergabung.</span><Link href="/signup">Buat akun <ArrowUpRight size={14} /></Link></div>}
      </div>
      <p className="list-footnote">* Hanya completion yang sudah diverifikasi admin yang memengaruhi ranking.</p>
    </AppShell>
  );
}
