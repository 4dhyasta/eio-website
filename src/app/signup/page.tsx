import { AppShell } from "@/components/app-shell";
import { AuthForm } from "@/components/auth-form";

export default function SignupPage() {
  return <AppShell><AuthForm mode="signup" /></AppShell>;
}
