// @ts-nocheck - Deno runtime (Supabase Edge Functions)
import { corsPreflight, jsonResponse, parseSyncRequest, runCsCartSync } from '../_shared/cs-cart-sync.ts';

Deno.serve(async (req: Request) => {
  const preflight = corsPreflight(req);
  if (preflight) return preflight;

  try {
    const syncRequest = await parseSyncRequest(req);
    const result = await runCsCartSync({
      ...syncRequest,
      reason: syncRequest.reason || 'manual-cs-cart-sync',
    });

    return jsonResponse(result, 200);
  } catch (error) {
    console.error('[cs-cart-sync] error:', error);
    return jsonResponse(
      {
        success: false,
        error: String(error instanceof Error ? error.message : error),
        timestamp: new Date().toISOString(),
      },
      500
    );
  }
});

