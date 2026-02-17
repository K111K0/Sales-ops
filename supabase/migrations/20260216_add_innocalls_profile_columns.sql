-- Store per-user InnoCalls dialer credentials in profile records.
alter table public.profiles
add column if not exists innocalls_extension text,
add column if not exists innocalls_webrtc_secret text;
