import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { catalog, toToolSummary } from "../catalog";

export default defineTool({
  name: "search_tools",
  title: "Search AI tools",
  description:
    "Search the ToolsML catalog of AI tools by keyword, category and pricing. Returns short summaries with ids for get_tool.",
  inputSchema: {
    query: z.string().max(200).optional().describe("Keyword matched against tool name, description, tags and category."),
    category: z.string().max(50).optional().describe("Category id such as writing, design or coding. See list_categories."),
    pricing: z.enum(["Free", "Freemium", "Paid", "Subscription"]).optional().describe("Pricing model to keep."),
    limit: z.number().int().min(1).max(50).optional().describe("Maximum results to return. Defaults to 10."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ query, category, pricing, limit }) => {
    const needle = query?.trim().toLowerCase();
    const wantedCategory = category?.trim().toLowerCase();
    const matches = catalog()
      .filter((tool) => {
        if (wantedCategory && tool.category.toLowerCase() !== wantedCategory) return false;
        if (pricing && tool.pricing !== pricing) return false;
        if (!needle) return true;
        return (
          tool.title.toLowerCase().includes(needle) ||
          tool.description.toLowerCase().includes(needle) ||
          tool.category.toLowerCase().includes(needle) ||
          tool.tags.some((tag) => tag.toLowerCase().includes(needle))
        );
      })
      .sort((a, b) => b.rating - a.rating);
    const tools = matches.slice(0, limit ?? 10).map(toToolSummary);
    return {
      content: [{ type: "text", text: JSON.stringify({ total: matches.length, tools }) }],
      structuredContent: { total: matches.length, tools },
    };
  },
});
