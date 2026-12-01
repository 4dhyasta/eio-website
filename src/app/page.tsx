import { AppShell } from "@/components/app-shell";
import { DiscordCommunityWidget } from "@/components/discord-community-widget";
import { SectionHeading } from "@/components/section-heading";

export default function Home() {
  return (
    <AppShell>
      <SectionHeading eyebrow="EIO-WEBSITE" title="Dashboard" />
      <DiscordCommunityWidget />
    </AppShell>
  );
}
