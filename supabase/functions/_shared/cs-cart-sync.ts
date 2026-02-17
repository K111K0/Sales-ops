// @ts-nocheck - Deno runtime (Supabase Edge Functions)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const JSON_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-cscart-event, x-cs-cart-event, x-cscart-signature',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Content-Type': 'application/json',
};

const DEFAULT_ORDERS_URL = 'https://dhyafatech-uat.nazeel.net/api/orders';
const DEFAULT_PAGE_SIZE = 100;
const DEFAULT_MAX_PAGES = 10;
const UPSERT_CHUNK_SIZE = 500;

export interface CsCartSyncRequest {
  mode?: 'full' | 'single';
  orderId?: string | null;
  order?: Record<string, unknown> | null;
  reason?: string;
  pageSize?: number;
  maxPages?: number;
}

interface CSOrder {
  order_id?: string | number;
  issuer_id?: string | number | null;
  user_id?: string | number | null;
  is_parent_order?: string | boolean | null;
  parent_order_id?: string | number | null;
  company_id?: string | number | null;
  company?: string | null;
  timestamp?: string | number | null;
  firstname?: string | null;
  lastname?: string | null;
  email?: string | null;
  phone?: string | null;
  status?: string | null;
  total?: string | number | null;
  issuer_name?: string | null;
  issuer_email?: string | null;
  status_name?: string | null;
  cs_cart_user_id?: string | null;
  [key: string]: unknown;
}

interface SyncContext {
  supabase: ReturnType<typeof createClient>;
  ordersUrl: string;
  basicAuth: string;
  pageSize: number;
  maxPages: number;
  validCompanyIds?: Set<string>;
}

const toTrimmed = (value: unknown): string => String(value ?? '').trim();

const env = (...names: string[]): string => {
  for (const name of names) {
    const value = toTrimmed(Deno.env.get(name));
    if (value) return value;
  }
  return '';
};

const toPositiveInt = (value: unknown, fallback: number): number => {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const toNullableText = (value: unknown): string | null => {
  const text = toTrimmed(value);
  return text || null;
};

const toNullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toNullableIso = (value: unknown): string | null => {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null;
    const ms = value > 1_000_000_000_000 ? value : value * 1000;
    return new Date(ms).toISOString();
  }

  const asNumber = Number(value);
  if (Number.isFinite(asNumber) && asNumber > 0) {
    const ms = asNumber > 1_000_000_000_000 ? asNumber : asNumber * 1000;
    return new Date(ms).toISOString();
  }

  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const isTruthyFlag = (value: unknown): boolean => {
  const normalized = toTrimmed(value).toLowerCase();
  return normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'y';
};

const parseMaybeJson = async (req: Request): Promise<Record<string, unknown>> => {
  if (req.method === 'GET' || req.method === 'HEAD') return {};

  const contentType = toTrimmed(req.headers.get('content-type')).toLowerCase();
  if (!contentType.includes('application/json')) return {};

  try {
    const payload = await req.json();
    return payload && typeof payload === 'object' ? payload : {};
  } catch {
    return {};
  }
};

const normalizeOrdersUrl = (): string => {
  const direct = env('CSCART_ORDERS_URL', 'CS_CART_ORDERS_URL');
  if (direct) return direct;

  const base = env('CS_CART_API_URL', 'CSCART_BASE_URL');
  if (!base) return DEFAULT_ORDERS_URL;

  const cleaned = base.replace(/\/+$/, '');
  if (cleaned.includes('/api/orders')) return cleaned;
  return `${cleaned}/api/orders`;
};

const buildContext = (): SyncContext => {
  const supabaseUrl = env('SUPABASE_URL', 'VITE_SUPABASE_URL');
  const serviceRoleKey = env('SUPABASE_SERVICE_ROLE_KEY');
  const username = env('CSCART_USERNAME', 'CS_CART_USERNAME');
  const apiKey = env('CSCART_API_KEY', 'CS_CART_API_KEY');

  if (!supabaseUrl) throw new Error('Missing SUPABASE_URL (or VITE_SUPABASE_URL).');
  if (!serviceRoleKey) throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY.');
  if (!username || !apiKey) throw new Error('Missing CSCART_USERNAME/CSCART_API_KEY for CS-Cart Basic Auth.');

  const pageSize = toPositiveInt(env('CSCART_SYNC_PAGE_SIZE', 'CS_CART_SYNC_PAGE_SIZE'), DEFAULT_PAGE_SIZE);
  const maxPages = toPositiveInt(env('CSCART_SYNC_MAX_PAGES', 'CS_CART_SYNC_MAX_PAGES'), DEFAULT_MAX_PAGES);
  const ordersUrl = normalizeOrdersUrl();

  return {
    supabase: createClient(supabaseUrl, serviceRoleKey),
    ordersUrl,
    basicAuth: `Basic ${btoa(`${username}:${apiKey}`)}`,
    pageSize,
    maxPages,
  };
};

const responseFrom = (payload: unknown, status = 200): Response =>
  new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });

