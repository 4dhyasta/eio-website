import Link from "next/link";
import { AlertTriangle, Check, Crown, ExternalLink, Mountain, Plus, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { SectionHeading } from "@/components/section-heading";
import { deleteCompletionAction, saveCompletionAction, savePlayerAction, saveTowerAction } from "@/lib/actions/admin";
import { requireAdminProfile } from "@/lib/auth";
import { getCommunityData, type Tower } from "@/lib/data";
import { GAMES } from "@/lib/games";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase/server";

type AdminSearchParams = {
  tower?: string;
  towerSaved?: string;
  completionSaved?: string;
  completionDeleted?: string;
  playerSaved?: string;
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<AdminSearchParams> }) {
  const params = await searchParams;
  if (!isSupabaseConfigured()) {
    return <AppShell><SectionHeading eyebrow="ADMINISTRATION" title="Admin console" description="Pengelolaan tower, player, dan completion." /><SetupNotice /></AppShell>;
  }
  await requireAdminProfile();
  const { players, towers } = await getCommunityData();
  const selectedTower = towers.find((tower) => tower.id === params.tower);
  const supabase = await getSupabaseServer();
  const { data: completions, error: completionError } = await supabase
    .from("completions")
    .select("id,player_id,tower_id,completed_at,proof_url,verified")
    .order("completed_at", { ascending: false });
  if (completionError) throw new Error(`Gagal memuat completion untuk admin: ${completionError.message}`);

  return (
    <AppShell>
      <SectionHeading eyebrow="ADMINISTRATION" title="Admin console" description="Pengelolaan tower, player, dan completion." action={<span className="admin-badge large-admin-badge"><Crown size={14} fill="currentColor" /> Admin access</span>} />
      {(params.towerSaved || params.completionSaved || params.completionDeleted || params.playerSaved) && <div className="success-notice"><Check size={16} /> Perubahan berhasil disimpan.</div>}
      <div className="admin-warning"><AlertTriangle size={17} /><span><strong>Data tower:</strong> nama, game, rating, dan urutan berasal dari SCLP. Cocokkan perubahan sebelum menyimpan.</span></div>

      <div className="admin-grid">
        <section className="content-card admin-card">
          <div className="card-heading"><div><div className="eyebrow"><span /> TOWER CATALOG</div><h2><Mountain size={18} /> Tower list</h2></div><span className="count-pill">{towers.length} towers</span></div>
          <details className="admin-add-tower">
            <summary><Plus size={15} /> Tambah tower</summary>
            <form action={saveTowerAction} className="form-stack">
              <TowerFields />
              <button type="submit" className="button button-primary full-button"><Plus size={15} /> Simpan tower</button>
            </form>
          </details>
          <form action="/admin" method="get" className="tower-picker">
            <label className="field"><span>Edit tower</span>
              <select className="text-input" name="tower" defaultValue={selectedTower?.id ?? ""} required>
                <option value="" disabled>Pilih tower</option>
                {towers.map((tower) => <option value={tower.id} key={tower.id}>{tower.gameCode} · {tower.name} · #{tower.sourceRank ?? "—"}</option>)}
              </select>
            </label>
            <button type="submit" className="button button-outline">Pilih</button>
          </form>
          {selectedTower && (
            <form action={saveTowerAction} className="admin-edit-form form-stack">
              <input type="hidden" name="id" value={selectedTower.id} />
              <TowerFields tower={selectedTower} />
              <button type="submit" className="button button-outline full-button">Simpan perubahan tower</button>
            </form>
          )}
        </section>

        <section className="content-card admin-card">
          <div className="card-heading"><div><div className="eyebrow"><span /> COMPLETION REVIEW</div><h2><ShieldCheck size={18} /> Catat verified clear</h2></div></div>
          <form action={saveCompletionAction} className="form-stack">
            <label className="field"><span>Player</span><select className="text-input" name="playerId" required defaultValue=""><option value="" disabled>Pilih player terdaftar</option>{players.map((player) => <option value={player.id} key={player.id}>{player.username} (@{player.robloxUsername})</option>)}</select></label>
            <label className="field"><span>Tower</span><select className="text-input" name="towerId" required defaultValue=""><option value="" disabled>Pilih tower</option>{towers.map((tower) => <option value={tower.id} key={tower.id}>{tower.gameCode} · {tower.name} · {tower.difficulty} {tower.difficultyRank?.toFixed(2)}</option>)}</select></label>
            <label className="field"><span>Tanggal completion</span><input className="text-input" type="date" name="completedAt" /></label>
            <label className="field"><span>Link bukti (optional)</span><input className="text-input" type="url" name="proofUrl" placeholder="https://..." /></label>
            <label className="admin-checkbox"><input type="checkbox" required /> Completion sudah diperiksa.</label>
            <button type="submit" className="button button-primary full-button"><ShieldCheck size={15} /> Verifikasi completion</button>
          </form>
          <div className="admin-note"><Crown size={15} /><span>Role admin hanya boleh diberikan lewat Supabase SQL Editor.</span></div>
        </section>
      </div>

      <section className="content-card admin-player-list">
        <div className="card-heading"><div><div className="eyebrow"><span /> PLAYER DIRECTORY</div><h2>Player accounts</h2></div><Link href="/players" className="text-link">Player list <ExternalLink size={13} /></Link></div>
        {players.length === 0 ? <p className="admin-description">Belum ada akun.</p> : players.map((player) => (
          <details className="admin-edit-details" key={player.id}>
            <summary className="admin-item"><span><b>{player.username}</b><small>@{player.robloxUsername} · {player.hardest}</small></span>{player.role === "admin" ? <span className="admin-badge"><Crown size={12} /> Admin</span> : <span className="edit-label">Edit</span>}</summary>
            <form action={savePlayerAction} className="admin-edit-form form-stack">
              <input type="hidden" name="id" value={player.id} />
              <label className="field"><span>Username web</span><input className="text-input" name="username" defaultValue={player.username} required /></label>
              <label className="field"><span>Username Roblox</span><input className="text-input" name="robloxUsername" defaultValue={player.robloxUsername} required /></label>
              <button type="submit" className="button button-outline full-button">Simpan profil player</button>
            </form>
          </details>
        ))}
      </section>

      <section className="content-card admin-player-list">
        <div className="card-heading"><div><div className="eyebrow"><span /> COMPLETION RECORDS</div><h2>Verified & pending clears</h2></div><span className="count-pill">{completions.length} records</span></div>
        {completions.length === 0 ? <p className="admin-description">Belum ada completion untuk dikelola.</p> : completions.map((completion) => {
          const player = players.find((item) => item.id === completion.player_id);
          const tower = towers.find((item) => item.id === completion.tower_id);
          return (
            <details className="admin-edit-details" key={completion.id}>
              <summary className="admin-item">
                <span><b>{player?.username ?? "Player tidak ditemukan"} → {tower?.name ?? "Tower tidak ditemukan"}</b><small>{completion.verified ? "Verified" : "Pending"} · {new Date(completion.completed_at).toLocaleDateString("id-ID")}</small></span>
                <span className="edit-label">Edit</span>
              </summary>
              <form action={saveCompletionAction} className="admin-edit-form form-stack">
                <input type="hidden" name="completionId" value={completion.id} />
                <label className="field"><span>Player</span><select className="text-input" name="playerId" defaultValue={completion.player_id} required>{players.map((item) => <option value={item.id} key={item.id}>{item.username} (@{item.robloxUsername})</option>)}</select></label>
                <label className="field"><span>Tower</span><select className="text-input" name="towerId" defaultValue={completion.tower_id} required>{towers.map((item) => <option value={item.id} key={item.id}>{item.gameCode} · {item.name}</option>)}</select></label>
                <label className="field"><span>Tanggal completion</span><input className="text-input" type="date" name="completedAt" defaultValue={new Date(completion.completed_at).toISOString().slice(0, 10)} required /></label>
                <label className="field"><span>Link bukti</span><input className="text-input" type="url" name="proofUrl" defaultValue={completion.proof_url ?? ""} placeholder="https://..." /></label>
                <button type="submit" className="button button-outline full-button">Simpan perubahan completion</button>
              </form>
              <form action={deleteCompletionAction} className="delete-completion-form"><input type="hidden" name="id" value={completion.id} /><button type="submit">Hapus completion</button></form>
            </details>
          );
        })}
      </section>
    </AppShell>
  );
}

function TowerFields({ tower }: { tower?: Tower }) {
  return (
    <>
      <label className="field"><span>Nama tower</span><input className="text-input" name="name" defaultValue={tower?.name ?? ""} required /></label>
      <label className="field"><span>Game</span><select className="text-input" name="gameCode" defaultValue={tower?.gameCode ?? GAMES[0].code}>{GAMES.map((game) => <option value={game.code} key={game.code}>{game.code} · {game.name}</option>)}</select></label>
      <label className="field"><span>Slug</span><input className="text-input" name="slug" defaultValue={tower?.slug ?? ""} placeholder="Otomatis dari game dan nama tower" /></label>
      <div className="form-columns">
        <label className="field"><span>SCLP difficulty value</span><input className="text-input" type="number" name="difficultyRank" min="8" max="14" step="0.01" defaultValue={tower?.difficultyRank ?? ""} placeholder="8.00–14.00" /></label>
        <label className="field"><span>SCLP rank</span><input className="text-input" type="number" name="sourceRank" min="1" step="1" defaultValue={tower?.sourceRank ?? ""} placeholder="Optional" /></label>
      </div>
      <label className="field"><span>Location di game</span><input className="text-input" name="location" defaultValue={tower?.location ?? ""} /></label>
      <label className="admin-checkbox"><input type="checkbox" name="difficultyVerified" defaultChecked={tower?.difficultyVerified ?? false} /> Difficulty value sudah diperiksa pada sumber SCLP.</label>
    </>
  );
}

function SetupNotice() {
  return <div className="content-card setup-card"><ShieldCheck size={20} /><strong>Setup Supabase diperlukan</strong><p>Konfigurasikan env dan migration sebelum memakai fitur admin.</p><Link href="/profile" className="text-link">Kembali ke profile <ExternalLink size={14} /></Link></div>;
}
