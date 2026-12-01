export function DiscordCommunityWidget() {
  const serverId = process.env.NEXT_PUBLIC_DISCORD_SERVER_ID?.trim() ?? "";
  const validServerId = /^\d{17,20}$/.test(serverId);

  return (
    <section className="discord-widget-shell" aria-label="Anggota online Discord EIO">
      {validServerId ? (
        <iframe
          title="Anggota online server Discord EIO"
          src={`https://discord.com/widget?id=${serverId}&theme=dark`}
          width="350"
          height="500"
          loading="lazy"
        />
      ) : (
        <div className="discord-widget-unconfigured">
          <strong>Widget Discord belum dikonfigurasi</strong>
          <span>Isi NEXT_PUBLIC_DISCORD_SERVER_ID dan aktifkan Server Widget di pengaturan Discord.</span>
        </div>
      )}
    </section>
  );
}
