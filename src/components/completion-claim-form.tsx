"use client";

import { useActionState, useMemo, useState } from "react";
import { ExternalLink, Plus, Search } from "lucide-react";
import { submitOwnCompletionsAction, type CompletionClaimState } from "@/lib/actions/profile";
import { GAMES, type GameCode } from "@/lib/games";
import { translate, type Language } from "@/lib/messages";

type ClaimTower = {
  id: string;
  name: string;
  gameCode: GameCode;
  badgeId: string | null;
};

const initialState: CompletionClaimState = {};

export function CompletionClaimForm({
  language,
  towers,
}: {
  language: Language;
  towers: ClaimTower[];
}) {
  const [state, formAction, pending] = useActionState(submitOwnCompletionsAction, initialState);
  const [search, setSearch] = useState("");
  const [gameFilter, setGameFilter] = useState<GameCode | "all">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) =>
    translate(language, key, values);

  const filteredTowers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return towers.filter((tower) =>
      (gameFilter === "all" || tower.gameCode === gameFilter)
      && (!query || tower.name.toLocaleLowerCase().includes(query)),
    );
  }, [gameFilter, search, towers]);
  const availableTowerIds = useMemo(() => new Set(towers.map((tower) => tower.id)), [towers]);
  const activeSelectedIds = selectedIds.filter((towerId) => availableTowerIds.has(towerId));

  function toggleTower(towerId: string) {
    setSelectedIds((current) =>
      current.filter((id) => availableTowerIds.has(id)).includes(towerId)
        ? current.filter((id) => availableTowerIds.has(id) && id !== towerId)
        : [...current.filter((id) => availableTowerIds.has(id)), towerId],
    );
  }

  return (
    <form action={formAction} className="completion-claim-form">
      {activeSelectedIds.map((towerId) => <input type="hidden" name="towerIds" value={towerId} key={towerId} />)}
      <div className="claim-filters">
        <label className="claim-search">
          <Search size={15} />
          <input
            className="text-input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder={t("claimSearchTowers")}
          />
        </label>
        <label className="field claim-game-filter">
          <span>{t("game")}</span>
          <select className="text-input" value={gameFilter} onChange={(event) => setGameFilter(event.currentTarget.value as GameCode | "all")}>
            <option value="all">{t("claimAllGames")}</option>
            {GAMES.map((game) => <option value={game.code} key={game.code}>{game.code}</option>)}
          </select>
        </label>
      </div>
      <div className="claim-selection-summary">
        {t("claimSelectedCount", { count: activeSelectedIds.length })}
      </div>
      <div className="claim-tower-list" aria-label={t("claimTowerList")}>
        {filteredTowers.map((tower) => (
          <div className="claim-tower-option" key={tower.id}>
            <label>
              <input
                type="checkbox"
                checked={activeSelectedIds.includes(tower.id)}
                onChange={() => toggleTower(tower.id)}
                disabled={pending}
              />
              <span><strong>{tower.name}</strong><small>{tower.gameCode}</small></span>
            </label>
            {tower.badgeId ? (
              <a
                href={`https://www.roblox.com/badges/${tower.badgeId}`}
                target="_blank"
                rel="noreferrer"
                aria-label={t("viewRobloxBadge", { name: tower.name })}
              >
                <ExternalLink size={13} />
              </a>
            ) : <small className="claim-no-badge">{t("noMatchedBadge")}</small>}
          </div>
        ))}
        {filteredTowers.length === 0 && <p className="claim-no-results">{t("claimNoResults")}</p>}
      </div>
      <label className="field">
        <span>{t("proofLinkOptional")}</span>
        <input className="text-input" type="url" name="proofUrl" placeholder="https://..." maxLength={2048} />
        <small>{t("claimProofHelper")}</small>
      </label>
      <div className="claim-submit-row">
        <button className="button button-primary" type="submit" disabled={pending || activeSelectedIds.length === 0}>
          <Plus size={15} />
          {pending ? t("claimSaving") : t("claimSubmit")}
        </button>
        <span>{t("claimSelfReportedNote")}</span>
      </div>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.notice && <p className="success-notice" role="status">{state.notice}</p>}
    </form>
  );
}