export const jsonResponse = responseFrom;

const extractOrderId = (payload: Record<string, unknown>): string => {
  const candidates = [
    payload.order_id,
    payload.orderId,
    payload.id,
    (payload.order as Record<string, unknown> | undefined)?.order_id,
    (payload.order as Record<string, unknown> | undefined)?.id,
    (payload.data as Record<string, unknown> | undefined)?.order_id,
    (payload.data as Record<string, unknown> | undefined)?.orderId,
    (payload.payload as Record<string, unknown> | undefined)?.order_id,
    (payload.payload as Record<string, unknown> | undefined)?.orderId,
  ];

  for (const candidate of candidates) {
    const id = toTrimmed(candidate);
    if (id) return id;
  }

  return '';
};

const firstOrderFromPayload = (payload: Record<string, unknown>): CSOrder | null => {
  if (payload.order && typeof payload.order === 'object') return payload.order as CSOrder;
  if (Array.isArray(payload.orders) && payload.orders[0] && typeof payload.orders[0] === 'object') {
    return payload.orders[0] as CSOrder;
  }
  if (payload.order_id || payload.orderId) return payload as CSOrder;
  return null;
};

const extractOrdersArray = (payload: unknown): CSOrder[] => {
  if (!payload || typeof payload !== 'object') return [];
  const data = payload as Record<string, unknown>;

  if (Array.isArray(data.orders)) return data.orders as CSOrder[];
  if (data.order && typeof data.order === 'object') return [data.order as CSOrder];
  return [];
};

const ensureUrl = (raw: string): URL => {
  try {
    return new URL(raw);
  } catch {
    throw new Error(`Invalid CS-Cart orders URL: ${raw}`);
  }
};

const withPageParams = (baseUrl: string, page: number, itemsPerPage: number): string => {
  const url = ensureUrl(baseUrl);
  if (!url.searchParams.get('sort_by')) url.searchParams.set('sort_by', 'date');
  if (!url.searchParams.get('sort_order')) url.searchParams.set('sort_order', 'desc');
  url.searchParams.set('page', String(page));
  url.searchParams.set('items_per_page', String(itemsPerPage));
  return url.toString();
};

const withOrderIdQuery = (baseUrl: string, orderId: string): string => {
  const url = ensureUrl(baseUrl);
  url.searchParams.set('order_id', orderId);
  url.searchParams.set('items_per_page', '1');
  url.searchParams.set('page', '1');
  return url.toString();
};

const withOrderIdPath = (baseUrl: string, orderId: string): string => {
  const url = ensureUrl(baseUrl);
  const path = url.pathname.replace(/\/+$/, '');
  url.pathname = `${path}/${encodeURIComponent(orderId)}`;
  url.search = '';
  return url.toString();
};

const fetchJson = async (ctx: SyncContext, url: string): Promise<Record<string, unknown>> => {
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: ctx.basicAuth,
    },
  });

  if (!res.ok) {
    const body = (await res.text()).slice(0, 500);
    throw new Error(`CS-Cart API error (${res.status}) for ${url}: ${body}`);
  }

  const json = await res.json();
  return json && typeof json === 'object' ? (json as Record<string, unknown>) : {};
};

