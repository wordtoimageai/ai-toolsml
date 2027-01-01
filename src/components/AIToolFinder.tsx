import { useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Loader2, Sparkles, AlertCircle, Square, LogIn } from "lucide-react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { tools } from "@/data/tools";
import { toolFinderInput, validateCatalogResult, type ToolFinderResult } from "../../supabase/functions/_shared/tool-finder-contract";

const examples = ["Write blog posts on a free plan", "Remove backgrounds from product photos", "Help me code and debug a website"];

const AIToolFinder = () => {
  const { user, loading: authLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const [need, setNeed] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ToolFinderResult | null>(null);
  const controller = useRef<AbortController | null>(null);
  const resultsSection = useRef<HTMLElement | null>(null);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (result) resultsSection.current?.scrollIntoView({
      block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [result]);

  const stop = () => {
    controller.current?.abort();
    controller.current = null;
    setLoading(false);
  };

  const recommend = async (event: React.FormEvent) => {
    event.preventDefault();
    if (controller.current) return;
    setError("");
    if (!user) {
      setError("Please sign in to use the AI tool finder.");
      return;
    }
    const parsed = toolFinderInput.safeParse({ need });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please describe your task.");
      return;
    }
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    setResult(null);
    try {
      const { data, error: failure } = await supabase.functions.invoke("recommend-tools", {
        body: parsed.data, signal: request.signal,
      });
      if (request.signal.aborted) return;
      if (failure) {
        let message = "The AI tool finder is unavailable right now. Please try again later.";
        if (failure instanceof FunctionsHttpError) {
          const details: unknown = await failure.context.json().catch(() => null);
          if (details && typeof details === "object" && "error" in details && typeof details.error === "string") message = details.error;
        }
        throw new Error(message);
      }
      setResult(validateCatalogResult(data, tools.map(tool => tool.id)));
    } catch (failure) {
      if (!request.signal.aborted) setError(failure instanceof Error ? failure.message : "Please try again later.");
    } finally {
      if (controller.current === request) {
        controller.current = null;
        setLoading(false);
      }
    }
  };

  return (
    <>
      <Button variant="secondary" className="min-h-[44px] gap-2 mt-5" onClick={() => setOpen(true)}>
        <Sparkles className="h-4 w-4" /> Find tools with AI <ArrowRight className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={value => { setOpen(value); if (!value) stop(); }}>
        <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto p-5 sm:p-8">
          <DialogHeader className="text-left">
            <Badge variant="secondary" className="w-fit gap-1.5 mb-2"><Sparkles className="h-3.5 w-3.5" /> ToolsML AI</Badge>
            <DialogTitle className="text-2xl sm:text-3xl">Find your next tool</DialogTitle>
            <DialogDescription>What are you working on?</DialogDescription>
          </DialogHeader>
          {authLoading ? (
            <p className="text-sm text-muted-foreground py-4">Checking your account…</p>
          ) : !user ? (
            <div className="space-y-4 py-2">
              <p className="text-sm text-muted-foreground leading-relaxed">
                Sign in with your ToolsML account to get AI-powered tool recommendations from our catalog.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button asChild className="min-h-[44px] gap-2 sm:flex-1">
                  <Link to="/auth" onClick={() => setOpen(false)}>
                    <LogIn className="h-4 w-4" /> Sign in to continue
                  </Link>
                </Button>
                <Button asChild variant="outline" className="min-h-[44px]">
                  <Link to="/browse" onClick={() => setOpen(false)}>Browse all tools</Link>
                </Button>
              </div>
            </div>
          ) : (
          <>
          <form onSubmit={recommend} className="space-y-3" noValidate>
            <Label htmlFor="tool-finder-need">Describe your task</Label>
            <Textarea id="tool-finder-need" value={need} onChange={event => setNeed(event.target.value)}
              placeholder="I need to turn long videos into short social clips, ideally with a free plan…"
              maxLength={1200} rows={4} disabled={loading} aria-invalid={Boolean(error)} aria-describedby="tool-finder-note tool-finder-error"
              className="resize-y min-h-[112px] text-base" />
            <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
              <p id="tool-finder-note">Your description is sent to AI. Don’t include personal or confidential information.</p>
              <span className="shrink-0 tabular-nums">{need.length}/1,200</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {examples.map(example => <Button key={example} type="button" variant="outline" size="sm" disabled={loading}
                onClick={() => { setNeed(example); setError(""); }} className="h-auto min-h-[44px] whitespace-normal text-left justify-start text-xs">{example}</Button>)}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <Button type="submit" disabled={loading} className="min-h-[44px] gap-2 sm:flex-1">
                {loading ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Sparkles className="h-4 w-4" />}
                {loading ? "Finding matches…" : "Recommend tools"}
              </Button>
              {loading && <Button type="button" variant="outline" onClick={stop} className="min-h-[44px] gap-2"><Square className="h-3 w-3" /> Stop</Button>}
            </div>
          </form>
          <div aria-live="polite" aria-busy={loading}>
            {error && <p id="tool-finder-error" role="alert" className="flex gap-2 items-start text-sm text-destructive"><AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />{error}</p>}
            {result && <section ref={resultsSection} className="space-y-4 border-t border-border pt-5">
              <h3 className="text-lg font-semibold text-foreground">{result.recommendations.length ? "Your matches" : "No close matches"}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{result.summary}</p>
              <div className="grid sm:grid-cols-2 gap-4">
                {result.recommendations.map((match, index) => {
                  const tool = tools.find(item => item.id === match.id);
                  if (!tool) return null;
                  return <article key={tool.id} className="border-2 border-border rounded-lg p-6 bg-card text-card-foreground flex flex-col gap-3 min-w-0">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl shrink-0" aria-hidden="true">{tool.icon}</span>
                      <h4 className="font-semibold text-lg line-clamp-2">{tool.title}</h4>
                    </div>
                    <div className="flex flex-wrap gap-2"><Badge variant="outline">{tool.pricing}</Badge>{index === 0 && <Badge variant="secondary">Best match</Badge>}</div>
                    <p className="text-sm text-muted-foreground leading-relaxed flex-1">{match.reason}</p>
                    <Button asChild variant="outline" className="min-h-[44px] gap-2 w-full"><Link to={`/tool/${tool.id}`} aria-label={`View ${tool.title} details`} onClick={() => setOpen(false)}>View details<ArrowRight className="h-4 w-4 shrink-0" /></Link></Button>
                  </article>;
                })}
              </div>
              <p className="text-xs text-muted-foreground">AI suggestions may be imperfect. Check current pricing and features before choosing.</p>
              {!result.recommendations.length && <Button asChild variant="outline" className="min-h-[44px]"><Link to="/browse">Browse all tools</Link></Button>}
            </section>}
          </div>
          </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AIToolFinder;