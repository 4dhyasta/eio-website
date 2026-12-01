"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getSupabaseAdmin, getSupabaseServer } from "@/lib/supabase/server";

export type AuthState = { error?: string; notice?: string };

function validateUsername(value: string) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(value);
}

export async function signUpAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const robloxUsername = String(formData.get("robloxUsername") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!validateUsername(username)) {
    return { error: "Username web harus 3–20 karakter, hanya huruf, angka, dan underscore." };
  }
  if (robloxUsername.length < 3 || robloxUsername.length > 32) {
    return { error: "Masukkan username Roblox yang valid." };
  }
  if (password.length < 10) {
    return { error: "Password minimal 10 karakter." };
  }

  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: `${randomUUID()}@accounts.eio.invalid`,
    password,
    options: { data: { username: username.toLowerCase(), roblox_username: robloxUsername } },
  });

  if (error) {
    return { error: error.message.includes("duplicate") ? "Username web tersebut sudah dipakai." : "Pendaftaran gagal. Periksa input lalu coba lagi." };
  }
  if (!data.session) {
    return { error: "Akun dibuat, tetapi konfirmasi email masih aktif. Matikan email confirmation di Supabase Auth untuk mode username-only." };
  }

  redirect("/profile");
}

export async function signInAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!validateUsername(username) || !password) return { error: "Username atau password salah." };

  const supabase = await getSupabaseServer();
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (profileError) {
    console.error("Login failed: profile lookup error.", { code: profileError.code });
    return { error: "Username atau password salah." };
  }
  if (!profile) {
    console.error("Login failed: profile lookup returned no profile.");
    return { error: "Username atau password salah." };
  }

  const admin = await getSupabaseAdmin();
  const { data: authUser, error: userError } = await admin.auth.admin.getUserById(profile.id);
  if (userError || !authUser.user.email) {
    console.error("Login failed: Auth user lookup failed.", { code: userError?.code });
    return { error: "Username atau password salah." };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: authUser.user.email,
    password,
  });
  if (error) {
    console.error("Login failed: password sign-in rejected.", { code: error.code, status: error.status });
    return { error: "Username atau password salah." };
  }

  redirect("/profile");
}

export async function signOutAction() {
  const supabase = await getSupabaseServer();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(`Gagal keluar: ${error.message}`);
  redirect("/");
}
