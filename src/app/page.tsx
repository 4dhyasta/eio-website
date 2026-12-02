import { AppShell } from "@/components/app-shell";
import { DiscordCommunityWidget } from "@/components/discord-community-widget";
import { TopPlayerBillboard } from "@/components/top-player-billboard";
import { SectionHeading } from "@/components/section-heading";
import { getCommunityData } from "@/lib/data";
import { getRequestContext } from "@/lib/i18n";
import { translate } from "@/lib/messages";

export default async function Home() {
  const { language } = await getRequestContext();
  const { players } = await getCommunityData(language);
  return (
    <AppShell>
      <div className="dashboard-layout">
        <div className="dashboard-main">
          <SectionHeading eyebrow="EIO-WEBSITE" title={translate(language, "dashboard")} />
          <DiscordCommunityWidget language={language} />
        </div>
        <TopPlayerBillboard players={players.filter((player) => player.total > 0).slice(0, 3)} language={language} />
      </div>
    </AppShell>
  );
}
