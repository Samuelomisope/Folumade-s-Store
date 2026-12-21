import { randomUUID } from "node:crypto";
import { AwsClient } from "aws4fetch";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Reads the file's first bytes to decide its real type. The browser's claimed type is not trusted. */
export function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { type: "image/png", ext: "png" };
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return { type: "image/webp", ext: "webp" };
  return null;
}

/** Cloudflare R2 over its S3-compatible API. Returns null unless every setting is present. `fetchImpl` is injectable for tests. */
export function createR2({ accountId, accessKeyId, secretAccessKey, bucket, publicUrl }, fetchImpl = fetch) {
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) return null;
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
  const base = publicUrl.replace(/\/+$/, "");
  return {
    publicBase: base,
    async putImage(buf) {
      const kind = sniffImage(buf);
      if (!kind) return null;
      const key = `products/${randomUUID()}.${kind.ext}`;
      const req = await client.sign(`https://${accountId}.r2.cloudflarestorage.com/${bucket}/${key}`, {
        method: "PUT", body: buf, headers: { "Content-Type": kind.type, "Cache-Control": "public, max-age=31536000, immutable" },
      });
      const res = await fetchImpl(req);
      if (!res.ok) throw new Error(`R2 upload failed with status ${res.status}`);
      return `${base}/${key}`;
    },
  };
}
