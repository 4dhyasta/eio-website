export const GAMES = [
  {
    code: "EToH",
    name: "Eternal Towers of Hell",
    url: "https://www.roblox.com/games/8562822414",
    placeId: 8562822414,
    universeId: 3264581003,
  },
  {
    code: "TEA",
    name: "The Eternal Abyss",
    url: "https://www.roblox.com/games/15873244701",
    placeId: 15873244701,
    universeId: 5488708927,
  },
  {
    code: "CSCD",
    name: "Caleb's Soul Crushing Domain",
    url: "https://www.roblox.com/games/10283991824",
    placeId: 10283991824,
    universeId: 3762953501,
  },
] as const;

export type GameCode = (typeof GAMES)[number]["code"];

export function getGame(code: string) {
  return GAMES.find((game) => game.code === code);
}

export function getDifficultyLabel(value: number) {
  if (value < 9) return "Insane";
  if (value < 10) return "Extreme";
  if (value < 11) return "Terrifying";
  if (value < 12) return "Catastrophic";
  if (value < 13) return "Horrific";
  if (value < 14) return "Unreal";
  return "Nil";
}
