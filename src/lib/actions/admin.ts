"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminProfile } from "@/lib/auth";
import { getDifficultyLabel, getGame } from "@/lib/games";
import { getSupabaseServer } from "@/lib/supabase/server";

function requiredText(formData: FormData, key: string, label: string) {
  const value = String(formData.get(key) ?? "").trim();
  if (!value) throw new Error(`${label} wajib diisi.`);
  return value;
}

export async function saveTowerAction(formData: FormData) {
  await requireAdminProfile();
  const name = requiredText(formData, "name", "Nama tower");
  const gameCode = requiredText(formData, "gameCode", "Game");
  const game = getGame(gameCode);
  if (!game) throw new Error("Pilih salah satu game yang tersedia.");
  const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slugInput = String(formData.get("slug") ?? "").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  const slug = slugInput || `${game.code.toLowerCase()}-${slugBase}`;
  const rankInput = String(formData.get("difficultyRank") ?? "").trim();
  const difficultyRank = rankInput ? Number(rankInput) : null;
  const sourceRankInput = String(formData.get("sourceRank") ?? "").trim();
  const sourceRank = sourceRankInput ? Number(sourceRankInput) : null;
  const difficultyVerified = formData.get("difficultyVerified") === "on";
  if (!slug) throw new Error("Slug tower tidak valid.");
  if (rankInput && (!Number.isFinite(difficultyRank) || difficultyRank! < 8 || difficultyRank! > 14)) {
    throw new Error("Difficulty value harus berada pada rentang SCLP 8.00–14.00.");
  }
  if (sourceRankInput && (!Number.isInteger(sourceRank) || sourceRank! <= 0)) throw new Error("SCLP rank harus berupa angka positif.");
  if (difficultyVerified && difficultyRank === null) throw new Error("Isi difficulty value sebelum menandai data sebagai terverifikasi.");

  const supabase = await getSupabaseServer();
  const id = String(formData.get("id") ?? "").trim();
  const payload = {
    name,
    game: game.name,
    game_code: game.code,
    game_url: game.url,
    place_id: game.placeId,
    location: String(formData.get("location") ?? "").trim(),
    difficulty: difficultyRank === null ? "Belum diverifikasi" : getDifficultyLabel(difficultyRank),
    difficulty_verified: difficultyVerified,
    slug,
    difficulty_rank: difficultyRank,
    source_rank: sourceRank,
    updated_at: new Date().toISOString(),
  };
  const result = id
    ? await supabase.from("towers").update(payload).eq("id", id).select("id").single()
    : await supabase.from("towers").insert(payload).select("id").single();
  if (result.error) throw new Error(`Gagal menyimpan tower: ${result.error.message}`);

  revalidatePath("/");
  revalidatePath("/towers");
  redirect("/admin?towerSaved=1");
}

export async function saveCompletionAction(formData: FormData) {
  const { user } = await requireAdminProfile();
  const playerId = requiredText(formData, "playerId", "Player");
  const towerId = requiredText(formData, "towerId", "Tower");
  const completedAtInput = String(formData.get("completedAt") ?? "");
  const parsedCompletedAt = completedAtInput ? new Date(completedAtInput) : new Date();
  if (Number.isNaN(parsedCompletedAt.getTime())) throw new Error("Tanggal completion tidak valid.");
  const completedAt = parsedCompletedAt.toISOString();
  const proofUrl = String(formData.get("proofUrl") ?? "").trim();
  if (proofUrl && !/^https?:\/\//i.test(proofUrl)) throw new Error("Link bukti harus memakai http atau https.");

  const supabase = await getSupabaseServer();
  const { data: tower, error: towerError } = await supabase
    .from("towers")
    .select("difficulty_verified,difficulty_rank")
    .eq("id", towerId)
    .single();
  if (towerError) throw new Error(`Tower tidak ditemukan: ${towerError.message}`);
  if (!tower.difficulty_verified || tower.difficulty_rank === null) {
    throw new Error("Verifikasi difficulty dan urutan tower sebelum mencatat completion.");
  }

  const payload = {
    player_id: playerId,
    tower_id: towerId,
    completed_at: completedAt,
    proof_url: proofUrl || null,
    verified: true,
    created_by: user.id,
    updated_at: new Date().toISOString(),
  };
  const completionId = String(formData.get("completionId") ?? "").trim();
  const result = completionId
    ? await supabase.from("completions").update(payload).eq("id", completionId).select("id").single()
    : await supabase.from("completions").upsert(payload, { onConflict: "player_id,tower_id" }).select("id").single();
  if (result.error) throw new Error(`Gagal menyimpan completion: ${result.error.message}`);

  revalidatePath("/");
  revalidatePath("/players");
  revalidatePath("/towers");
  redirect("/admin?completionSaved=1");
}

export async function deleteCompletionAction(formData: FormData) {
  await requireAdminProfile();
  const id = requiredText(formData, "id", "Completion ID");
  const supabase = await getSupabaseServer();
  const { error } = await supabase.from("completions").delete().eq("id", id).select("id").single();
  if (error) throw new Error(`Gagal menghapus completion: ${error.message}`);

  revalidatePath("/");
  revalidatePath("/players");
  revalidatePath("/towers");
  redirect("/admin?completionDeleted=1");
}

export async function savePlayerAction(formData: FormData) {
  await requireAdminProfile();
  const id = requiredText(formData, "id", "Player ID");
  const username = requiredText(formData, "username", "Username web").toLowerCase();
  const robloxUsername = requiredText(formData, "robloxUsername", "Username Roblox");
  if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new Error("Username web harus 3–20 karakter, hanya huruf, angka, dan underscore.");
  if (robloxUsername.length < 3 || robloxUsername.length > 32) throw new Error("Username Roblox tidak valid.");

  const supabase = await getSupabaseServer();
  const { error } = await supabase.from("profiles").update({ username, roblox_username: robloxUsername }).eq("id", id).select("id").single();
  if (error) throw new Error(`Gagal memperbarui player: ${error.message}`);

  revalidatePath("/");
  revalidatePath("/players");
  revalidatePath(`/players/${username}`);
  redirect("/admin?playerSaved=1");
}
