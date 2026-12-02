import type { ReactNode } from "react";
import { Crown } from "lucide-react";
import { AppShellClient } from "@/components/app-shell-client";
import { getRequestContext } from "@/lib/i18n";

export async function AppShell({ children }: { children: ReactNode }) {
  const { signedIn, language } = await getRequestContext();
  const profile = signedIn
    ? {
        username: signedIn.profile.username,
        avatarUrl: signedIn.profile.avatar_url,
        role: signedIn.profile.role,
      }
    : null;

  return <AppShellClient language={language} profile={profile}>{children}</AppShellClient>;
}

export function AdminBadge() {
  return <span className="admin-badge" title="Admin"><Crown size={13} fill="currentColor" /> Admin</span>;
}
