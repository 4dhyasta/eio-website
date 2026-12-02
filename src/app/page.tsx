import { AppShell } from "@/components/app-shell";
import { DiscordCommunityWidget } from "@/components/discord-community-widget";
import { SectionHeading } from "@/components/section-heading";
import { getRequestContext } from "@/lib/i18n";
import { translate } from "@/lib/messages";

export default async function Home() {
  const { language } = await getRequestContext();
  return (
    <AppShell>
      <SectionHeading eyebrow="EIO-WEBSITE" title={translate(language, "dashboard")} />
      <DiscordCommunityWidget language={language} />
    </AppShell>
  );
}
