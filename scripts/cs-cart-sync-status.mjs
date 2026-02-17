#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('ERROR: Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, { db: { schema: 'public' } });

console.log('CS-Cart Sync Status Report');
console.log('='.repeat(60));

const { count: totalOrders, error: totalOrdersError } = await supabase
  .from('cscart_orders')
  .select('*', { head: true, count: 'exact' });

if (totalOrdersError) {
  console.error(`ERROR: Failed to count cscart_orders: ${totalOrdersError.message}`);
  process.exit(1);
}

const { data: latestOrders, error: latestOrdersError } = await supabase
  .from('cscart_orders')
  .select('order_id, status, timestamp, updated_at')
  .order('timestamp', { ascending: false })
  .limit(10);

if (latestOrdersError) {
  console.error(`ERROR: Failed to fetch latest orders: ${latestOrdersError.message}`);
  process.exit(1);
}

const { count: totalAudit, error: totalAuditError } = await supabase
  .from('cscart_orders_audit')
  .select('*', { head: true, count: 'exact' });

if (totalAuditError) {
  console.error(`ERROR: Failed to count cscart_orders_audit: ${totalAuditError.message}`);
  process.exit(1);
}

const { data: latestAudit, error: latestAuditError } = await supabase
  .from('cscart_orders_audit')
  .select('op, order_id, changed_at')
  .order('changed_at', { ascending: false })
  .limit(10);

if (latestAuditError) {
  console.error(`ERROR: Failed to fetch audit records: ${latestAuditError.message}`);
  process.exit(1);
}

console.log('\nMain Table: public.cscart_orders');
console.log(`  Total Orders: ${totalOrders ?? 0}`);
if (latestOrders && latestOrders.length > 0) {
  const latest = latestOrders[0];
  console.log(`  Latest by timestamp: #${latest.order_id} (${latest.status || 'n/a'}) @ ${latest.timestamp}`);
}

console.log('\nAudit Table: public.cscart_orders_audit');
console.log(`  Total Audit Records: ${totalAudit ?? 0}`);
if (latestAudit && latestAudit.length > 0) {
  latestAudit.forEach((record, idx) => {
    console.log(`  ${idx + 1}. [${record.op}] order ${record.order_id} @ ${record.changed_at}`);
  });
}

console.log('\n' + '='.repeat(60));
console.log('Summary');
console.log(`  Orders present: ${totalOrders ?? 0}`);
console.log(`  Audit rows present: ${totalAudit ?? 0}`);
console.log(`  Trigger health: ${(totalAudit ?? 0) > 0 ? 'OK' : 'NO_AUDIT_ACTIVITY'}`);
console.log('\nTo invoke a sync now:');
console.log('  node scripts/invoke-cs-cart-sync.mjs');

