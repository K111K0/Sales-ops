// @ts-nocheck - Deno runtime (Supabase Edge Functions)
// Compatibility endpoint for legacy callers that still invoke cs_cart_admin_sync_invoke.
import { corsPreflight, jsonResponse, parseSyncRequest, runCsCartSync } from '../_shared/cs-cart-sync.ts';

Deno.serve(async (req: Request) => {
  const preflight = corsPreflight(req);
  if (preflight) return preflight;

  try {
    const syncRequest = await parseSyncRequest(req);
    const result = await runCsCartSync({
      ...syncRequest,
      reason: syncRequest.reason || 'legacy-cs-cart-admin-sync-invoke',
    });

    return jsonResponse({
      ...result,
      legacy_endpoint: true,
    });
  } catch (error) {
    console.error('[cs_cart_admin_sync_invoke] error:', error);
    return jsonResponse(
      {
        success: false,
        legacy_endpoint: true,
        error: String(error instanceof Error ? error.message : error),
        timestamp: new Date().toISOString(),
      },
      500
    );
  }
});