const fetchSingleOrder = async (ctx: SyncContext, orderId: string): Promise<CSOrder | null> => {
  const attempts = [withOrderIdPath(ctx.ordersUrl, orderId), withOrderIdQuery(ctx.ordersUrl, orderId)];

  for (const endpoint of attempts) {
    try {
      const payload = await fetchJson(ctx, endpoint);
      const fromArray = extractOrdersArray(payload).find((order) => toTrimmed(order.order_id) === orderId);
      if (fromArray) return fromArray;

      const fromFirst = firstOrderFromPayload(payload);
      if (fromFirst && toTrimmed(fromFirst.order_id)) return fromFirst;
    } catch {
      // Try next shape.
    }
  }

  return null;
};

const fetchLatestOrders = async (ctx: SyncContext, maxPages: number, pageSize: number): Promise<CSOrder[]> => {
  const collected: CSOrder[] = [];
  const seen = new Set<string>();

  for (let page = 1; page <= maxPages; page += 1) {
    const payload = await fetchJson(ctx, withPageParams(ctx.ordersUrl, page, pageSize));
    const pageOrders = extractOrdersArray(payload);
    if (pageOrders.length === 0) break;

    for (const order of pageOrders) {
      const orderId = toTrimmed(order.order_id);
      if (!orderId || seen.has(orderId)) continue;
      seen.add(orderId);
      collected.push(order);
    }

    if (pageOrders.length < pageSize) break;

    const totalItems = Number((payload.params as Record<string, unknown> | undefined)?.total_items);
    if (Number.isFinite(totalItems) && collected.length >= totalItems) break;
  }

  return collected;
};

const normalizeOrder = (order: CSOrder): Record<string, unknown> | null => {
  const orderId = toTrimmed(order.order_id);
  if (!orderId) return null;

  return {
    order_id: orderId,
    issuer_id: toNullableText(order.issuer_id),
    user_id: toNullableText(order.user_id),
    is_parent_order:
      typeof order.is_parent_order === 'boolean'
        ? order.is_parent_order
        : toTrimmed(order.is_parent_order).toUpperCase() === 'Y',
    parent_order_id: toNullableText(order.parent_order_id),
    company_id: toNullableText(order.company_id),
    company: toNullableText(order.company),
    timestamp: toNullableIso(order.timestamp),
    firstname: toNullableText(order.firstname),
    lastname: toNullableText(order.lastname),
    email: toNullableText(order.email),
    phone: toNullableText(order.phone),
    status: toNullableText(order.status),
    total: toNullableNumber(order.total),
    issuer_name: toNullableText(order.issuer_name),
    issuer_email: toNullableText(order.issuer_email),
    status_name: toNullableText(order.status_name),
    cs_cart_user_id: toNullableText(order.cs_cart_user_id),
    updated_at: new Date().toISOString(),
  };
};

const chunk = <T>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
};

const getValidCompanyIds = async (ctx: SyncContext): Promise<Set<string>> => {
  if (ctx.validCompanyIds) return ctx.validCompanyIds;

  const valid = new Set<string>();
  const { data, error } = await ctx.supabase.from('cscart_vendors_full').select('company_id').limit(10000);
  if (error) {
    throw new Error(`Failed loading vendor keys: ${error.message}`);
  }

  for (const row of data || []) {
    const id = toTrimmed((row as Record<string, unknown>).company_id);
    if (id) valid.add(id);
  }

  ctx.validCompanyIds = valid;
  return valid;
};

