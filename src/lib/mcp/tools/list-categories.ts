import { defineTool } from "@lovable.dev/mcp-js";
import { catalog, SITE_URL } from "../catalog";

export default defineTool({
  name: "list_categories",
  title: "List tool categories",
  description: "List the ToolsML catalog categories with how many AI tools each one holds.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => {
    const counts = new Map<string, number>();
    for (const tool of catalog()) counts.set(tool.category, (counts.get(tool.category) ?? 0) + 1);
    const categories = [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, toolCount]) => ({ id, toolCount, url: `${SITE_URL}/category/${id}` }));
    return {
      content: [{ type: "text", text: JSON.stringify(categories) }],
      structuredContent: { categories },
    };
  },
});
