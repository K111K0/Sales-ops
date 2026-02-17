-- Bulk update InnoCalls credentials for all users
-- This migration maps users by email and populates their extension and WebRTC secret

-- Get user IDs by email and update in a single statement
UPDATE public.profiles
SET 
  innocalls_extension = CASE 
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'ahhshshud@gmail.com' THEN '123'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'Kalld180@outlook.sa' THEN '122'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'aljarallahturki@gmail.com' THEN '121'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'A.almania@outlook.com' THEN '120'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'nouraqahtani.04@gmail.com' THEN '119'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'shdhyff1@gmail.com' THEN '118'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'fawd825@gmail.com' THEN '117'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'md4412n@gmail.com' THEN '116'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 's.mursi@dhyafatech.com' THEN '108'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'k.said@dhyafatech.com' THEN '107'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'm.abdullah@dhyafatech.com' THEN '106'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'm.shaaban@dhyafatech.com' THEN '105'
  END,
  innocalls_webrtc_secret = CASE 
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'ahhshshud@gmail.com' THEN 'U2FsdGVkX19vkJq2n7CNzVEnHHCFPWH6vzpZl1'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'Kalld180@outlook.sa' THEN 'U2FsdGVkX1+DWZwpe2Fizr9ad1BirB0csm101A'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'aljarallahturki@gmail.com' THEN 'U2FsdGVkX1+cOyM9GNgco6xf8NyIDnTGlt/NEj'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'A.almania@outlook.com' THEN 'U2FsdGVkX185SnsF/atpFp/2sLsA0AkHQyVynR'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'nouraqahtani.04@gmail.com' THEN 'U2FsdGVkX192j6ag5B1F7ASdIkK80F2d4HfpRs'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'shdhyff1@gmail.com' THEN 'U2FsdGVkX1/uayUJeYlOcqNTAbzBAwt2LpuFDA'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'fawd825@gmail.com' THEN 'U2FsdGVkX19g5MMdaWg0OmfRkO+ByVIqi67+X+'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'md4412n@gmail.com' THEN 'U2FsdGVkX1+DcFpBBD1zgMs7P507bFPiAblt9A'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 's.mursi@dhyafatech.com' THEN 'U2FsdGVkX18cNIcIf0LODYOolZRVbCPA5prchi'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'k.said@dhyafatech.com' THEN 'U2FsdGVkX1/UZ6nSbVy+ry/oiDyY6ImtuKHFF3'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'm.abdullah@dhyafatech.com' THEN 'U2FsdGVkX1/xVGzfMljLT4HDVxPC+iajg91qq6'
    WHEN (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) = 'm.shaaban@dhyafatech.com' THEN 'U2FsdGVkX18F4ha4rW3mi8C65xy5UF2qcHjmO3'
  END
WHERE 
  (SELECT email FROM auth.users WHERE auth.users.id = public.profiles.id) IN (
    'ahhshshud@gmail.com', 'Kalld180@outlook.sa', 'aljarallahturki@gmail.com', 'A.almania@outlook.com',
    'nouraqahtani.04@gmail.com', 'shdhyff1@gmail.com', 'fawd825@gmail.com', 'md4412n@gmail.com',
    's.mursi@dhyafatech.com', 'k.said@dhyafatech.com', 'm.abdullah@dhyafatech.com', 'm.shaaban@dhyafatech.com'
  );
