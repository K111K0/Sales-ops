// @ts-nocheck - Deno runtime (Supabase Edge Functions)
import { corsPreflight, jsonResponse, runCsCartSync } from '../_shared/cs-cart-sync.ts';

Deno.serve(async (req: Request) => {
  const preflight = corsPreflight(req);
  if (preflight) return preflight;

  const startedAt = Date.now();
  try {
    const result = await runCsCartSync({
      mode: 'full',
      reason: 'scheduled-cs-cart-sync',
    });

    return jsonResponse(
      {
        ...result,
        scheduled: true,
      },
      200
    );
  } catch (error) {
    console.error('[scheduled-cs-cart-sync] error:', error);
    return jsonResponse(
      {
        success: false,
        scheduled: true,
        error: String(error instanceof Error ? error.message : error),
        duration_ms: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      500
    );
  }
});

