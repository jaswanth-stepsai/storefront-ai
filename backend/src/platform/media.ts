import s3 from "@medusajs/file-s3";
import { newId, q } from "./db";
import { bucketConfig } from "./bucket";

// The type comes from the file's own first bytes, never from what the client says. SVG is not accepted (it can run script).
export function imageType(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b.subarray(0, 4).toString("hex") === "89504e47") return "image/png";
  if (b.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (b.subarray(0, 4).toString() === "GIF8") return "image/gif";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

// Pictures of storefronts go to the platform's bucket when there is one, otherwise into the database.
export function bucket(prefix: string) {
  const cfg = bucketConfig();
  return cfg ? new (s3 as any).services[0]({ logger: console }, { ...cfg, prefix }) : null;
}
export async function addMedia(storefrontId: string, mime: string, bytes: Buffer): Promise<string> {
  const id = newId("media"), files = bucket(`storefronts/${storefrontId}/`);
  if (!files) {
    await q("INSERT INTO storefront_media (id,storefront_id,mime,bytes) VALUES ($1,$2,$3,$4)", [id, storefrontId, mime, bytes]);
    return `${process.env.PUBLIC_API_URL || "http://localhost:9000"}/public/media/${id}`;
  }
  const f = await files.upload({ filename: `${id}.${mime.split("/")[1]}`, mimeType: mime, content: bytes.toString("base64"), access: "public" });
  await q("INSERT INTO storefront_media (id,storefront_id,mime,file_key) VALUES ($1,$2,$3,$4)", [id, storefrontId, mime, f.key]);
  return f.url;
}

// Both kinds of address contain the picture's id, so a picture is unused when no design of its storefront mentions it.
// A day of grace keeps pictures that are only in an open editor's undo steps.
export async function dropUnusedMedia(storefrontId: string, all = false) {
  const gone = await q<{ file_key: string | null }>(
    `DELETE FROM storefront_media m WHERE storefront_id=$1 AND ($2 OR (created_at < now() - interval '1 day'
       AND NOT EXISTS (SELECT 1 FROM storefronts f WHERE f.id=$1 AND concat(f.spec::text, f.draft::text) LIKE '%' || m.id || '%')
       AND NOT EXISTS (SELECT 1 FROM storefront_versions v WHERE v.storefront_id=$1 AND v.spec::text LIKE '%' || m.id || '%'))) RETURNING file_key`, [storefrontId, all]);
  const keys = gone.flatMap((g) => (g.file_key ? [{ fileKey: g.file_key }] : []));
  if (keys.length) await bucket("")?.delete(keys);
}
