"use client";

import { createBrowserClient } from "@supabase/ssr";

const PROFILE_MEDIA_BUCKET = "profile-media";

export function getSupabaseBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase belum dikonfigurasi untuk upload gambar profil.");
  }
  return createBrowserClient(url, anonKey);
}

export { PROFILE_MEDIA_BUCKET };
