import { auth, defineMcp } from "@lovable.dev/mcp-js";
import searchToolsTool from "./tools/search-tools";
import getToolTool from "./tools/get-tool";
import listCategoriesTool from "./tools/list-categories";
import getMyProfileTool from "./tools/get-my-profile";
import listMySubmissionsTool from "./tools/list-my-submissions";

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy.
const projectRef = import.meta.env['VITE_SUPABASE_PROJECT_ID'] ?? "project-ref-unset";

export default defineMcp({
  name: "ai-toolsml",
  title: "ai-toolsml",
  version: "0.1.0",
  instructions:
    "Tools for ToolsML, a directory of AI tools. Search and read the AI tool catalog, list its categories, and read the signed-in user's own account and tool submissions.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [searchToolsTool, getToolTool, listCategoriesTool, getMyProfileTool, listMySubmissionsTool],
});
