import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_tool_submissions",
  title: "List my tool submissions",
  description:
    "List the tools the signed-in vendor has submitted to ToolsML with their review status. Returns nothing for accounts without vendor access.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("tool_submissions")
      .select("id, tool_name, tool_url, category, pricing_model, status, created_at")
      .eq("vendor_id", ctx.getUserId())
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .limit(100);
    if (error) return { content: [{ type: "text", text: "Could not load submissions." }], isError: true };
    const submissions = (data ?? []).map((row) => ({
      id: String(row.id),
      toolName: String(row.tool_name),
      toolUrl: String(row.tool_url),
      category: String(row.category),
      pricingModel: (row.pricing_model as string | null) ?? null,
      status: (row.status as string | null) ?? null,
      createdAt: (row.created_at as string | null) ?? null,
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(submissions) }],
      structuredContent: { submissions },
    };
  },
});
