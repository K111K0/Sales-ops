#!/usr/bin/env node

import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('ERROR: Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const SYNC_ENDPOINTS = [
  `${SUPABASE_URL}/functions/v1/cs-cart-sync`,
  `${SUPABASE_URL}/functions/v1/cs_cart_admin_sync_invoke`,
];

console.log('Invoking CS-Cart sync function...');

let lastError = null;

for (const endpoint of SYNC_ENDPOINTS) {
  try {
    console.log(`Trying endpoint: ${endpoint}`);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({
        force: true,
        reason: 'manual-invoke-script',
        timestamp: new Date().toISOString(),
      }),
    });

    const statusCode = response.status;
    const data = await response.json().catch(() => ({}));
    const isPlaceholder = String(data?.message || '').toLowerCase().includes('placeholder');
    const isSuccessPayload = data?.success === true && typeof data?.synced === 'number';

    console.log(`Response Status: ${statusCode}`);
    console.log(`Response Body:\n${JSON.stringify(data, null, 2)}\n`);

    if ((statusCode === 200 || statusCode === 201) && isSuccessPayload && !isPlaceholder) {
      console.log('Sync completed successfully.');
      console.log(`Orders synced: ${data.synced}`);
      process.exit(0);
    }

    lastError = new Error(
      `Endpoint responded without a valid sync payload (status=${statusCode}, success=${data?.success ?? 'n/a'})`
    );
  } catch (error) {
    lastError = error;
    console.error(`Failed on endpoint: ${endpoint}`);
    console.error(error?.message || String(error));
  }
}

console.error('ERROR: No endpoint produced a valid sync result.');
console.error(lastError?.message || 'Unknown sync error.');
process.exit(1);
