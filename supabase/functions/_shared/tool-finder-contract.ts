import { z } from "zod";

export const toolFinderInput = z.object({
  need: z.string().trim().min(10, "Describe your task in at least 10 characters.").max(1200, "Keep your description under 1,200 characters."),
}).strict();

export const toolFinderOutput = z.object({
  summary: z.string().min(1).max(600),
  recommendations: z.array(z.object({
    id: z.string().min(1),
    reason: z.string().min(1).max(500),
  }).strict()).max(5),
}).strict();

export type ToolFinderResult = z.infer<typeof toolFinderOutput>;

export function validateCatalogResult(value: unknown, catalogIds: readonly string[]): ToolFinderResult {
  const result = toolFinderOutput.parse(value);
  const ids = new Set(catalogIds);
  const seen = new Set<string>();
  for (const item of result.recommendations) {
    if (!ids.has(item.id) || seen.has(item.id)) {
      throw new Error("Invalid catalog recommendation");
    }
    seen.add(item.id);
  }
  return result;
}