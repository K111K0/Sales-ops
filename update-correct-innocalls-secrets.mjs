#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing env vars');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Correct credentials from InnoCalls admin panel
const credentialsData = [
  { email: 'ahhshshud@gmail.com', extension: '123', secret: 'U2FsdGVkX18XMI/en+2a51QfVM8JZPEO9BlnFN9vWAU=' },
  { email: 'Kalld180@outlook.sa', extension: '122', secret: 'U2FsdGVkX19mXBgNKtVDNa2r9L6IAgWDPAJEW/yYOWE=' },
  { email: 'aljarallahturki@gmail.com', extension: '121', secret: 'U2FsdGVkX19P5POct6zSoCEm2RHIMKluMPSgvmOsCk4=' },
  { email: 'A.almania@outlook.com', extension: '120', secret: 'U2FsdGVkX1/3TmoHMvEsuQiOjs6x9v9vz1lUsc4t318=' },
  { email: 'nouraqahtani.04@gmail.com', extension: '119', secret: 'U2FsdGVkX18ddLYhPC8b7UzYyco3KfObYBj+6gBKulQ=' },
  { email: 'shdhyff1@gmail.com', extension: '118', secret: 'U2FsdGVkX1+esrvsS9raZh7S0GXIJLKiHztCrSv4EqE=' },
  { email: 'fawd825@gmail.com', extension: '117', secret: 'U2FsdGVkX18Ttmq5Apw2qGCOTbKE1ljn3f0gS/Z0ssc=' },
  { email: 'md4412n@gmail.com', extension: '116', secret: 'U2FsdGVkX19gk4ruePvUwMxKUDdTckw+iN7mlw4SJmQ=' },
  { email: 's.mursi@dhyafatech.com', extension: '108', secret: 'U2FsdGVkX1/5EyybE1eIw/jcYzkeR7KWJroOMkEd6E4=' },
  { email: 'k.said@dhyafatech.com', extension: '107', secret: 'U2FsdGVkX1/j2V271OPzZsBZJhuKqosF4j4o86/UVrg=' },
  { email: 'm.abdullah@dhyafatech.com', extension: '106', secret: 'U2FsdGVkX1/f/NtUsdj9Yg/YqsKmQV4yurMjVLRMlws=' },
  { email: 'm.shaaban@dhyafatech.com', extension: '105', secret: 'U2FsdGVkX1/HfHFUP1smgQ6b0cEUkRhQMti940kSeBE=' },
];

async function updateCredentials() {
  console.log(`\n📱 Updating ${credentialsData.length} users with correct InnoCalls secrets...\n`);

  let successCount = 0;
  let failureCount = 0;

  for (const cred of credentialsData) {
    try {
      // Get user ID by email
      const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
      
      if (authError) {
        console.error(`❌ Failed to fetch auth users:`, authError.message);
        failureCount++;
        continue;
      }

      const authUser = authUsers.users.find(u => u.email === cred.email);
      
      if (!authUser) {
        console.warn(`⚠️  ${cred.email} (ext ${cred.extension}) - not found in auth`);
        failureCount++;
        continue;
      }

      // Update profile
      const { error } = await supabase
        .from('profiles')
        .update({
          innocalls_extension: cred.extension,
          innocalls_webrtc_secret: cred.secret,
        })
        .eq('id', authUser.id);

      if (error) {
        console.error(`❌ ${cred.email}:`, error.message);
        failureCount++;
      } else {
        console.log(`✅ ${cred.email} (ext ${cred.extension})`);
        successCount++;
      }
    } catch (error) {
      console.error(`❌ ${cred.email}:`, error.message);
      failureCount++;
    }
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log(`✅ Updated: ${successCount}`);
  console.log(`⚠️  Not in auth: ${failureCount}`);
  console.log(`${'='.repeat(60)}\n`);
}

updateCredentials().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
