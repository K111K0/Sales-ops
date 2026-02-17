#!/usr/bin/env node

/**
 * Fetch available extensions from InnoCalls API Gateway
 * Run: node get-innocalls-extensions.mjs
 */

import fs from 'fs';
import path from 'path';

// Load .env file
const envPath = path.resolve('.env');
const envContent = fs.readFileSync(envPath, 'utf-8');
const envVars = {};

envContent.split('\n').forEach((line) => {
  const [key, ...valueParts] = line.split('=');
  if (key && !key.startsWith('#')) {
    envVars[key.trim()] = valueParts.join('=').trim();
  }
});

const API_ID = envVars.INNOCALLS_API_ID || '';
const API_SECRET = envVars.INNOCALLS_API_SECRET || '';
const BASE_URL = envVars.INNOCALLS_API_GATEWAY_BASE_URL || 'https://platform.innocalls.com/api/v1/api-gateway';

if (!API_ID || !API_SECRET) {
  console.error('❌ Missing INNOCALLS_API_ID or INNOCALLS_API_SECRET in .env');
  console.error('\nSet these first:');
  console.error('  INNOCALLS_API_ID=...');
  console.error('  INNOCALLS_API_SECRET=...');
  process.exit(1);
}

const basicAuth = Buffer.from(`${API_ID}:${API_SECRET}`).toString('base64');

console.log('📞 Fetching extensions from InnoCalls API...\n');

try {
  const response = await fetch(`${BASE_URL}/web-rtc/extensions`, {
    method: 'GET',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`❌ API Error: ${response.status} ${response.statusText}`);
    console.error(body);
    process.exit(1);
  }

  const data = await response.json();
  const extensions = data.data?.extensions || [];

  if (extensions.length === 0) {
    console.error('❌ No extensions found. Check your API credentials.');
    process.exit(1);
  }

  console.log('✅ Available Extensions:\n');
  console.log('┌─────────────────┬────────────────────────────────────────┬──────────┐');
  console.log('│ Extension       │ WebRTC Secret                          │ Status   │');
  console.log('├─────────────────┼────────────────────────────────────────┼──────────┤');

  extensions.forEach((ext) => {
    const extNum = String(ext.extensionNumber || '').padEnd(15);
    const secret = String(ext.webRTCSecret || 'N/A').substring(0, 38).padEnd(38);
    const status = String(ext.status || 'unknown').padEnd(8);
    console.log(`│ ${extNum} │ ${secret} │ ${status} │`);
  });

  console.log('└─────────────────┴────────────────────────────────────────┴──────────┘');
  
  console.log('\n📋 To use an extension, update your Supabase profile:\n');
  console.log('UPDATE public.profiles');
  console.log("SET innocalls_extension = 'EXTENSION_NUMBER',");
  console.log("    innocalls_webrtc_secret = 'WEBRTC_SECRET'");
  console.log("WHERE id = 'YOUR_USER_ID';\n");
  
  console.log('Example with first extension:');
  if (extensions[0]) {
    console.log(`UPDATE public.profiles`);
    console.log(`SET innocalls_extension = '${extensions[0].extensionNumber}',`);
    console.log(`    innocalls_webrtc_secret = '${extensions[0].webRTCSecret}'`);
    console.log(`WHERE id = '614e7388-eb68-4c97-a7f6-3606fed7570e';\n`);
  }

} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}
