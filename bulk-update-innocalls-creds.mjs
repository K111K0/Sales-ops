#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Bulk credentials data
const credentialsData = [
  { email: 'ahhshshud@gmail.com', extension: '123', secret: 'U2FsdGVkX19vkJq2n7CNzVEnHHCFPWH6vzpZl1' },
  { email: 'Kalld180@outlook.sa', extension: '122', secret: 'U2FsdGVkX1+DWZwpe2Fizr9ad1BirB0csm101A' },
  { email: 'aljarallahturki@gmail.com', extension: '121', secret: 'U2FsdGVkX1+cOyM9GNgco6xf8NyIDnTGlt/NEj' },
  { email: 'A.almania@outlook.com', extension: '120', secret: 'U2FsdGVkX185SnsF/atpFp/2sLsA0AkHQyVynR' },
  { email: 'nouraqahtani.04@gmail.com', extension: '119', secret: 'U2FsdGVkX192j6ag5B1F7ASdIkK80F2d4HfpRs' },
  { email: 'shdhyff1@gmail.com', extension: '118', secret: 'U2FsdGVkX1/uayUJeYlOcqNTAbzBAwt2LpuFDA' },
  { email: 'fawd825@gmail.com', extension: '117', secret: 'U2FsdGVkX19g5MMdaWg0OmfRkO+ByVIqi67+X+' },
  { email: 'md4412n@gmail.com', extension: '116', secret: 'U2FsdGVkX1+DcFpBBD1zgMs7P507bFPiAblt9A' },
  { email: 's.mursi@dhyafatech.com', extension: '108', secret: 'U2FsdGVkX18cNIcIf0LODYOolZRVbCPA5prchi' },
  { email: 'k.said@dhyafatech.com', extension: '107', secret: 'U2FsdGVkX1/UZ6nSbVy+ry/oiDyY6ImtuKHFF3' },
  { email: 'm.abdullah@dhyafatech.com', extension: '106', secret: 'U2FsdGVkX1/xVGzfMljLT4HDVxPC+iajg91qq6' },
  { email: 'm.shaaban@dhyafatech.com', extension: '105', secret: 'U2FsdGVkX18F4ha4rW3mi8C65xy5UF2qcHjmO3' },
];

async function bulkUpdateCredentials() {
  console.log(`\n📱 Starting bulk update of ${credentialsData.length} InnoCalls credentials...\n`);

  let successCount = 0;
  let failureCount = 0;
  const results = [];

  for (const cred of credentialsData) {
    try {
      // First, get the user ID from auth.users by email
      const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
      
      if (authError) {
        console.error(`❌ Failed to fetch auth users:`, authError.message);
        failureCount++;
        results.push({ email: cred.email, status: 'FAILED', reason: 'Auth fetch error' });
        continue;
      }

      const authUser = authUsers.users.find(u => u.email === cred.email);
      
      if (!authUser) {
        console.warn(`⚠️  No auth user found for: ${cred.email}`);
        failureCount++;
        results.push({ email: cred.email, status: 'NOT_FOUND', reason: 'User not in auth' });
        continue;
      }

      // Update the profile with InnoCalls credentials
      const { data, error } = await supabase
        .from('profiles')
        .update({
          innocalls_extension: cred.extension,
          innocalls_webrtc_secret: cred.secret,
        })
        .eq('id', authUser.id)
        .select();

      if (error) {
        console.error(`❌ Failed to update ${cred.email}:`, error.message);
        failureCount++;
        results.push({ email: cred.email, status: 'FAILED', reason: error.message });
      } else {
        console.log(`✅ Updated: ${cred.email} → ext ${cred.extension}`);
        successCount++;
        results.push({ email: cred.email, status: 'SUCCESS', extension: cred.extension });
      }
    } catch (error) {
      console.error(`❌ Unexpected error for ${cred.email}:`, error.message);
      failureCount++;
      results.push({ email: cred.email, status: 'ERROR', reason: error.message });
    }
  }

  // Summary
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📊 SUMMARY:`);
  console.log(`✅ Successful: ${successCount}`);
  console.log(`❌ Failed: ${failureCount}`);
  console.log(`📈 Total: ${successCount + failureCount}`);
  console.log(`${'='.repeat(60)}\n`);

  // Detailed results
  console.log('📋 DETAILED RESULTS:');
  console.table(results);

  if (failureCount === 0) {
    console.log('\n🎉 All credentials updated successfully!');
  } else {
    console.log(`\n⚠️  ${failureCount} update(s) failed. Check above for details.`);
  }
}

bulkUpdateCredentials().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
