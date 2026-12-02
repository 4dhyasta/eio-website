import Image from "next/image";
import Link from "next/link";
import { Crown } from "lucide-react";
import type { Player } from "@/lib/data";
import { translate, type Language } from "@/lib/messages";

export function TopPlayerBillboard({ players, language }: { players: Player[]; language: Language }) {
  return (
    <aside className="top-player-billboard" aria-label={translate(language, "topPlayers")}>
      <div className="billboard-bezel">
        <div className="billboard-screen">
          <div className="billboard-header">
            <span className="billboard-live"><i /> {translate(language, "liveRanking")}</span>
            <Crown size={17} aria-hidden="true" />
          </div>
          <h2 className="billboard-title" aria-label={translate(language, "topPlayers")}>
            <span className="billboard-title-visual" data-text={translate(language, "topPlayers")} aria-hidden="true">
              {translate(language, "topPlayers")}
            </span>
          </h2>
          <div className="billboard-list">
            {players.map((player, index) => (
              <Link
                className={`billboard-player billboard-player-${index + 1}`}
                href={`/players/${encodeURIComponent(player.username)}`}
                key={player.id}
              >
                <span className="billboard-rank">{String(index + 1).padStart(2, "0")}</span>
                <span className="billboard-avatar">
                  {player.avatarUrl
                    ? <Image src={player.avatarUrl} alt="" width={38} height={38} unoptimized />
                    : player.username.charAt(0).toUpperCase()}
                </span>
                <span className="billboard-player-copy">
                  <strong>{player.username}</strong>
                  <small>{player.hardest}</small>
                </span>
                <span className="billboard-clears">{player.total}<small>CLR</small></span>
              </Link>
            ))}
            {players.length === 0 && (
              <p className="billboard-empty">{translate(language, "noRankedPlayers")}</p>
            )}
          </div>
          <span className="billboard-footer">EIO // OBBYIST NETWORK</span>
        </div>
      </div>
    </aside>
  );
}
