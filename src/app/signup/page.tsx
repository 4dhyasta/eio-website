import { AppShell } from "@/components/app-shell";
import { AuthForm } from "@/components/auth-form";
import { getRequestContext } from "@/lib/i18n";

export default async function SignupPage() {
  const { language } = await getRequestContext();
  return <AppShell><AuthForm mode="signup" language={language} /></AppShell>;
}
