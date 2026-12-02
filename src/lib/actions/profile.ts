"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSignedInProfile } from "@/lib/auth";
import { getRequestContext } from "@/lib/i18n";
import { translate } from "@/lib/messages";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase/server";

const PROFILE_MEDIA_BUCKET = "profile-media";

function optionalUrl(value: string) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export async function updateProfileAction(formData: FormData) {
  const { user } = await requireSignedInProfile();
  const username = String(formData.get("username") ?? "").trim();
  const robloxUsername = String(formData.get("robloxUsername") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const robloxUrl = String(formData.get("robloxUrl") ?? "").trim();
  const password = String(formData.get("newPassword") ?? "");

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) throw new Error("Username web harus 3–20 karakter, hanya huruf, angka, dan underscore.");
  if (bio.length > 240) throw new Error("Bio maksimal 240 karakter.");
  if (password && password.length < 10) throw new Error("Password baru minimal 10 karakter.");
  const roblox = optionalUrl(robloxUrl);
  if (robloxUrl && !roblox) {
    throw new Error("URL harus memakai protokol http atau https.");
  }

  const supabase = await getSupabaseServer();
  const { error } = await supabase
    .from("profiles")
    .update({
      username: username.toLowerCase(),
      roblox_username: robloxUsername,
      bio,
      roblox_profile_url: roblox,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) throw new Error(`Gagal menyimpan profil: ${error.message}`);

  if (password) {
    const { error: passwordError } = await supabase.auth.updateUser({ password });
    if (passwordError) throw new Error(`Gagal mengganti password: ${passwordError.message}`);
  }

  revalidatePath("/");
  revalidatePath("/players");
  redirect("/profile?saved=1");
}

export async function updateLanguageAction(formData: FormData) {
  const language = String(formData.get("language") ?? "");
  if (language !== "id" && language !== "en") throw new Error("Bahasa tidak valid.");

  const returnTo = String(formData.get("returnTo") ?? "/profile?languageSaved=1");
  if (!returnTo.startsWith("/") || returnTo.startsWith("//") || returnTo.includes("\\")) {
    throw new Error("Tujuan pengalihan bahasa tidak valid.");
  }

  if (isSupabaseConfigured()) {
    const supabase = await getSupabaseServer();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError && authError.name !== "AuthSessionMissingError") {
      throw new Error(`Gagal memeriksa sesi akun: ${authError.message}`);
    }
    if (user) {
      const { error } = await supabase
        .from("profiles")
        .update({ preferred_language: language, updated_at: new Date().toISOString() })
        .eq("id", user.id);
      if (error) throw new Error(`Gagal menyimpan preferensi bahasa: ${error.message}`);
    }
  }

  const cookieStore = await cookies();
  cookieStore.set("eio-language", language, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  redirect(returnTo);
}

export async function deleteOwnPendingCompletionAction(formData: FormData) {
  const { user } = await requireSignedInProfile();
  const completionId = String(formData.get("completionId") ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(completionId)) {
    throw new Error("ID completion tidak valid.");
  }

  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("completions")
    .delete()
    .eq("id", completionId)
    .eq("player_id", user.id)
    .eq("verified", false)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Gagal menghapus completion: ${error.message}`);
  if (!data) throw new Error("Completion tidak ditemukan atau sudah diverifikasi.");

  revalidatePath("/profile");
  revalidatePath("/admin");
  redirect("/profile?completionDeleted=1");
}

export type CompletionClaimState = { error?: string; notice?: string };

export async function submitOwnCompletionsAction(
  _previous: CompletionClaimState,
  formData: FormData,
): Promise<CompletionClaimState> {
  void _previous;
  const { language } = await getRequestContext();
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) =>
    translate(language, key, values);
  const { user } = await requireSignedInProfile();
  const towerIds = [...new Set(formData.getAll("towerIds").map((value) => String(value).trim()))];
  if (towerIds.length === 0) return { error: t("claimSelectTower") };
  if (towerIds.length > 100 || towerIds.some((id) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) {
    return { error: t("claimInvalidSelection") };
  }

  const proofUrl = String(formData.get("proofUrl") ?? "").trim();
  if (proofUrl) {
    try {
      const parsedUrl = new URL(proofUrl);
      if (!["http:", "https:"].includes(parsedUrl.protocol) || proofUrl.length > 2048) {
        return { error: t("claimInvalidProof") };
      }
    } catch {
      return { error: t("claimInvalidProof") };
    }
  }

  const supabase = await getSupabaseServer();
  const { data: towers, error: towerError } = await supabase
    .from("towers")
    .select("id")
    .in("id", towerIds);
  if (towerError) {
    console.error("Could not validate completion claim towers.", { code: towerError.code });
    return { error: t("claimSaveFailed") };
  }
  if ((towers ?? []).length !== towerIds.length) return { error: t("claimInvalidSelection") };

  const { data, error } = await supabase
    .from("completions")
    .upsert(
      towerIds.map((towerId) => ({
        player_id: user.id,
        tower_id: towerId,
        proof_url: proofUrl || null,
        verified: false,
      })),
      { onConflict: "player_id,tower_id", ignoreDuplicates: true },
    )
    .select("id");
  if (error) {
    console.error("Could not save self-reported completion claims.", { code: error.code });
    return { error: t("claimSaveFailed") };
  }

  const added = data?.length ?? 0;
  const existing = towerIds.length - added;
  revalidatePath("/");
  revalidatePath("/players");
  revalidatePath("/towers");
  revalidatePath("/profile");
  revalidatePath("/admin");

  if (added === 0) return { notice: t("claimAllAlreadyExists") };
  return { notice: t("claimSuccess", { added, existing }) };
}

function getOwnMediaPath(url: string | null, userId: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !supabaseUrl) return null;

  try {
    const parsedUrl = new URL(url);
    const baseUrl = new URL(supabaseUrl);
    const prefix = `/storage/v1/object/public/${PROFILE_MEDIA_BUCKET}/`;
    if (parsedUrl.origin !== baseUrl.origin || !parsedUrl.pathname.startsWith(prefix)) return null;
    const path = decodeURIComponent(parsedUrl.pathname.slice(prefix.length));
    const match = path.match(/^([^/]+)\/(avatar|banner)-([0-9a-f-]{36})\.(png|jpe?g)$/i);
    if (!match || match[1] !== userId) return null;
    return path;
  } catch {
    return null;
  }
}

function validateMediaPath(value: string | null, userId: string, kind: "avatar" | "banner") {
  if (value === null) return null;
  const match = value.match(/^([^/]+)\/(avatar|banner)-([0-9a-f-]{36})\.(png|jpe?g)$/i);
  if (!match || match[1] !== userId || match[2] !== kind) {
    throw new Error(`File ${kind} tidak valid.`);
  }
  return value;
}

export async function saveProfileMediaAction(
  avatarObjectPath: string | null,
  bannerObjectPath: string | null,
): Promise<{ success: true; cleanupWarning: boolean }> {
  const { user, profile } = await requireSignedInProfile();
  const avatarPath = validateMediaPath(avatarObjectPath, user.id, "avatar");
  const bannerPath = validateMediaPath(bannerObjectPath, user.id, "banner");
  const supabase = await getSupabaseServer();

  const avatarUrl = avatarPath
    ? supabase.storage.from(PROFILE_MEDIA_BUCKET).getPublicUrl(avatarPath).data.publicUrl
    : profile.avatar_url;
  const bannerUrl = bannerPath
    ? supabase.storage.from(PROFILE_MEDIA_BUCKET).getPublicUrl(bannerPath).data.publicUrl
    : profile.banner_url;

  const { error } = await supabase
    .from("profiles")
    .update({
      avatar_url: avatarUrl,
      banner_url: bannerUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) throw new Error(`Gagal menyimpan gambar profil: ${error.message}`);

  const currentPaths = new Set([
    getOwnMediaPath(profile.avatar_url, user.id),
    getOwnMediaPath(profile.banner_url, user.id),
  ].filter((path): path is string => path !== null));
  const nextPaths = new Set([
    avatarPath ?? getOwnMediaPath(profile.avatar_url, user.id),
    bannerPath ?? getOwnMediaPath(profile.banner_url, user.id),
  ].filter((path): path is string => path !== null));
  const obsoletePaths = [...currentPaths].filter((path) => !nextPaths.has(path));
  let cleanupWarning = false;
  if (obsoletePaths.length > 0) {
    const { error: cleanupError } = await supabase.storage.from(PROFILE_MEDIA_BUCKET).remove(obsoletePaths);
    if (cleanupError) {
      console.error("Profile media cleanup failed.", { code: cleanupError.name });
      cleanupWarning = true;
    }
  }

  revalidatePath("/");
  revalidatePath("/players");
  revalidatePath("/profile");
  return { success: true, cleanupWarning };
}
