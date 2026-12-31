import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { catalog, toToolDetail } from "../catalog";

export default defineTool({
  name: "get_tool",
  title: "Get AI tool details",
  description:
    "Get the full ToolsML listing for one AI tool: features, pros, cons, pricing notes, rating and official website.",
  inputSchema: {
    id: z.string().min(1).max(100).describe("Tool id from search_tools, for example chatgpt."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ id }) => {
    const wanted = id.trim().toLowerCase();
    const tool = catalog().find((entry) => entry.id.toLowerCase() === wanted);
    if (!tool) throw new ToolError(`No tool with id "${id}". Use search_tools to find valid ids.`);
    const detail = toToolDetail(tool);
    return {
      content: [{ type: "text", text: JSON.stringify(detail) }],
      structuredContent: { tool: detail },
    };
  },
});
