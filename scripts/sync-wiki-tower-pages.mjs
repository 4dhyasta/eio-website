import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = path.join(root, "src", "lib", "sclp-towers.json");
const outputPath = path.join(root, "src", "lib", "wiki-tower-pages.json");
const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
const wikis = {
  EToH: { host: "jtoh.fandom.com", name: "EToH Wiki" },
  TEA: { host: "pom2.fandom.com", name: "TEA Wiki" },
  CSCD: { host: "cscdroblox.fandom.com", name: "CSCD Wiki" },
};

function normalizeTitle(title) {
  return title.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");
}

function chunks(items, size) {
  const result = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}

const images = [];

for (const [gameCode, wiki] of Object.entries(wikis)) {
  const towers = catalog.filter((tower) => tower.gameCode === gameCode);

  for (const batch of chunks(towers, 30)) {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      prop: "pageimages",
      piprop: "thumbnail",
      pithumbsize: "640",
      redirects: "1",
      titles: batch.map((tower) => tower.name).join("|"),
    });
    const response = await fetch(`https://${wiki.host}/api.php?${params}`, {
      headers: { "User-Agent": "eio-website tower image catalogue/1.0" },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`${wiki.host} returned HTTP ${response.status}`);

    const payload = await response.json();
    if (payload.error) throw new Error(`${wiki.host}: ${payload.error.info}`);

    for (const page of Object.values(payload.query?.pages ?? {})) {
      if (!page.thumbnail || !page.title) continue;

      const tower = batch.find((item) => normalizeTitle(item.name) === normalizeTitle(page.title));
      if (!tower) continue;

      images.push({
        gameCode,
        sourceId: tower.sourceId,
        name: tower.name,
        sourceUrl: `https://${wiki.host}/wiki/${encodeURIComponent(page.title.replaceAll(" ", "_"))}`,
        wikiName: wiki.name,
      });
    }
  }

  const count = images.filter((image) => image.gameCode === gameCode).length;
  console.log(`${gameCode}: ${count}/${towers.length} towers have a wiki thumbnail.`);
}

images.sort((a, b) => a.gameCode.localeCompare(b.gameCode) || a.sourceId - b.sourceId);
await writeFile(outputPath, `${JSON.stringify(images, null, 2)}\n`);
console.log(`Wrote ${images.length} wiki image-source links to src/lib/wiki-tower-pages.json.`);
