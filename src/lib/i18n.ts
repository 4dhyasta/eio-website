import { cookies } from "next/headers";
import { cache } from "react";
import { getSignedInProfile } from "@/lib/auth";
import type { Language } from "@/lib/messages";

export type { Language } from "@/lib/messages";

export async function getRequestLanguage(): Promise<Language> {
  const cookieStore = await cookies();
  return cookieStore.get("eio-language")?.value === "en" ? "en" : "id";
}

export const getRequestContext = cache(async () => {
  const signedIn = await getSignedInProfile();
  if (signedIn) {
    const preference = signedIn.profile.preferred_language;
    if (preference !== "id" && preference !== "en") {
      throw new Error("Preferensi bahasa profil tidak valid.");
    }
    return { signedIn, language: preference };
  }

  return { signedIn: null, language: await getRequestLanguage() };
});
