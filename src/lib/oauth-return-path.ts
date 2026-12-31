// Validates a post-sign-in return path so it can only point inside this app.
export function oauthReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return "/";
  // A fixed parsing origin keeps validation independent of the current page.
  const origin = "https://app.invalid";
  try {
    const target = new URL(value, origin);
    if (target.origin !== origin || target.pathname.startsWith("//")) return "/";
    return target.pathname + target.search + target.hash;
  } catch {
    return "/";
  }
}

// Social sign-in leaves the site and comes back to /auth, so the return path
// is kept for a short time in this tab only.
const STORAGE_KEY = "toolsml-auth-return";
const MAX_AGE_MS = 15 * 60 * 1000;

export function rememberReturnPath(path: string): void {
  try {
    if (path === "/") {
      sessionStorage.removeItem(STORAGE_KEY);
      return;
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    // Storage can be unavailable; sign-in then returns to the home page.
  }
}

export function readReturnPath(): string {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return "/";
    const stored = JSON.parse(raw) as { path?: unknown; at?: unknown };
    if (typeof stored.at !== "number" || Date.now() - stored.at > MAX_AGE_MS) return "/";
    return oauthReturnPath(stored.path);
  } catch {
    return "/";
  }
}

export function clearReturnPath(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}