const upsertOrders = async (ctx: SyncContext, orders: CSOrder[]): Promise<number> => {
  const dedup = new Map<string, Record<string, unknown>>();
  const validCompanyIds = await getValidCompanyIds(ctx);

  for (const order of orders) {
    const normalized = normalizeOrder(order);
    if (!normalized) continue;

    const companyId = toTrimmed(normalized.company_id);
    if (companyId && !validCompanyIds.has(companyId)) {
      normalized.company_id = null;
      if (!toTrimmed(normalized.company)) {
        normalized.company = null;
      }
    }

    dedup.set(String(normalized.order_id), normalized);
  }

  const rows = Array.from(dedup.values());
  if (rows.length === 0) return 0;

  for (const group of chunk(rows, UPSERT_CHUNK_SIZE)) {
    const { error } = await ctx.supabase.from('cscart_orders').upsert(group, { onConflict: 'order_id' });
    if (error) {
      throw new Error(`Supabase upsert failed: ${error.message}`);
    }
  }

  return rows.length;
};

export const parseSyncRequest = async (req: Request): Promise<CsCartSyncRequest> => {
  const url = new URL(req.url);
  const query = url.searchParams;
  const body = await parseMaybeJson(req);

  const queryOrderId = toTrimmed(query.get('order_id') || query.get('orderId'));
  const bodyOrderId = extractOrderId(body);
  const parsedOrder = firstOrderFromPayload(body);

  const forceFull = isTruthyFlag(query.get('full')) || isTruthyFlag(body.force) || isTruthyFlag(body.fullSync);
  const inferredOrderId = queryOrderId || bodyOrderId || toTrimmed(parsedOrder?.order_id);

  const mode: 'full' | 'single' = forceFull || (!inferredOrderId && !parsedOrder) ? 'full' : 'single';

  return {
    mode,
    orderId: inferredOrderId || null,
    order: parsedOrder,
    reason: toTrimmed(query.get('reason') || body.reason || body.event || body.type || req.method.toLowerCase()),
    pageSize: toPositiveInt(query.get('page_size') || body.pageSize, DEFAULT_PAGE_SIZE),
    maxPages: toPositiveInt(query.get('max_pages') || body.maxPages, DEFAULT_MAX_PAGES),
  };
};

export const runCsCartSync = async (request: CsCartSyncRequest = {}): Promise<Record<string, unknown>> => {
  const ctx = buildContext();
  const mode = request.mode || (request.orderId || request.order ? 'single' : 'full');
  const startedAt = Date.now();

  if (mode === 'single') {
    const orderId = toTrimmed(request.orderId || (request.order as CSOrder | undefined)?.order_id);
    let singleOrder: CSOrder | null = null;

    if (orderId) {
      singleOrder = await fetchSingleOrder(ctx, orderId);
    }

    if (!singleOrder && request.order && typeof request.order === 'object') {
      singleOrder = request.order as CSOrder;
    }

    if (!singleOrder) {
      throw new Error(orderId ? `Order ${orderId} not found in CS-Cart.` : 'Missing order payload/order_id for single sync.');
    }

    const synced = await upsertOrders(ctx, [singleOrder]);
    const durationMs = Date.now() - startedAt;

    return {
      success: true,
      mode: 'single',
      reason: request.reason || 'single-order-sync',
      order_id: toTrimmed(singleOrder.order_id || orderId),
      fetched: 1,
      synced,
      duration_ms: durationMs,
      timestamp: new Date().toISOString(),
    };
  }

  const pageSize = toPositiveInt(request.pageSize, ctx.pageSize);
  const maxPages = toPositiveInt(request.maxPages, ctx.maxPages);
  const orders = await fetchLatestOrders(ctx, maxPages, pageSize);
  const synced = await upsertOrders(ctx, orders);

  const { count: totalOrders } = await ctx.supabase.from('cscart_orders').select('*', { head: true, count: 'exact' });
  const durationMs = Date.now() - startedAt;

  return {
    success: true,
    mode: 'full',
    reason: request.reason || 'full-sync',
    fetched: orders.length,
    synced,
    total_orders: totalOrders ?? null,
    page_size: pageSize,
    max_pages: maxPages,
    duration_ms: durationMs,
    timestamp: new Date().toISOString(),
  };
};

export const corsPreflight = (req: Request): Response | null => {
  if (req.method !== 'OPTIONS') return null;
  return new Response('ok', { headers: JSON_HEADERS });
};
