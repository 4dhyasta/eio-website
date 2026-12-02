import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase/server";
import catalogData from "@/lib/sclp-towers.json";
import wikiPageData from "@/lib/wiki-tower-pages.json";
import { GAMES, type GameCode } from "@/lib/games";
import { translate, type Language } from "@/lib/messages";

type TowerWikiPage = {
  gameCode: GameCode;
  sourceId: number;
  name: string;
  sourceUrl: string;
  wikiName: string;
  imageUrl?: string | null;
};

export type Tower = {
  id: string;
  slug: string;
  name: string;
  gameCode: GameCode;
  sourceId: number | null;
  game: string;
  gameUrl: string;
  location: string;
  difficulty: string;
  difficultyRank: number | null;
  difficultyVerified: boolean;
  sourceRank: number | null;
  sourceUrl: string | null;
  placeId: number | null;
  clears: number;
  wikiImagePage: TowerWikiPage | null;
};

export type Player = {
  id: string;
  username: string;
  robloxUsername: string;
  profileLabel: string;
  bio: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  robloxUrl: string | null;
  role: "member" | "admin";
  hardest: string;
  hardestRank: number;
  total: number;
  completedTowerIds: string[];
  selfReportedTowerIds: string[];
};

export type CommunityData = {
  players: Player[];
  towers: Tower[];
  preview: boolean;
};

const validatedWikiPages: TowerWikiPage[] = [];
for (const page of wikiPageData) {
  const game = GAMES.find((candidate) => candidate.code === page.gameCode);
  if (game) validatedWikiPages.push({ ...page, gameCode: game.code });
}

const wikiPagesBySource = new Map<string, TowerWikiPage>();
for (const page of validatedWikiPages) {
  wikiPagesBySource.set(`${page.gameCode}:${page.sourceId}`, page);
}

function getWikiImagePage(gameCode: string, sourceId: number | null) {
  if (sourceId === null) return null;
  return wikiPagesBySource.get(`${gameCode}:${sourceId}`) ?? null;
}

const catalogTowers: Tower[] = catalogData.map((tower) => ({
  ...tower,
  gameCode: tower.gameCode as GameCode,
  id: `sclp-${tower.gameCode}-${tower.sourceId}`,
  difficultyVerified: true,
  clears: 0,
  wikiImagePage: getWikiImagePage(tower.gameCode, tower.sourceId),
}));

export async function getCommunityData(language: Language = "id"): Promise<CommunityData> {
  if (!isSupabaseConfigured()) {
    return { players: [], towers: catalogTowers, preview: true };
  }

  const supabase = await getSupabaseServer();
  const [playersResult, towersResult, completionsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,username,roblox_username,profile_label,bio,avatar_url,banner_url,roblox_profile_url,role")
      .order("username"),
    supabase
      .from("towers")
      .select("id,slug,name,game_code,game,game_url,location,difficulty,difficulty_rank,difficulty_verified,source_rank,source_id,source_url,place_id")
      .order("difficulty_rank", { ascending: false, nullsFirst: false }),
    supabase
      .from("completions")
      .select("player_id,tower_id,verified,towers(name,difficulty,difficulty_rank)"),
  ]);

  if (playersResult.error) throw new Error(`Gagal memuat player: ${playersResult.error.message}`);
  if (towersResult.error) throw new Error(`Gagal memuat tower: ${towersResult.error.message}`);
  if (completionsResult.error) throw new Error(`Gagal memuat completion: ${completionsResult.error.message}`);

  const completionsByPlayer = new Map<string, {
    rank: number;
    difficulty: string;
    count: number;
    towerIds: string[];
    selfReportedTowerIds: string[];
  }>();
  const clearsByTower = new Map<string, number>();

  for (const completion of completionsResult.data ?? []) {
    const towerRelation = completion.towers;
    const tower = Array.isArray(towerRelation) ? towerRelation[0] : towerRelation;
    if (!tower) continue;

    const current = completionsByPlayer.get(completion.player_id);
    const rank = tower.difficulty_rank ?? 0;
    completionsByPlayer.set(completion.player_id, {
      rank: Math.max(current?.rank ?? 0, rank),
      difficulty: rank > (current?.rank ?? 0) ? `${tower.difficulty} ${rank.toFixed(2)}` : (current?.difficulty ?? `${tower.difficulty} ${rank.toFixed(2)}`),
      count: (current?.count ?? 0) + 1,
      towerIds: [...(current?.towerIds ?? []), completion.tower_id],
      selfReportedTowerIds: completion.verified
        ? (current?.selfReportedTowerIds ?? [])
        : [...(current?.selfReportedTowerIds ?? []), completion.tower_id],
    });
    clearsByTower.set(completion.tower_id, (clearsByTower.get(completion.tower_id) ?? 0) + 1);
  }

  const players: Player[] = (playersResult.data ?? [])
    .map((profile) => {
      const completion = completionsByPlayer.get(profile.id);
      return {
        id: profile.id,
        username: profile.username,
        robloxUsername: profile.roblox_username,
        profileLabel: profile.profile_label,
        bio: profile.bio ?? "",
        avatarUrl: profile.avatar_url,
        bannerUrl: profile.banner_url,
        robloxUrl: profile.roblox_profile_url,
        role: profile.role,
        hardest: completion?.difficulty ?? translate(language, "noCompletion"),
        hardestRank: completion?.rank ?? 0,
        total: completion?.count ?? 0,
        completedTowerIds: completion?.towerIds ?? [],
        selfReportedTowerIds: completion?.selfReportedTowerIds ?? [],
      };
    })
    .sort((a, b) => b.hardestRank - a.hardestRank || b.total - a.total);

  const towers: Tower[] = (towersResult.data ?? []).map((tower) => ({
    id: tower.id,
    slug: tower.slug,
    name: tower.name,
    gameCode: tower.game_code as GameCode,
    sourceId: tower.source_id,
    game: tower.game,
    gameUrl: tower.game_url ?? "",
    location: tower.location ?? "",
    difficulty: tower.difficulty,
    difficultyRank: tower.difficulty_rank,
    difficultyVerified: tower.difficulty_verified,
    sourceRank: tower.source_rank,
    sourceUrl: tower.source_url,
    placeId: tower.place_id,
    clears: clearsByTower.get(tower.id) ?? 0,
    wikiImagePage: getWikiImagePage(tower.game_code, tower.source_id),
  }));

  return { players, towers, preview: false };
}
