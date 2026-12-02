import Link from "next/link";
import { AlertTriangle, Check, Crown, ExternalLink, Mountain, Plus, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { SectionHeading } from "@/components/section-heading";
import { deleteCompletionAction, saveCompletionAction, savePlayerAction, saveTowerAction } from "@/lib/actions/admin";
import { requireAdminProfile } from "@/lib/auth";
import { getCommunityData, type Tower } from "@/lib/data";
import { GAMES } from "@/lib/games";
import { getRequestContext } from "@/lib/i18n";
import { translate, type Language } from "@/lib/messages";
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
  const { language } = await getRequestContext();
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) => translate(language, key, values);
  if (!isSupabaseConfigured()) {
    return <AppShell><SectionHeading eyebrow={t("administration")} title={t("adminConsole")} description={t("adminDescription")} /><SetupNotice language={language} /></AppShell>;
  }
  await requireAdminProfile();
  const { players, towers } = await getCommunityData(language);
  const selectedTower = towers.find((tower) => tower.id === params.tower);
  const supabase = await getSupabaseServer();
  const { data: completions, error: completionError } = await supabase
    .from("completions")
    .select("id,player_id,tower_id,completed_at,proof_url,verified")
    .order("completed_at", { ascending: false });
  if (completionError) throw new Error(`Gagal memuat completion untuk admin: ${completionError.message}`);

  return (
    <AppShell>
      <SectionHeading eyebrow={t("administration")} title={t("adminConsole")} description={t("adminDescription")} action={<span className="admin-badge large-admin-badge"><Crown size={14} fill="currentColor" /> {t("adminAccess")}</span>} />
      {(params.towerSaved || params.completionSaved || params.completionDeleted || params.playerSaved) && <div className="success-notice"><Check size={16} /> {t("changesSaved")}</div>}
      <div className="admin-warning"><AlertTriangle size={17} /><span>{t("towerDataWarning")}</span></div>

      <div className="admin-grid">
        <section className="content-card admin-card">
          <div className="card-heading"><div><div className="eyebrow"><span /> {t("towerCatalog")}</div><h2><Mountain size={18} /> {t("towerList")}</h2></div><span className="count-pill">{t("towersCount", { count: towers.length })}</span></div>
          <details className="admin-add-tower">
            <summary><Plus size={15} /> {t("addTower")}</summary>
            <form action={saveTowerAction} className="form-stack">
              <TowerFields language={language} />
              <button type="submit" className="button button-primary full-button"><Plus size={15} /> {t("saveTower")}</button>
            </form>
          </details>
          <form action="/admin" method="get" className="tower-picker">
            <label className="field"><span>{t("editTower")}</span>
              <select className="text-input" name="tower" defaultValue={selectedTower?.id ?? ""} required>
                <option value="" disabled>{t("chooseTower")}</option>
                {towers.map((tower) => <option value={tower.id} key={tower.id}>{tower.gameCode} · {tower.name} · #{tower.sourceRank ?? "—"}</option>)}
              </select>
            </label>
            <button type="submit" className="button button-outline">{t("choose")}</button>
          </form>
          {selectedTower && (
            <form action={saveTowerAction} className="admin-edit-form form-stack">
              <input type="hidden" name="id" value={selectedTower.id} />
              <TowerFields tower={selectedTower} language={language} />
              <button type="submit" className="button button-outline full-button">{t("saveTowerChanges")}</button>
            </form>
          )}
        </section>

        <section className="content-card admin-card">
          <div className="card-heading"><div><div className="eyebrow"><span /> {t("completionReview")}</div><h2><ShieldCheck size={18} /> {t("recordVerifiedCompletion")}</h2></div></div>
          <form action={saveCompletionAction} className="form-stack">
            <label className="field"><span>{t("player")}</span><select className="text-input" name="playerId" required defaultValue=""><option value="" disabled>{t("chooseRegisteredPlayer")}</option>{players.map((player) => <option value={player.id} key={player.id}>{player.username} (@{player.robloxUsername})</option>)}</select></label>
            <label className="field"><span>{t("tower")}</span><select className="text-input" name="towerId" required defaultValue=""><option value="" disabled>{t("chooseTower")}</option>{towers.map((tower) => <option value={tower.id} key={tower.id}>{tower.gameCode} · {tower.name} · {tower.difficulty} {tower.difficultyRank?.toFixed(2)}</option>)}</select></label>
            <label className="field"><span>{t("completionDate")}</span><input className="text-input" type="date" name="completedAt" /></label>
            <label className="field"><span>{t("proofLinkOptional")}</span><input className="text-input" type="url" name="proofUrl" placeholder="https://..." /></label>
            <label className="admin-checkbox"><input type="checkbox" required /> {t("completionChecked")}</label>
            <button type="submit" className="button button-primary full-button"><ShieldCheck size={15} /> {t("verifyCompletion")}</button>
          </form>
          <div className="admin-note"><Crown size={15} /><span>{t("adminRoleNote")}</span></div>
        </section>
      </div>

      <section className="content-card admin-player-list">
        <div className="card-heading"><div><div className="eyebrow"><span /> {t("playerDirectory")}</div><h2>{t("playerAccounts")}</h2></div><Link href="/players" className="text-link">{t("playerList")} <ExternalLink size={13} /></Link></div>
        {players.length === 0 ? <p className="admin-description">{t("noAccounts")}</p> : players.map((player) => (
          <details className="admin-edit-details" key={player.id}>
            <summary className="admin-item"><span><b>{player.username}</b><small>@{player.robloxUsername} · {player.hardest}</small></span>{player.role === "admin" ? <span className="admin-badge"><Crown size={12} /> {t("admin")}</span> : <span className="edit-label">{t("edit")}</span>}</summary>
            <form action={savePlayerAction} className="admin-edit-form form-stack">
              <input type="hidden" name="id" value={player.id} />
              <label className="field"><span>{t("webUsername")}</span><input className="text-input" name="username" defaultValue={player.username} required /></label>
              <label className="field"><span>{t("robloxUsername")}</span><input className="text-input" name="robloxUsername" defaultValue={player.robloxUsername} required /></label>
              <button type="submit" className="button button-outline full-button">{t("savePlayerProfile")}</button>
            </form>
          </details>
        ))}
      </section>

      <section className="content-card admin-player-list">
        <div className="card-heading"><div><div className="eyebrow"><span /> {t("completionRecords")}</div><h2>{t("verifiedAndPending")}</h2></div><span className="count-pill">{t("recordsCount", { count: completions.length })}</span></div>
        {completions.length === 0 ? <p className="admin-description">{t("noCompletionRecords")}</p> : completions.map((completion) => {
          const player = players.find((item) => item.id === completion.player_id);
          const tower = towers.find((item) => item.id === completion.tower_id);
          return (
            <details className="admin-edit-details" key={completion.id}>
              <summary className="admin-item">
                <span><b>{player?.username ?? t("playerNotFound")} → {tower?.name ?? t("towerNotFound")}</b><small>{completion.verified ? t("verified") : t("pending")} · {new Date(completion.completed_at).toLocaleDateString(language === "id" ? "id-ID" : "en-US")}</small></span>
                <span className="edit-label">{t("edit")}</span>
              </summary>
              <form action={saveCompletionAction} className="admin-edit-form form-stack">
                <input type="hidden" name="completionId" value={completion.id} />
                <label className="field"><span>{t("player")}</span><select className="text-input" name="playerId" defaultValue={completion.player_id} required>{players.map((item) => <option value={item.id} key={item.id}>{item.username} (@{item.robloxUsername})</option>)}</select></label>
                <label className="field"><span>{t("tower")}</span><select className="text-input" name="towerId" defaultValue={completion.tower_id} required>{towers.map((item) => <option value={item.id} key={item.id}>{item.gameCode} · {item.name}</option>)}</select></label>
                <label className="field"><span>{t("completionDate")}</span><input className="text-input" type="date" name="completedAt" defaultValue={new Date(completion.completed_at).toISOString().slice(0, 10)} required /></label>
                <label className="field"><span>{t("proofLinkOptional")}</span><input className="text-input" type="url" name="proofUrl" defaultValue={completion.proof_url ?? ""} placeholder="https://..." /></label>
                <button type="submit" className="button button-outline full-button">{t("saveCompletionChanges")}</button>
              </form>
              <form action={deleteCompletionAction} className="delete-completion-form"><input type="hidden" name="id" value={completion.id} /><button type="submit">{t("deleteCompletion")}</button></form>
            </details>
          );
        })}
      </section>
    </AppShell>
  );
}

function TowerFields({ tower, language }: { tower?: Tower; language: Language }) {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  return (
    <>
      <label className="field"><span>{t("towerName")}</span><input className="text-input" name="name" defaultValue={tower?.name ?? ""} required /></label>
      <label className="field"><span>{t("game")}</span><select className="text-input" name="gameCode" defaultValue={tower?.gameCode ?? GAMES[0].code}>{GAMES.map((game) => <option value={game.code} key={game.code}>{game.code} · {game.name}</option>)}</select></label>
      <label className="field"><span>{t("slug")}</span><input className="text-input" name="slug" defaultValue={tower?.slug ?? ""} placeholder={t("automaticSlug")} /></label>
      <div className="form-columns">
        <label className="field"><span>{t("difficultyValue")}</span><input className="text-input" type="number" name="difficultyRank" min="8" max="14" step="0.01" defaultValue={tower?.difficultyRank ?? ""} placeholder="8.00–14.00" /></label>
        <label className="field"><span>{t("sourceRank")}</span><input className="text-input" type="number" name="sourceRank" min="1" step="1" defaultValue={tower?.sourceRank ?? ""} placeholder={t("optional")} /></label>
      </div>
      <label className="field"><span>{t("gameLocation")}</span><input className="text-input" name="location" defaultValue={tower?.location ?? ""} /></label>
      <label className="admin-checkbox"><input type="checkbox" name="difficultyVerified" defaultChecked={tower?.difficultyVerified ?? false} /> {t("difficultyVerified")}</label>
    </>
  );
}

function SetupNotice({ language }: { language: Language }) {
  return <div className="content-card setup-card"><ShieldCheck size={20} /><strong>{translate(language, "setupSupabaseTitle")}</strong><p>{translate(language, "setupSupabaseDescription")}</p><Link href="/profile" className="text-link">{translate(language, "backToProfileLink")} <ExternalLink size={14} /></Link></div>;
}
