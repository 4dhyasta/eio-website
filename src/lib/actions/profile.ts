"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSignedInProfile } from "@/lib/auth";
import { getSupabaseServer } from "@/lib/supabase/server";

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
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim();
  const bannerUrl = String(formData.get("bannerUrl") ?? "").trim();
  const robloxUrl = String(formData.get("robloxUrl") ?? "").trim();
  const password = String(formData.get("newPassword") ?? "");

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) throw new Error("Username web harus 3–20 karakter, hanya huruf, angka, dan underscore.");
  if (bio.length > 240) throw new Error("Bio maksimal 240 karakter.");
  if (password && password.length < 10) throw new Error("Password baru minimal 10 karakter.");
  const avatar = optionalUrl(avatarUrl);
  const banner = optionalUrl(bannerUrl);
  const roblox = optionalUrl(robloxUrl);
  if ((avatarUrl && !avatar) || (bannerUrl && !banner) || (robloxUrl && !roblox)) {
    throw new Error("URL harus memakai protokol http atau https.");
  }

  const supabase = await getSupabaseServer();
  const { error } = await supabase
    .from("profiles")
    .update({
      username: username.toLowerCase(),
      roblox_username: robloxUsername,
      bio,
      avatar_url: avatar,
      banner_url: banner,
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
