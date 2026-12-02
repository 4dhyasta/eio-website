"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getRequestLanguage } from "@/lib/i18n";
import { translate } from "@/lib/messages";
import { getSupabaseAdmin, getSupabaseServer } from "@/lib/supabase/server";

export type AuthState = { error?: string; notice?: string };

function validateUsername(value: string) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(value);
}

export async function signUpAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const language = await getRequestLanguage();
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  const username = String(formData.get("username") ?? "").trim();
  const robloxUsername = String(formData.get("robloxUsername") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!validateUsername(username)) {
    return { error: t("invalidUsername") };
  }
  if (robloxUsername.length < 3 || robloxUsername.length > 32) {
    return { error: t("invalidRobloxUsername") };
  }
  if (password.length < 10) {
    return { error: t("passwordTooShort") };
  }

  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: `${randomUUID()}@accounts.eio.invalid`,
    password,
    options: { data: { username: username.toLowerCase(), roblox_username: robloxUsername } },
  });

  if (error) {
    return { error: error.message.includes("duplicate") ? (language === "id" ? "Username web tersebut sudah dipakai." : "That website username is already in use.") : t("signupFailure") };
  }
  if (!data.session) {
    return { error: t("confirmationRequired") };
  }

  redirect("/profile");
}

export async function signInAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const language = await getRequestLanguage();
  const wrongCredentials = translate(language, "wrongCredentials");
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!validateUsername(username) || !password) return { error: wrongCredentials };

  const supabase = await getSupabaseServer();
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (profileError) {
    console.error("Login failed: profile lookup error.", { code: profileError.code });
    return { error: wrongCredentials };
  }
  if (!profile) {
    console.error("Login failed: profile lookup returned no profile.");
    return { error: wrongCredentials };
  }

  const admin = await getSupabaseAdmin();
  const { data: authUser, error: userError } = await admin.auth.admin.getUserById(profile.id);
  if (userError || !authUser.user.email) {
    console.error("Login failed: Auth user lookup failed.", { code: userError?.code });
    return { error: wrongCredentials };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: authUser.user.email,
    password,
  });
  if (error) {
    console.error("Login failed: password sign-in rejected.", { code: error.code, status: error.status });
    return { error: wrongCredentials };
  }

  redirect("/profile");
}

export async function signOutAction() {
  const supabase = await getSupabaseServer();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(`Gagal keluar: ${error.message}`);
  redirect("/");
}
