import { translate, type Language } from "@/lib/messages";

export function DiscordCommunityWidget({ language }: { language: Language }) {
  const serverId = process.env.NEXT_PUBLIC_DISCORD_SERVER_ID?.trim() ?? "";
  const validServerId = /^\d{17,20}$/.test(serverId);

  return (
    <section className="discord-widget-shell" aria-label={translate(language, "discordWidgetLabel")}>
      {validServerId ? (
        <iframe
          title={translate(language, "discordWidgetTitle")}
          src={`https://discord.com/widget?id=${serverId}&theme=dark`}
          width="350"
          height="500"
          loading="lazy"
        />
      ) : (
        <div className="discord-widget-unconfigured">
          <strong>{translate(language, "discordWidgetUnconfigured")}</strong>
          <span>{translate(language, "discordWidgetDescription")}</span>
        </div>
      )}
    </section>
  );
}
