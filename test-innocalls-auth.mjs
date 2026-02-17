#!/usr/bin/env node

import dotenv from 'dotenv';

dotenv.config();

const API_ID = process.env.INNOCALLS_API_ID;
const API_SECRET = process.env.INNOCALLS_API_SECRET;
const BASE_URL = 'https://platform.innocalls.com/api/v1/api-gateway';

// Test credentials from k.said@dhyafatech.com (CORRECTED SECRET)
const EXTENSION_TO_TEST = '107';
const WEBRTC_SECRET_TO_TEST = 'U2FsdGVkX1/j2V271OPzZsBZJhuKqosF4j4o86/UVrg=';

async function testExtensionAuth() {
  console.log(`\n🔍 Testing InnoCalls Authentication\n`);
  console.log(`Extension: ${EXTENSION_TO_TEST}`);
  console.log(`Secret (preview): ${WEBRTC_SECRET_TO_TEST.substring(0, 20)}...`);
  console.log(`\n📡 Sending request to: ${BASE_URL}/web-rtc/login\n`);

  try {
    console.log(`🔐 Test 1: Without Basic Auth`);
    let response = await fetch(`${BASE_URL}/web-rtc/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        extension: EXTENSION_TO_TEST,
        webrtcSecret: WEBRTC_SECRET_TO_TEST,
      }),
    });

    let data = await response.json().catch(() => ({ error: 'Invalid JSON response' }));

    if (response.ok) {
      console.log(`✅ Authentication SUCCESSFUL!`);
      console.log(`Response:`, JSON.stringify(data, null, 2));
      return;
    } else {
      console.log(`❌ Failed (${response.status} ${response.statusText})`);
      console.log(`Response:`, JSON.stringify(data, null, 2));
    }

    console.log(`\n🔐 Test 2: With Basic Auth (API ID:Secret)`);
    response = await fetch(`${BASE_URL}/web-rtc/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${Buffer.from(`${API_ID}:${API_SECRET}`).toString('base64')}`,
      },
      body: JSON.stringify({
        extension: EXTENSION_TO_TEST,
        webrtcSecret: WEBRTC_SECRET_TO_TEST,
      }),
    });

    data = await response.json().catch(() => ({ error: 'Invalid JSON response' }));

    if (response.ok) {
      console.log(`✅ Authentication SUCCESSFUL with Basic Auth!`);
      console.log(`Response:`, JSON.stringify(data, null, 2));
      return;
    } else {
      console.log(`❌ Failed (${response.status} ${response.statusText})`);
      console.log(`Response:`, JSON.stringify(data, null, 2));
    }

    if (response.status === 403) {
      console.log(`\n💡 The 403 Forbidden error usually means:`);
      console.log(`   1. The WebRTC secret is incorrect or invalid`);
      console.log(`   2. The extension doesn't exist or isn't enabled`);
      console.log(`   3. The secret/extension pairing is invalid`);
      console.log(`   4. The extension has been revoked or suspended`);
    }
  } catch (error) {
    console.error(`❌ Network error:`, error.message);
  }
}

testExtensionAuth();
