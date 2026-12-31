import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type OAuthResult = {
  data: {
    client?: { name?: string | null } | null;
    redirect_uri?: string | null;
    scope?: string | null;
    redirect_url?: string | null;
    redirect_to?: string | null;
  } | null;
  error: { message: string } | null;
};

// The installed client types may not yet describe the oauth helpers.
type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<OAuthResult>;
  approveAuthorization: (id: string) => Promise<OAuthResult>;
  denyAuthorization: (id: string) => Promise<OAuthResult>;
};
const oauth = () => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

const scopeLabel = (scope: string) => {
  if (scope === "openid") return "Confirm who you are";
  if (scope === "profile") return "Share your basic profile";
  if (scope === "email") return "Share your email address";
  return `Additional permission requested: ${scope}`;
};

const hostOf = (uri?: string | null) => {
  if (!uri) return null;
  try {
    return new URL(uri).host;
  } catch {
    return null;
  }
};

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<OAuthResult["data"]>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!authorizationId) {
        setLoadError("This connection link is incomplete. Start the connection again from your assistant.");
        return;
      }
      try {
        const { data: sess } = await supabase.auth.getSession();
        if (!sess.session) {
          const next = window.location.pathname + window.location.search;
          window.location.href = "/auth?next=" + encodeURIComponent(next);
          return;
        }
        if (active) setEmail(sess.session.user.email ?? null);
        const { data, error } = await oauth().getAuthorizationDetails(authorizationId);
        if (!active) return;
        if (error) {
          setLoadError("This connection request has expired or is no longer valid. Start the connection again from your assistant.");
          return;
        }
        const immediate = data?.redirect_url ?? data?.redirect_to;
        if (immediate && !data?.client) {
          window.location.href = immediate;
          return;
        }
        setDetails(data);
      } catch {
        if (active) setLoadError("We could not load this connection request. Please try again.");
      }
    })();
    return () => {
      active = false;
    };
  }, [authorizationId]);

  async function decide(approve: boolean) {
    setBusy(approve ? "approve" : "deny");
    setActionError(null);
    try {
      const { data, error } = approve
        ? await oauth().approveAuthorization(authorizationId)
        : await oauth().denyAuthorization(authorizationId);
      const target = data?.redirect_url ?? data?.redirect_to;
      if (error || !target) {
        setBusy(null);
        setActionError(
          approve
            ? "We could not approve the connection. Please try again."
            : "We could not cancel the connection. Please try again.",
        );
        return;
      }
      window.location.href = target;
    } catch {
      setBusy(null);
      setActionError("Something went wrong. Please try again.");
    }
  }

  async function switchAccount() {
    await supabase.auth.signOut();
    const next = window.location.pathname + window.location.search;
    window.location.href = "/auth?next=" + encodeURIComponent(next);
  }

  const clientName = details?.client?.name || "An app";
  const clientHost = hostOf(details?.redirect_uri);
  const scopes = (details?.scope ?? "").split(/\s+/).filter(Boolean);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background py-12 px-4">
      <Card className="w-full max-w-md border-2">
        {loadError ? (
          <>
            <CardHeader>
              <CardTitle className="text-xl">Connection unavailable</CardTitle>
              <CardDescription role="alert">{loadError}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full min-h-[44px]">
                <Link to="/">Back to ToolsML</Link>
              </Button>
            </CardContent>
          </>
        ) : !details ? (
          <CardContent className="flex items-center justify-center gap-2 py-12 text-muted-foreground" aria-live="polite">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading connection request…
          </CardContent>
        ) : (
          <>
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <ShieldCheck className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-xl break-words">Connect {clientName} to ToolsML</CardTitle>
              <CardDescription>This lets {clientName} use ToolsML as you.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-lg border p-3 text-sm">
                <p className="text-muted-foreground">Signed in as</p>
                <p className="font-medium break-all">{email ?? "your ToolsML account"}</p>
                <button type="button" onClick={switchAccount} className="mt-1 text-sm underline text-muted-foreground hover:text-foreground">
                  Use a different account
                </button>
              </div>

              {clientHost && (
                <p className="text-sm text-muted-foreground">
                  After you decide, you will return to <span className="font-medium text-foreground break-all">{clientHost}</span>.
                </p>
              )}

              <div className="space-y-2 text-sm">
                <p className="font-medium">{clientName} will be able to:</p>
                <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                  <li>Search and read the AI tool catalog</li>
                  <li>Read your ToolsML account details and plan</li>
                  <li>Read the tools you have submitted and their review status</li>
                  {scopes.map((scope) => (
                    <li key={scope}>{scopeLabel(scope)}</li>
                  ))}
                </ul>
                <p className="text-muted-foreground">This does not bypass ToolsML's permissions: it can only see what your account can see.</p>
              </div>

              {actionError && (
                <p role="alert" className="text-sm text-destructive">{actionError}</p>
              )}

              <div className="flex flex-col gap-2">
                <Button className="w-full min-h-[44px]" disabled={busy !== null} onClick={() => decide(true)}>
                  {busy === "approve" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Approve
                </Button>
                <Button variant="outline" className="w-full min-h-[44px]" disabled={busy !== null} onClick={() => decide(false)}>
                  {busy === "deny" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Cancel connection
                </Button>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </main>
  );
}
