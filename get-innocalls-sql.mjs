#!/usr/bin/env node

/**
 * Generate SQL to update Supabase with correct InnoCalls credentials
 * Run: node get-innocalls-sql.mjs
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
  process.exit(1);
}

const basicAuth = Buffer.from(`${API_ID}:${API_SECRET}`).toString('base64');

console.log('📞 Generating SQL to update Supabase...\n');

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
    console.error('❌ No extensions found.');
    process.exit(1);
  }

  console.log('✅ Copy and paste this SQL into your Supabase SQL Editor:\n');
  console.log('─'.repeat(80));
  console.log('');

  extensions.forEach((ext) => {
    const extNum = ext.extensionNumber;
    const secret = ext.webRTCSecret;
    const status = ext.status;
    
    console.log(`-- Extension ${extNum} (${status})`);
    console.log(`UPDATE public.profiles`);
    console.log(`SET innocalls_extension = '${extNum}',`);
    console.log(`    innocalls_webrtc_secret = '${secret}'`);
    console.log(`WHERE id = '614e7388-eb68-4c97-a7f6-3606fed7570e';`);
    console.log('');
  });

  console.log('─'.repeat(80));
  console.log(`\n💡 Choose ONE of the above SQL statements based on the extension you want to use.`);
  console.log(`\n🎯 Recommended: Use extension 107 (the one already in your profile):`);
  
  const ext107 = extensions.find(e => e.extensionNumber === '107');
  if (ext107) {
    console.log(`\n   UPDATE public.profiles`);
    console.log(`   SET innocalls_extension = '107',`);
    console.log(`       innocalls_webrtc_secret = '${ext107.webRTCSecret}'`);
    console.log(`   WHERE id = '614e7388-eb68-4c97-a7f6-3606fed7570e';\n`);
  }

} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}
