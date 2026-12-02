"use server";

import { revalidatePath } from "next/cache";
import { requireSignedInProfile } from "@/lib/auth";
import { getRequestContext } from "@/lib/i18n";
import { translate } from "@/lib/messages";
import { getSupabaseServer } from "@/lib/supabase/server";

export type CompletionImportState = { error?: string; notice?: string };

type BadgeAward = { id: string; completedAt: string | null };
type ImportErrorKey =
  | "importRobloxApiError"
  | "importRobloxResponseError"
  | "importTowerStatsPrivate"
  | "importTowerStatsRateLimit"
  | "importTowerStatsServiceError"
  | "importTowerStatsRequestError"
  | "importTowerStatsResponseError"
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

function parseBadgeAwards(payload: unknown): BadgeAward[] {
  if (isRecord(payload) && payload.error === "private") {
    throw new ImportFailure("importTowerStatsPrivate");
  }
  if (isRecord(payload) && payload.error === "api") {
    throw new ImportFailure("importTowerStatsServiceError");
  }
  if (!Array.isArray(payload)) {
    throw new ImportFailure("importTowerStatsResponseError", undefined, "Unsupported TowerStats badge-check response.");
  }

  return payload.map((entry) => {
    if (
      !Array.isArray(entry)
      || (typeof entry[0] !== "number" && typeof entry[0] !== "string")
      || !/^\d+$/.test(String(entry[0]))
    ) {
      throw new ImportFailure("importTowerStatsResponseError", undefined, "Invalid TowerStats awarded badge record.");
    }
    const awardedAt = typeof entry[1] === "string" && !Number.isNaN(Date.parse(entry[1]))
      ? new Date(entry[1]).toISOString()
      : null;
    return { id: String(entry[0]), completedAt: awardedAt };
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

async function getAwardedTowerBadges(userId: number, badgeIds: string[]): Promise<BadgeAward[]> {
  let response: Response;
  try {
    response = await fetch("https://towerstats.com/api/check_badge", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userid: userId, badges: badgeIds.join(",") }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    throw new ImportFailure(
      "importTowerStatsServiceError",
      undefined,
      error instanceof Error ? `TowerStats request failed: ${error.message}` : "TowerStats request failed.",
    );
  }
  if (response.status === 429) {
    throw new ImportFailure("importTowerStatsRateLimit", { status: response.status }, "TowerStats rate limit reached.");
  }
  if (response.status >= 500) {
    throw new ImportFailure("importTowerStatsServiceError", { status: response.status }, `TowerStats is unavailable (${response.status}).`);
  }
  if (!response.ok) {
    throw new ImportFailure("importTowerStatsRequestError", { status: response.status }, `TowerStats request failed (${response.status}).`);
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ImportFailure("importTowerStatsResponseError", undefined, "TowerStats returned invalid JSON.");
  }
  return parseBadgeAwards(payload);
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

  const robloxUsername = profile.roblox_username.trim();
  if (robloxUsername.length < 3 || robloxUsername.length > 32) {
    return { error: t("importNoRobloxUsername") };
  }

  try {
    const robloxUserId = await getRobloxUserId(robloxUsername);
    if (robloxUserId === null) return { error: t("importUserNotFound") };

    const supabase = await getSupabaseServer();
    const { data: towerBadges, error: badgeError } = await supabase
      .from("tower_badges")
      .select("badge_id,tower_id");
    if (badgeError) {
      throw new ImportFailure("importDatabaseError", undefined, `Failed to load tower badge catalog (${badgeError.code ?? "unknown"}).`);
    }
    if (!towerBadges?.length) {
      throw new ImportFailure("importDatabaseError", undefined, "Tower badge catalog is empty.");
    }

    const towerIdByBadgeId = new Map<string, string>();
    for (const badge of towerBadges) {
      if (typeof badge.tower_id !== "string" || !/^\d+$/.test(String(badge.badge_id))) {
        throw new ImportFailure("importDatabaseError", undefined, "Tower badge catalog returned an invalid record.");
      }
      towerIdByBadgeId.set(String(badge.badge_id), badge.tower_id);
    }

    const awardedBadges = await getAwardedTowerBadges(robloxUserId, [...towerIdByBadgeId.keys()]);
    const awardedAtByTowerId = new Map<string, string | null>();
    let unmatched = 0;
    for (const badge of awardedBadges) {
      const towerId = towerIdByBadgeId.get(badge.id);
      if (!towerId) {
        unmatched += 1;
        continue;
      }
      const existingAward = awardedAtByTowerId.get(towerId);
      if (!awardedAtByTowerId.has(towerId) || (!existingAward && badge.completedAt)) {
        awardedAtByTowerId.set(towerId, badge.completedAt);
      }
    }
    if (awardedAtByTowerId.size === 0) {
      return { error: awardedBadges.length > 0 ? t("importNoMatches") : t("importNoTowerBadgeData") };
    }

    const existing = await getExistingTowerIds(user.id);
    let alreadyRecorded = [...awardedAtByTowerId.keys()].filter((towerId) => existing.has(towerId)).length;
    let newCompletions = [...awardedAtByTowerId.entries()].filter(([towerId]) => !existing.has(towerId));
    const now = new Date().toISOString();

    if (newCompletions.length > 0) {
      const { error: insertError } = await supabase.from("completions").insert(newCompletions.map(([towerId, completedAt]) => ({
        player_id: user.id,
        tower_id: towerId,
        completed_at: completedAt ?? now,
        verified: false,
        proof_url: null,
      })));
      if (insertError?.code === "23505") {
        const latestExisting = await getExistingTowerIds(user.id);
        const retryCompletions = newCompletions.filter(([towerId]) => !latestExisting.has(towerId));
        alreadyRecorded += newCompletions.length - retryCompletions.length;
        if (retryCompletions.length > 0) {
          const { error: retryError } = await supabase.from("completions").insert(retryCompletions.map(([towerId, completedAt]) => ({
            player_id: user.id,
            tower_id: towerId,
            completed_at: completedAt ?? now,
            verified: false,
            proof_url: null,
          })));
          if (retryError) {
            throw new ImportFailure("importDatabaseError", undefined, `Failed to save completions (${retryError.code ?? "unknown"}).`);
          }
        }
        newCompletions = retryCompletions;
      } else if (insertError) {
        throw new ImportFailure("importDatabaseError", undefined, `Failed to save completions (${insertError.code ?? "unknown"}).`);
      }
    }

    revalidatePath("/players");
    revalidatePath("/towers");
    revalidatePath("/admin");
    revalidatePath("/profile");
    return { notice: t("importSuccess", { added: newCompletions.length, existing: alreadyRecorded, unmatched }) };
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
