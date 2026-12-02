import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = path.join(root, "src", "lib", "sclp-towers.json");
const outputPath = path.join(root, "src", "lib", "wiki-tower-pages.json");
const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
const bucketName = process.env.R2_BUCKET_NAME?.trim();
const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim().replace(/\/+$/, "");
const requiredEnvironment = {
  CLOUDFLARE_ACCOUNT_ID: accountId,
  R2_ACCESS_KEY_ID: accessKeyId,
  R2_SECRET_ACCESS_KEY: secretAccessKey,
  R2_BUCKET_NAME: bucketName,
  R2_PUBLIC_BASE_URL: publicBaseUrl,
};
const missingEnvironment = Object.entries(requiredEnvironment)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingEnvironment.length > 0) {
  throw new Error(`Missing Cloudflare R2 configuration: ${missingEnvironment.join(", ")}`);
}
if (!/^https:\/\//i.test(publicBaseUrl)) {
  throw new Error("R2_PUBLIC_BASE_URL must be an HTTPS public bucket URL or custom domain.");
}

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId, secretAccessKey },
});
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

function getImageExtension(contentType) {
  const extensions = {
    "image/avif": "avif",
    "image/gif": "gif",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const extension = extensions[contentType];
  if (!extension) throw new Error(`Unsupported wiki image content type: ${contentType || "missing"}`);
  return extension;
}

async function uploadTowerImage(tower, wiki, page) {
  const sourceUrl = page.thumbnail?.source;
  const imageSource = {
    gameCode: tower.gameCode,
    sourceId: tower.sourceId,
    name: tower.name,
    sourceUrl: `https://${wiki.host}/wiki/${encodeURIComponent(page.title.replaceAll(" ", "_"))}`,
    wikiName: wiki.name,
    imageUrl: null,
  };
  if (!sourceUrl) return imageSource;

  const parsedSourceUrl = new URL(sourceUrl);
  if (parsedSourceUrl.protocol !== "https:") {
    throw new Error(`Refusing non-HTTPS wiki image URL for ${tower.name}.`);
  }
  const response = await fetch(parsedSourceUrl, {
    headers: { "User-Agent": "eio-website tower image catalogue/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Image download failed for ${tower.name} (HTTP ${response.status}).`);

  const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const extension = getImageExtension(contentType);
  const objectKey = `tower-art/${tower.gameCode.toLowerCase()}/${tower.sourceId}.${extension}`;
  await r2.send(new PutObjectCommand({
    Bucket: bucketName,
    Key: objectKey,
    Body: Buffer.from(await response.arrayBuffer()),
    ContentType: contentType,
    CacheControl: "public, max-age=31536000, immutable",
  }));
  imageSource.imageUrl = `${publicBaseUrl}/${objectKey}`;
  return imageSource;
}

async function mapWithConcurrency(items, concurrency, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex++;
      results[currentIndex] = await callback(items[currentIndex]);
    }
  });
  await Promise.all(workers);
  return results;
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

    const mappedPages = Object.values(payload.query?.pages ?? [])
      .filter((page) => page.title)
      .map((page) => ({
        page,
        tower: batch.find((item) => normalizeTitle(item.name) === normalizeTitle(page.title)),
      }))
      .filter((item) => item.tower);
    images.push(...await mapWithConcurrency(mappedPages, 4, ({ page, tower }) =>
      uploadTowerImage(tower, wiki, page)));
  }

  const uploaded = images.filter((image) => image.gameCode === gameCode && image.imageUrl).length;
  console.log(`${gameCode}: uploaded ${uploaded}/${towers.length} tower thumbnails.`);
}

images.sort((a, b) => a.gameCode.localeCompare(b.gameCode) || a.sourceId - b.sourceId);
await writeFile(outputPath, `${JSON.stringify(images, null, 2)}\n`);
const uploadedCount = images.filter((image) => image.imageUrl).length;
console.log(`Uploaded ${uploadedCount}/${images.length} mapped tower images to R2.`);
console.log(`Wrote the image map to src/lib/wiki-tower-pages.json.`);
