import Link from "next/link";
import { ArrowUpRight, Crown, ExternalLink, ImagePlus, Save, ShieldCheck, UserRound } from "lucide-react";
import { AppShell, AdminBadge } from "@/components/app-shell";
import { CompletionClaimForm } from "@/components/completion-claim-form";
import { ProfileMediaForm } from "@/components/profile-media-form";
import { SectionHeading } from "@/components/section-heading";
import { signOutAction } from "@/lib/actions/auth";
import { deleteOwnPendingCompletionAction, updateLanguageAction, updateProfileAction } from "@/lib/actions/profile";
import { getRequestContext } from "@/lib/i18n";
import { GAMES } from "@/lib/games";
import { translate, type Language } from "@/lib/messages";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string; access?: string; setup?: string; languageSaved?: string; completionDeleted?: string }> }) {
  const params = await searchParams;
  const { signedIn, language } = await getRequestContext();
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  if (!isSupabaseConfigured()) {
    return <AppShell><SectionHeading eyebrow={t("yourSpace")} title={t("profile")} description={t("profileDescription")} /><SetupCard language={language} /></AppShell>;
  }
  if (!signedIn) {
    return <AppShell><SectionHeading eyebrow={t("yourSpace")} title={t("profile")} description={t("loginToManageProfile")} /><div className="content-card setup-card"><UserRound size={20} /><strong>{t("loginToContinue")}</strong><p>{t("ownerOnlyProfile")}</p><Link className="button button-primary" href="/login">{t("login")} <ArrowUpRight size={14} /></Link></div></AppShell>;
  }
  const { profile } = signedIn;
  const supabase = await getSupabaseServer();
  const [completionResult, towerResult, badgeResult] = await Promise.all([
    supabase
      .from("completions")
      .select("id,tower_id,completed_at,verified")
      .eq("player_id", profile.id)
      .order("completed_at", { ascending: false }),
    supabase
      .from("towers")
      .select("id,slug,name,game_code,difficulty")
      .order("game_code")
      .order("name"),
    supabase
      .from("tower_badges")
      .select("tower_id,badge_id"),
  ]);
  if (completionResult.error) throw new Error(`Gagal memuat completion profil: ${completionResult.error.message}`);
  if (towerResult.error) throw new Error(`Gagal memuat katalog tower: ${towerResult.error.message}`);
  if (badgeResult.error) throw new Error(`Gagal memuat katalog badge Roblox: ${badgeResult.error.message}`);

  const ownCompletions = completionResult.data ?? [];
  const completedTowerIds = new Set(ownCompletions.map((completion) => completion.tower_id));
  const towerById = new Map<string, { slug: string; name: string; game: string; difficulty: string }>();
  const badgeIdByTower = new Map<string, string>();
  for (const badge of badgeResult.data ?? []) {
    badgeIdByTower.set(badge.tower_id, String(badge.badge_id));
  }
  const claimTowers = (towerResult.data ?? []).flatMap((tower) => {
    const game = GAMES.find((candidate) => candidate.code === tower.game_code);
    if (!game) throw new Error(`Kode game tower tidak didukung: ${tower.game_code}.`);
    towerById.set(tower.id, {
      slug: tower.slug,
      name: tower.name,
      game: game.code,
      difficulty: tower.difficulty,
    });
    if (completedTowerIds.has(tower.id)) return [];
    return [{
      id: tower.id,
      name: tower.name,
      gameCode: game.code,
      badgeId: badgeIdByTower.get(tower.id) ?? null,
    }];
  });

  return (
    <AppShell>
      <SectionHeading eyebrow={t("yourSpace")} title={t("profileSettings")} description={t("profileSettingsDescription")} action={profile.role === "admin" ? <Link className="button button-outline" href="/admin"><Crown size={15} /> {t("adminConsole")} <ArrowUpRight size={14} /></Link> : undefined} />
      {params.saved && <div className="success-notice"><ShieldCheck size={16} /> {t("profileSaved")}</div>}
      {params.languageSaved && <div className="success-notice"><ShieldCheck size={16} /> {t("languageSaved")}</div>}
      {params.completionDeleted && <div className="success-notice"><ShieldCheck size={16} /> {t("completionDeleted")}</div>}
      {params.access && <div className="form-error">{t("adminAccessDenied")}</div>}
      <section className="content-card settings-card">
        <div className="settings-title"><div className="settings-icon"><UserRound size={17} /></div><div><h2>{t("publicIdentity")}</h2><p>{t("publicIdentityDescription")}</p></div></div>
        <form action={updateProfileAction} className="settings-form">
          <div className="form-columns">
            <label className="field"><span>{t("webUsername")}</span><input className="text-input" name="username" defaultValue={profile.username} minLength={3} maxLength={20} required /><small>{t("usernameConstraints")}</small></label>
            <label className="field"><span>{t("robloxUsername")}</span><input className="text-input" name="robloxUsername" defaultValue={profile.roblox_username} maxLength={32} required /></label>
          </div>
          <label className="field"><span>{t("bio")}</span><textarea className="text-input" name="bio" defaultValue={profile.bio ?? ""} maxLength={240} rows={3} placeholder={t("bioPlaceholder")} /><small>{t("bioMaximum")}</small></label>
          <label className="field"><span>{t("robloxProfileLink")}</span><input className="text-input" type="url" name="robloxUrl" defaultValue={profile.roblox_profile_url ?? ""} placeholder="https://www.roblox.com/users/..." /><small><ExternalLink size={12} /> {t("robloxProfileHelper")}</small></label>
          <div className="settings-divider" />
          <div className="settings-title settings-subtitle"><div className="settings-icon"><ShieldCheck size={17} /></div><div><h2>{t("accountSecurity")}</h2><p>{t("passwordSecurity")}</p></div></div>
          <label className="field password-field"><span>{t("newWebPassword")}</span><input className="text-input" type="password" name="newPassword" autoComplete="new-password" minLength={10} placeholder={t("passwordMinimum")} /></label>
          <div className="settings-actions"><span>{profile.role === "admin" && <AdminBadge />} {t("passwordStoredBySupabase")}</span><button className="button button-primary" type="submit"><Save size={15} /> {t("saveChanges")}</button></div>
        </form>
      </section>
      <section className="content-card settings-card">
        <div className="settings-title"><div className="settings-icon"><ImagePlus size={17} /></div><div><h2>{t("profileVisuals")}</h2><p>{t("profileImageRequirements")}</p></div></div>
        <ProfileMediaForm
          userId={profile.id}
          avatarUrl={profile.avatar_url}
          bannerUrl={profile.banner_url}
          language={language}
        />
      </section>
      <section className="content-card settings-card language-card">
        <div className="settings-title"><div className="settings-icon"><span>文</span></div><div><h2>{t("languagePreference")}</h2><p>{t("languagePreferenceDescription")}</p></div></div>
        <form action={updateLanguageAction} className="language-form">
          <label className="field"><span>{t("languagePreference")}</span><select className="text-input" name="language" defaultValue={profile.preferred_language}><option value="id">{t("languageIndonesian")}</option><option value="en">{t("languageEnglish")}</option></select></label>
          <input type="hidden" name="returnTo" value="/profile?languageSaved=1" />
          <button className="button button-outline" type="submit"><Save size={15} /> {t("saveLanguage")}</button>
        </form>
      </section>
      <section className="content-card settings-card import-card">
        <div className="settings-title"><div className="settings-icon"><ShieldCheck size={17} /></div><div><h2>{t("claimCompletionTitle")}</h2><p>{t("claimCompletionDescription")}</p></div></div>
        <CompletionClaimForm language={language} towers={claimTowers} />
      </section>
      <section className="content-card settings-card private-completions-card">
        <div className="settings-title"><div className="settings-icon"><ShieldCheck size={17} /></div><div><h2>{t("myCompletions")}</h2><p>{t("myCompletionsDescription")}</p></div></div>
        {ownCompletions.length === 0 ? (
          <p className="private-completions-empty">{t("noPrivateCompletions")}</p>
        ) : (
          <div className="private-completions-list">
            {ownCompletions.map((completion) => {
              const tower = towerById.get(completion.tower_id);
              return (
                <article className="private-completion-row" key={completion.id}>
                  <div className="private-completion-info">
                    {tower
                      ? <Link href={`/towers/${tower.slug}`}>{tower.name}</Link>
                      : <strong>{t("towerNotFound")}</strong>}
                    <small>{tower ? `${tower.game} · ${tower.difficulty}` : t("towerNotFound")}</small>
                    <small>{new Date(completion.completed_at).toLocaleDateString(language === "id" ? "id-ID" : "en-US")}</small>
                  </div>
                  <span className={`private-completion-status${completion.verified ? " verified" : ""}`}>
                    {completion.verified ? t("verified") : t("selfReported")}
                  </span>
                  {!completion.verified && (
                    <form action={deleteOwnPendingCompletionAction}>
                      <input type="hidden" name="completionId" value={completion.id} />
                      <button className="private-completion-delete" type="submit">{t("deleteCompletion")}</button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
      <form action={signOutAction} className="signout-form"><button type="submit">{t("logout")}</button></form>
    </AppShell>
  );
}

function SetupCard({ language }: { language: Language }) {
  return <div className="content-card setup-card"><ShieldCheck size={20} /><strong>{translate(language, "setupRequired")}</strong><p>{translate(language, "setupDescription")}</p><Link href="/signup" className="text-link">{translate(language, "seeSignup")} <ArrowUpRight size={14} /></Link></div>;
}
