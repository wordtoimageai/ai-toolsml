# Architecture rules
- Keep AI inference and prompts in Lovable Cloud edge functions; browsers invoke functions so credentials never reach visitors.
- The tool finder shares its Zod contract from `supabase/functions/_shared` with the client; one contract prevents validation drift.
- Run `bun run sync:tool-finder` when catalog data or generated Gateway types change; the edge function cannot import application source at deployment.