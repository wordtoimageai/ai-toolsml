import { describe, expect, test } from "bun:test";
import { toolFinderInput, validateCatalogResult } from "../supabase/functions/_shared/tool-finder-contract";
import { tools } from "../src/data/tools";
import catalog from "../supabase/functions/_shared/tool-finder-catalog.json";

describe("Catalog-grounded tool recommendations", () => {
  test("rejects invented tool IDs", () => {
    expect(() => validateCatalogResult({ summary: "A match", recommendations: [{ id: "invented-ai", reason: "A useful match" }] }, tools.map(t => t.id))).toThrow();
  });
  test("accepts a real catalog tool", () => {
    expect(validateCatalogResult({ summary: "Writing", recommendations: [{ id: "chatgpt", reason: "Writing assistance" }] }, tools.map(t => t.id)).recommendations[0]?.id).toBe("chatgpt");
  });
  test("server catalog stays synced with the visitor catalog", () => {
    expect(catalog.map(t => t.id)).toEqual(tools.map(t => t.id));
  });
  test("blocks duplicate recommendations", () => {
    expect(() => validateCatalogResult({ summary: "Writing", recommendations: Array(2).fill({ id: "chatgpt", reason: "Writing" }) }, ["chatgpt"])).toThrow();
  });
  test("allows no relevant matches instead of fabricating tools", () => {
    expect(validateCatalogResult({ summary: "No match", recommendations: [] }, ["chatgpt"]).recommendations).toEqual([]);
  });
  test("validates description boundaries", () => {
    expect(toolFinderInput.safeParse({ need: "Need help" }).success).toBe(false);
    expect(toolFinderInput.safeParse({ need: "Write a blog post" }).success).toBe(true);
    expect(toolFinderInput.safeParse({ need: "a".repeat(1201) }).success).toBe(false);
  });
});