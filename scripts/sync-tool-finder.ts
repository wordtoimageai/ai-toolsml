import { tools } from "../src/data/tools";
import { mkdir, copyFile, writeFile } from "node:fs/promises";

const directory = "supabase/functions/_shared";
await mkdir(`${directory}/generated/ai-gateway`, { recursive: true });
await copyFile("src/generated/ai-gateway/models.d.ts", `${directory}/generated/ai-gateway/models.d.ts`);
await writeFile(`${directory}/tool-finder-catalog.json`, JSON.stringify(tools.map(tool => ({
  id: tool.id, title: tool.title, description: tool.description,
  category: tool.category, tags: tool.tags, pricing: tool.pricing,
  priceInfo: tool.priceInfo, features: tool.features, cons: tool.cons,
}))));
console.log(`Synced ${tools.length} catalog tools and Gateway types.`);