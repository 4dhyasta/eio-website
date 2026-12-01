import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ExternalLink, Mountain, Trophy } from "lucide-react";
import { AppShell, AdminBadge } from "@/components/app-shell";
import { getCommunityData } from "@/lib/data";

export default async function PlayerProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const { players, towers, preview } = await getCommunityData();
  const player = players.find((item) => item.username.toLowerCase() === decodeURIComponent(username).toLowerCase());
  if (!player) notFound();

  return (
    <AppShell>
      {preview && <div className="preview-inline">Mode preview · Data player belum tersedia.</div>}
      <Link href="/players" className="back-link"><ArrowLeft size={15} /> Kembali ke player list</Link>
      <section className="profile-hero">
        <div className="profile-banner"><span>CLIMBER / {player.username.toUpperCase()}</span></div>
        <div className="profile-main">
          <div className="avatar profile-avatar">{player.avatarUrl ? <Image src={player.avatarUrl} alt="" width={63} height={63} unoptimized /> : player.username.charAt(0).toUpperCase()}</div>
          <div className="profile-identity">
            <div className="profile-name">{player.username}{player.role === "admin" && <AdminBadge />}</div>
            <div className="profile-roblox">@{player.robloxUsername} <span className="profile-separator">·</span> Community climber</div>
          </div>
          {player.robloxUrl && <a className="button button-outline profile-roblox-link" href={player.robloxUrl} target="_blank" rel="noreferrer">Roblox profile <ExternalLink size={14} /></a>}
        </div>
        {player.bio && <p className="profile-bio">{player.bio}</p>}
      </section>

      <section className="profile-metrics">
        <div className="content-card profile-metric"><span className="eyebrow"><span /> HARDEST CLEAR</span><strong>{player.hardest}</strong><small>Verified by an admin</small></div>
        <div className="content-card profile-metric"><span className="eyebrow"><span /> TOTAL CLEARS</span><strong>{String(player.total).padStart(2, "0")}</strong><small>Unique towers conquered</small></div>
        <div className="content-card profile-metric"><span className="eyebrow"><span /> COMMUNITY RANK</span><strong>#{String(players.findIndex((entry) => entry.id === player.id) + 1).padStart(2, "0")}</strong><small>By hardest verified completion</small></div>
      </section>

      <section className="content-card profile-completions">
        <div className="card-heading"><div><div className="eyebrow"><span /> COMPLETION LOG</div><h2>Victories</h2></div><span className="count-pill"><Trophy size={14} /> {player.total} verified</span></div>
        <div className="victory-list">
          {towers.filter((tower) => player.completedTowerIds.includes(tower.id)).map((tower) => (
            <Link className="victory-row" href={`/towers/${tower.slug}`} key={tower.id}>
              <span className="victory-icon"><Mountain size={17} /></span><span><strong>{tower.name}</strong><small>{tower.difficulty} · Verified clear</small></span><ArrowUpRight size={15} />
            </Link>
          ))}
          {player.completedTowerIds.length === 0 && <div className="empty-state compact-empty"><Trophy size={20} /><strong>Belum ada completion</strong><span>Belum ada clear terverifikasi untuk player ini.</span></div>}
        </div>
      </section>
    </AppShell>
  );
}
