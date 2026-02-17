-- Individual UPDATE statements with corrected InnoCalls WebRTC secrets
-- Updated: [timestamp]

-- User: ahhshshud@gmail.com → Extension 123
UPDATE public.profiles
SET innocalls_extension = '123', innocalls_webrtc_secret = 'U2FsdGVkX18XMI/en+2a51QfVM8JZPEO9BlnFN9vWAU='
WHERE id = (SELECT id FROM auth.users WHERE email = 'ahhshshud@gmail.com' LIMIT 1);

-- User: Kalld180@outlook.sa → Extension 122
UPDATE public.profiles
SET innocalls_extension = '122', innocalls_webrtc_secret = 'U2FsdGVkX19mXBgNKtVDNa2r9L6IAgWDPAJEW/yYOWE='
WHERE id = (SELECT id FROM auth.users WHERE email = 'Kalld180@outlook.sa' LIMIT 1);

-- User: aljarallahturki@gmail.com → Extension 121
UPDATE public.profiles
SET innocalls_extension = '121', innocalls_webrtc_secret = 'U2FsdGVkX19P5POct6zSoCEm2RHIMKluMPSgvmOsCk4='
WHERE id = (SELECT id FROM auth.users WHERE email = 'aljarallahturki@gmail.com' LIMIT 1);

-- User: A.almania@outlook.com → Extension 120
UPDATE public.profiles
SET innocalls_extension = '120', innocalls_webrtc_secret = 'U2FsdGVkX1/3TmoHMvEsuQiOjs6x9v9vz1lUsc4t318='
WHERE id = (SELECT id FROM auth.users WHERE email = 'A.almania@outlook.com' LIMIT 1);

-- User: nouraqahtani.04@gmail.com → Extension 119
UPDATE public.profiles
SET innocalls_extension = '119', innocalls_webrtc_secret = 'U2FsdGVkX18ddLYhPC8b7UzYyco3KfObYBj+6gBKulQ='
WHERE id = (SELECT id FROM auth.users WHERE email = 'nouraqahtani.04@gmail.com' LIMIT 1);

-- User: shdhyff1@gmail.com → Extension 118
UPDATE public.profiles
SET innocalls_extension = '118', innocalls_webrtc_secret = 'U2FsdGVkX1+esrvsS9raZh7S0GXIJLKiHztCrSv4EqE='
WHERE id = (SELECT id FROM auth.users WHERE email = 'shdhyff1@gmail.com' LIMIT 1);

-- User: fawd825@gmail.com → Extension 117
UPDATE public.profiles
SET innocalls_extension = '117', innocalls_webrtc_secret = 'U2FsdGVkX18Ttmq5Apw2qGCOTbKE1ljn3f0gS/Z0ssc='
WHERE id = (SELECT id FROM auth.users WHERE email = 'fawd825@gmail.com' LIMIT 1);

-- User: md4412n@gmail.com → Extension 116
UPDATE public.profiles
SET innocalls_extension = '116', innocalls_webrtc_secret = 'U2FsdGVkX19gk4ruePvUwMxKUDdTckw+iN7mlw4SJmQ='
WHERE id = (SELECT id FROM auth.users WHERE email = 'md4412n@gmail.com' LIMIT 1);

-- User: s.mursi@dhyafatech.com → Extension 108
UPDATE public.profiles
SET innocalls_extension = '108', innocalls_webrtc_secret = 'U2FsdGVkX1/5EyybE1eIw/jcYzkeR7KWJroOMkEd6E4='
WHERE id = (SELECT id FROM auth.users WHERE email = 's.mursi@dhyafatech.com' LIMIT 1);

-- User: k.said@dhyafatech.com → Extension 107
UPDATE public.profiles
SET innocalls_extension = '107', innocalls_webrtc_secret = 'U2FsdGVkX1/j2V271OPzZsBZJhuKqosF4j4o86/UVrg='
WHERE id = (SELECT id FROM auth.users WHERE email = 'k.said@dhyafatech.com' LIMIT 1);

-- User: m.abdullah@dhyafatech.com → Extension 106
UPDATE public.profiles
SET innocalls_extension = '106', innocalls_webrtc_secret = 'U2FsdGVkX1/f/NtUsdj9Yg/YqsKmQV4yurMjVLRMlws='
WHERE id = (SELECT id FROM auth.users WHERE email = 'm.abdullah@dhyafatech.com' LIMIT 1);

-- User: m.shaaban@dhyafatech.com → Extension 105
UPDATE public.profiles
SET innocalls_extension = '105', innocalls_webrtc_secret = 'U2FsdGVkX1/HfHFUP1smgQ6b0cEUkRhQMti940kSeBE='
WHERE id = (SELECT id FROM auth.users WHERE email = 'm.shaaban@dhyafatech.com' LIMIT 1);
