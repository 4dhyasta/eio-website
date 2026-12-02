"use server";

import { revalidatePath } from "next/cache";
import { requireSignedInProfile } from "@/lib/auth";
import { GAMES, type GameCode } from "@/lib/games";
import { getRequestContext } from "@/lib/i18n";
import { translate } from "@/lib/messages";
import { getSupabaseServer } from "@/lib/supabase/server";

export type CompletionImportState = { error?: string; notice?: string };

type Badge = { id: number; name: string };
type TowerRow = { id: string; game_code: GameCode; name: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBadges(payload: unknown): Badge[] {
  const entries = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.data)
      ? payload.data
      : isRecord(payload) && Array.isArray(payload.badges)
        ? payload.badges
        : null;

  if (!entries) throw new Error("TowerStats returned an unsupported badge response.");

  return entries.map((entry) => {
    if (
      !isRecord(entry)
      || typeof entry.id !== "number"
      || !Number.isSafeInteger(entry.id)
      || entry.id <= 0
      || typeof entry.name !== "string"
      || !entry.name.trim()
    ) {
      throw new Error("TowerStats returned an invalid badge record.");
    }
    return { id: entry.id, name: entry.name.trim() };
  });
}

async function getRobloxUserId(username: string): Promise<number | null> {
  const response = await fetch("https://users.roblox.com/v1/usernames/users", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Roblox username lookup failed (${response.status}).`);

  const payload: unknown = await response.json();
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new Error("Roblox returned an unsupported username response.");
  }
  const user = payload.data[0];
  if (user === undefined) return null;
  if (!isRecord(user) || typeof user.id !== "number" || !Number.isSafeInteger(user.id) || user.id <= 0) {
    throw new Error("Roblox returned an invalid user record.");
  }
  return user.id;
}

async function getGameBadges(userId: number, universeId: number, apiKey: string): Promise<Badge[]> {
  const response = await fetch("https://api.towerstats.com/api/game_badges", {
    method: "POST",
    headers: { "content-type": "application/json", apiKey },
    body: JSON.stringify({ id: userId, universe_id: universeId }),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`TowerStats badge lookup failed (${response.status}).`);
  return parseBadges(await response.json());
}

function normalizeBadgeName(name: string) {
  return name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

async function getExistingTowerIds(playerId: string) {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("completions")
    .select("tower_id")
    .eq("player_id", playerId);
  if (error) throw new Error(`Failed to load existing completions: ${error.message}`);
  return new Set((data ?? []).map((completion) => completion.tower_id));
}

export async function importCompletionsAction(_previous: CompletionImportState, _formData: FormData): Promise<CompletionImportState> {
  void _previous;
  void _formData;
  const { language } = await getRequestContext();
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) => translate(language, key, values);
  const { user, profile } = await requireSignedInProfile();
  const apiKey = process.env.TOWERSTATS_API_KEY?.trim();
  if (!apiKey) return { error: t("importMissingKey") };

  const robloxUsername = profile.roblox_username.trim();
  if (robloxUsername.length < 3 || robloxUsername.length > 32) {
    return { error: t("importNoRobloxUsername") };
  }

  try {
    const robloxUserId = await getRobloxUserId(robloxUsername);
    if (robloxUserId === null) return { error: t("importUserNotFound") };

    const gameBadges = await Promise.all(
      GAMES.map(async (game) => ({
        gameCode: game.code,
        badges: await getGameBadges(robloxUserId, game.universeId, apiKey),
      })),
    );
    const supabase = await getSupabaseServer();
    const { data: towers, error: towerError } = await supabase
      .from("towers")
      .select("id,game_code,name");
    if (towerError) throw new Error(`Failed to load tower catalogue: ${towerError.message}`);

    const towerLookup = new Map<string, TowerRow | null>();
    for (const tower of towers ?? []) {
      if (typeof tower.id !== "string" || typeof tower.game_code !== "string" || typeof tower.name !== "string") {
        throw new Error("Tower catalogue returned an invalid record.");
      }
      const game = GAMES.find((candidate) => candidate.code === tower.game_code);
      if (!game) throw new Error(`Tower catalogue contains an unsupported game code: ${tower.game_code}.`);
      const row: TowerRow = { id: tower.id, game_code: game.code, name: tower.name };
      const key = `${row.game_code}:${normalizeBadgeName(row.name)}`;
      towerLookup.set(key, towerLookup.has(key) ? null : row);
    }

    const matchedTowerIds = new Set<string>();
    let unmatched = 0;
    for (const result of gameBadges) {
      for (const badge of result.badges) {
        const tower = towerLookup.get(`${result.gameCode}:${normalizeBadgeName(badge.name)}`);
        if (tower) matchedTowerIds.add(tower.id);
        else unmatched += 1;
      }
    }
    if (matchedTowerIds.size === 0) return { error: t("importNoMatches") };

    const existing = await getExistingTowerIds(user.id);
    let alreadyRecorded = [...matchedTowerIds].filter((towerId) => existing.has(towerId)).length;
    let newTowerIds = [...matchedTowerIds].filter((towerId) => !existing.has(towerId));

    if (newTowerIds.length > 0) {
      const { error: insertError } = await supabase.from("completions").insert(newTowerIds.map((towerId) => ({
        player_id: user.id,
        tower_id: towerId,
        verified: false,
        proof_url: null,
      })));
      if (insertError?.code === "23505") {
        const latestExisting = await getExistingTowerIds(user.id);
        const retryTowerIds = newTowerIds.filter((towerId) => !latestExisting.has(towerId));
        alreadyRecorded += newTowerIds.length - retryTowerIds.length;
        if (retryTowerIds.length > 0) {
          const { error: retryError } = await supabase.from("completions").insert(retryTowerIds.map((towerId) => ({
            player_id: user.id,
            tower_id: towerId,
            verified: false,
            proof_url: null,
          })));
          if (retryError) throw new Error(`Failed to save imported completions: ${retryError.message}`);
        }
        newTowerIds = retryTowerIds;
      } else if (insertError) {
        throw new Error(`Failed to save imported completions: ${insertError.message}`);
      }
    }

    revalidatePath("/players");
    revalidatePath("/towers");
    revalidatePath("/admin");
    return {
      notice: t("importSuccess", {
        added: newTowerIds.length,
        existing: alreadyRecorded,
        unmatched,
      }),
    };
  } catch (error) {
    console.error("Completion import failed.", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return { error: t("importError") };
  }
}
