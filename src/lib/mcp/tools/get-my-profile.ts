import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_my_profile",
  title: "Get my ToolsML profile",
  description: "Get the signed-in user's ToolsML account: name, email, plan and roles.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const userId = ctx.getUserId();
    const supabase = supabaseForUser(ctx);
    const [profile, roles] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, email, subscription_tier, subscription_expires_at, vendor_company")
        .eq("id", userId)
        .maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId).limit(20),
    ]);
    if (profile.error || roles.error) {
      return { content: [{ type: "text", text: "Could not load the profile." }], isError: true };
    }
    if (!profile.data) return { content: [{ type: "text", text: "No profile found for this account." }], isError: true };
    const result = {
      fullName: (profile.data.full_name as string | null) ?? null,
      email: (profile.data.email as string | null) ?? null,
      plan: (profile.data.subscription_tier as string | null) ?? "free",
      planExpiresAt: (profile.data.subscription_expires_at as string | null) ?? null,
      vendorCompany: (profile.data.vendor_company as string | null) ?? null,
      roles: (roles.data ?? []).map((row) => String(row.role)),
    };
    return {
      content: [{ type: "text", text: JSON.stringify(result) }],
      structuredContent: { profile: result },
    };
  },
});
