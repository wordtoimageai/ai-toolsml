import { describe, expect, test } from "bun:test";
import { inflateSync } from "node:zlib";

// Explicit deployment regression check: bun test scripts/og-image-live.test.ts
const base = process.env.VITE_SUPABASE_URL;
if (!base) throw new Error("VITE_SUPABASE_URL is required for live image checks");

describe("Deployed social share images", () => {
  for (const query of ["type=home", "type=tool&id=chatgpt", "type=category&id=writing"]) {
    test(`renders a real PNG for ${query}`, async () => {
      const response = await fetch(`${base}/functions/v1/og-image?${query}&format=png&check=${Date.now()}`);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("image/png");
      const png = Buffer.from(await response.arrayBuffer());
      expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(png.readUInt32BE(16)).toBe(1200);
      expect(png.readUInt32BE(20)).toBe(630);
      const chunks: Buffer[] = [];
      for (let offset = 8; offset < png.length;) {
        const size = png.readUInt32BE(offset);
        if (png.toString("ascii", offset + 4, offset + 8) === "IDAT") {
          chunks.push(png.subarray(offset + 8, offset + 8 + size));
        }
        offset += size + 12;
      }
      const pixels = inflateSync(Buffer.concat(chunks));
      expect(pixels.length).toBe(630 * (1200 * 4 + 1));
      // The old 138-byte fallback and any uniform/blank rendering must fail.
      expect(png.length).toBeGreaterThan(10_000);
      expect(new Set(pixels).size).toBeGreaterThan(100);
    }, 30_000);
  }
  test("punctuated tool titles still render their matching tool image", async () => {
    const images = await Promise.all(["otter.ai", "otter-ai"].map(async id => {
      const response = await fetch(`${base}/functions/v1/og-image?type=tool&id=${id}&check=${Date.now()}`);
      expect(response.status).toBe(200);
      return Buffer.from(await response.arrayBuffer());
    }));
    expect(images[0].equals(images[1])).toBe(true);
  });
  test("invalid image parameters return an uncached error", async () => {
    const response = await fetch(`${base}/functions/v1/og-image?type=invalid`);
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
