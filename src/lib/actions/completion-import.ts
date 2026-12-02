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
type ImportErrorKey =
  | "importRobloxApiError"
  | "importRobloxResponseError"
  | "importTowerStatsKeyError"
  | "importTowerStatsRateLimit"
  | "importTowerStatsServiceError"
  | "importTowerStatsRequestError"
  | "importTowerStatsNotFound"
  | "importTowerStatsResponseError"
  | "importPartialGameSyncFailure"
  | "importDatabaseError";

class ImportFailure extends Error {
  constructor(
    readonly messageKey: ImportErrorKey,
    readonly values?: Record<string, string | number>,
    message?: string,
  ) {
    super(message ?? messageKey);
  }
}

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

  if (!entries) {
    throw new ImportFailure("importTowerStatsResponseError", undefined, "Unsupported TowerStats badge response.");
  }

  return entries.map((entry) => {
    if (
      !isRecord(entry)
      || typeof entry.id !== "number"
      || !Number.isSafeInteger(entry.id)
      || entry.id <= 0
      || typeof entry.name !== "string"
      || !entry.name.trim()
    ) {
      throw new ImportFailure("importTowerStatsResponseError", undefined, "Invalid TowerStats badge record.");
    }
    return { id: entry.id, name: entry.name.trim() };
  });
}

function getProviderError(body: string) {
  try {
    const payload: unknown = JSON.parse(body);
    if (isRecord(payload)) {
      for (const key of ["error", "message", "detail"]) {
        const value = payload[key];
        if (typeof value === "string" && value.trim()) return value.trim().slice(0, 180);
      }
    }
  } catch {
    // The provider may return an HTML or plain-text error body.
  }
  return body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
}

async function getRobloxUserId(username: string): Promise<number | null> {
  const response = await fetch("https://users.roblox.com/v1/usernames/users", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new ImportFailure("importRobloxApiError", { status: response.status }, `Roblox username lookup failed (${response.status}).`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new ImportFailure("importRobloxResponseError", undefined, "Unsupported Roblox username response.");
  }
  const user = payload.data[0];
  if (user === undefined) return null;
  if (!isRecord(user) || typeof user.id !== "number" || !Number.isSafeInteger(user.id) || user.id <= 0) {
    throw new ImportFailure("importRobloxResponseError", undefined, "Invalid Roblox user record.");
  }
  return user.id;
}

async function getGameBadges(userId: number, universeId: number, gameCode: GameCode, apiKey: string): Promise<Badge[]> {
  const response = await fetch("https://api.towerstats.com/api/game_badges", {
    method: "POST",
    headers: { "content-type": "application/json", apiKey },
    body: JSON.stringify({ id: userId, universe_id: universeId }),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const body = await response.text();
  if (response.status === 401 || response.status === 403) {
    throw new ImportFailure("importTowerStatsKeyError", { status: response.status }, `TowerStats rejected the API key (${response.status}).`);
  }
  if (response.status === 429) {
    throw new ImportFailure("importTowerStatsRateLimit", { status: response.status }, "TowerStats rate limit reached.");
  }
  if (response.status === 404) {
    throw new ImportFailure(
      "importTowerStatsNotFound",
      { game: gameCode, reason: getProviderError(body) || "No error details returned" },
      `TowerStats returned 404 for ${gameCode}.`,
    );
  }
  if (response.status >= 500) {
    throw new ImportFailure("importTowerStatsServiceError", { status: response.status }, `TowerStats is unavailable (${response.status}).`);
  }
  if (!response.ok) {
    throw new ImportFailure("importTowerStatsRequestError", { status: response.status }, `TowerStats request failed (${response.status}).`);
  }
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    throw new ImportFailure("importTowerStatsResponseError", undefined, "TowerStats returned invalid JSON.");
  }
  return parseBadges(payload);
}

function normalizeBadgeName(name: string) {
  return name
    .normalize("NFKC")
    .trim()
    .replace(/^beat the\s+/i, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

async function getExistingTowerIds(playerId: string) {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("completions")
    .select("tower_id")
    .eq("player_id", playerId);
  if (error) {
    throw new ImportFailure("importDatabaseError", undefined, `Failed to load existing completions (${error.code ?? "unknown"}).`);
  }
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

    const gameResults = await Promise.allSettled(
      GAMES.map(async (game) => ({
        gameCode: game.code,
        badges: await getGameBadges(robloxUserId, game.universeId, game.code, apiKey),
      })),
    );
    const gameBadges: Array<{ gameCode: GameCode; badges: Badge[] }> = [];
    const gameFailures: Array<{ gameCode: GameCode; failure: ImportFailure }> = [];
    for (const [index, result] of gameResults.entries()) {
      if (result.status === "fulfilled") {
        gameBadges.push(result.value);
      } else if (result.reason instanceof ImportFailure) {
        gameFailures.push({ gameCode: GAMES[index].code, failure: result.reason });
      } else {
        throw result.reason;
      }
    }

    const partialFailure = gameFailures.length > 0
      ? t("importPartialGameSyncFailure", {
        games: gameFailures
          .map(({ gameCode, failure }) => `${gameCode}: ${t(failure.messageKey, failure.values)}`)
          .join(" "),
      })
      : undefined;
    if (gameBadges.length === 0) {
      return { error: partialFailure ?? t("importError") };
    }

    const supabase = await getSupabaseServer();
    const { data: towers, error: towerError } = await supabase
      .from("towers")
      .select("id,game_code,name");
    if (towerError) {
      throw new ImportFailure("importDatabaseError", undefined, `Failed to load tower catalogue (${towerError.code ?? "unknown"}).`);
    }

    const towerLookup = new Map<string, TowerRow | null>();
    for (const tower of towers ?? []) {
      if (typeof tower.id !== "string" || typeof tower.game_code !== "string" || typeof tower.name !== "string") {
        throw new ImportFailure("importDatabaseError", undefined, "Tower catalogue returned an invalid record.");
      }
      const game = GAMES.find((candidate) => candidate.code === tower.game_code);
      if (!game) {
        throw new ImportFailure("importDatabaseError", undefined, `Unsupported tower game code: ${tower.game_code}.`);
      }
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
    if (matchedTowerIds.size === 0) {
      return {
        error: [t("importNoMatches"), partialFailure].filter(Boolean).join(" "),
      };
    }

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
          if (retryError) {
            throw new ImportFailure("importDatabaseError", undefined, `Failed to save completions (${retryError.code ?? "unknown"}).`);
          }
        }
        newTowerIds = retryTowerIds;
      } else if (insertError) {
        throw new ImportFailure("importDatabaseError", undefined, `Failed to save completions (${insertError.code ?? "unknown"}).`);
      }
    }

    revalidatePath("/players");
    revalidatePath("/towers");
    revalidatePath("/admin");
    revalidatePath("/profile");
    return {
      ...(partialFailure ? { error: partialFailure } : {}),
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
    if (error instanceof ImportFailure) {
      return { error: t(error.messageKey, error.values) };
    }
    return { error: t("importError") };
  }
}
