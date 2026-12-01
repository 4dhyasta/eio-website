import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Mountain, Trophy, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TowerArt } from "@/components/tower-art";
import { getCommunityData } from "@/lib/data";

export default async function TowerProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { towers, players, preview } = await getCommunityData();
  const tower = towers.find((item) => item.slug === slug);
  if (!tower) notFound();
  const victors = players.filter((player) => player.completedTowerIds.includes(tower.id));

  return (
    <AppShell>
      {preview && <div className="preview-inline">Mode preview · Data victor belum tersedia.</div>}
      <Link href="/towers" className="back-link"><ArrowLeft size={15} /> Kembali ke tower list</Link>
      <section className="tower-detail-hero">
        <TowerArt tower={tower} variant="detail" label={`${tower.gameCode} / #${tower.sourceRank ?? "—"}`} />
        <div className="tower-detail-copy">
          <div className="eyebrow"><span /> {tower.gameCode} · {tower.game}</div>
          <h1>{tower.name}</h1>
          <div className="tower-detail-tags">
            <span className="difficulty-tag">{tower.difficulty} · {tower.difficultyRank?.toFixed(2) ?? "—"}</span>
            <a href={tower.gameUrl} target="_blank" rel="noreferrer" className="button button-outline">Roblox game <ExternalLink size={14} /></a>
            {tower.sourceUrl && <a href={tower.sourceUrl} target="_blank" rel="noreferrer" className="button button-outline">SCLP entry <ExternalLink size={14} /></a>}
          </div>
        </div>
      </section>
      <div className="profile-metrics">
        <div className="content-card profile-metric"><span className="eyebrow"><span /> VERIFIED VICTORS</span><strong>{String(tower.clears).padStart(2, "0")}</strong><small>Confirmed community clears</small></div>
        <div className="content-card profile-metric"><span className="eyebrow"><span /> SCLP RANK</span><strong>#{tower.sourceRank ?? "—"}</strong><small>{tower.difficulty} · {tower.difficultyRank?.toFixed(2) ?? "—"}</small></div>
        <div className="content-card profile-metric"><span className="eyebrow"><span /> LOCATION</span><strong className="difficulty-metric">{tower.location || "—"}</strong><small>{tower.gameCode} · {tower.game}</small></div>
      </div>
      <section className="content-card profile-completions">
        <div className="card-heading"><div><div className="eyebrow"><span /> THE VICTORS</div><h2>Completion list</h2></div><span className="count-pill"><Users size={14} /> {victors.length} players</span></div>
        <div className="victory-list">
          {victors.map((player) => <Link className="victory-row" href={`/players/${encodeURIComponent(player.username)}`} key={player.id}><span className="avatar">{player.username.slice(0, 1).toUpperCase()}</span><span><strong>{player.username}</strong><small>@{player.robloxUsername} · Verified</small></span><Trophy size={15} /></Link>)}
          {victors.length === 0 && <div className="empty-state compact-empty"><Mountain size={20} /><strong>Belum ada victor terverifikasi</strong><span>Completion akan muncul setelah admin memeriksanya.</span></div>}
        </div>
      </section>
    </AppShell>
  );
}
