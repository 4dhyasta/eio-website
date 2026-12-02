import { cache } from "react";
import { redirect } from "next/navigation";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase/server";

export const getSignedInProfile = cache(async function getSignedInProfile() {
  if (!isSupabaseConfigured()) return null;

  const supabase = await getSupabaseServer();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id,username,roblox_username,profile_label,bio,avatar_url,banner_url,roblox_profile_url,role,preferred_language")
    .eq("id", user.id)
    .single();

  if (error) throw new Error(`Gagal memuat profil: ${error.message}`);
  return { user, profile };
});

export async function requireSignedInProfile() {
  const result = await getSignedInProfile();
  if (!result) redirect(isSupabaseConfigured() ? "/login" : "/?setup=required");
  return result;
}

export async function requireAdminProfile() {
  const result = await requireSignedInProfile();
  if (result.profile.role !== "admin") redirect("/profile?access=denied");
  return result;
}
