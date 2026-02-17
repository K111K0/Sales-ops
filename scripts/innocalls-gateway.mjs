#!/usr/bin/env node

const command = String(process.argv[2] || '').trim().toLowerCase();
const callId = String(process.argv[3] || '').trim();

const API_ID = String(process.env.INNOCALLS_API_ID || '').trim();
const API_SECRET = String(process.env.INNOCALLS_API_SECRET || '').trim();
const BASE_URL = String(
  process.env.INNOCALLS_API_GATEWAY_BASE_URL || 'https://platform.innocalls.com/api/v1/api-gateway'
).trim();

const usage = `Usage:
  node scripts/innocalls-gateway.mjs extensions
  node scripts/innocalls-gateway.mjs record <callId>

Environment variables:
  INNOCALLS_API_ID
  INNOCALLS_API_SECRET
  INNOCALLS_API_GATEWAY_BASE_URL (optional)`;

if (!command || (command !== 'extensions' && command !== 'record')) {
  console.error(usage);
  process.exit(1);
}

if (!API_ID || !API_SECRET) {
  console.error('Missing INNOCALLS_API_ID or INNOCALLS_API_SECRET.');
  process.exit(1);
}

if (command === 'record' && !callId) {
  console.error('Missing callId. Example: node scripts/innocalls-gateway.mjs record <callId>');
  process.exit(1);
}

const endpointPath =
  command === 'extensions'
    ? '/web-rtc/extensions'
    : `/cdr/download-record/${encodeURIComponent(callId)}`;

const endpointUrl = `${BASE_URL.replace(/\/+$/, '')}${endpointPath}`;
const basicAuth = Buffer.from(`${API_ID}:${API_SECRET}`).toString('base64');

try {
  const response = await fetch(endpointUrl, {
    method: 'GET',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      Accept: 'application/json',
    },
  });

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.toLowerCase().includes('application/json');
  const body = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          status: response.status,
          statusText: response.statusText,
          endpoint: endpointUrl,
          body,
        },
        null,
        2
      )
    );
    process.exit(1);
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        status: response.status,
        endpoint: endpointUrl,
        data: body,
      },
      null,
      2
    )
  );
} catch (error) {
  console.error(
    JSON.stringify(
      {
        ok: false,
        endpoint: endpointUrl,
        error: error instanceof Error ? error.message : String(error),
      },
      null,
      2
    )
  );
  process.exit(1);
}
