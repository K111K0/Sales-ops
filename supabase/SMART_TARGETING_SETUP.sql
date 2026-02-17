-- Strategic Targeting setup (derived from references/customerBundleRecommendation.js
-- and references/dailyAssignmentRecommendation.js)
-- Run this script in Supabase SQL Editor.

-- 1) Ensure analytics and coordinate columns exist
ALTER TABLE public.customers_import
ADD COLUMN IF NOT EXISTS apart_count numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS occupancy_rate numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS avg_daily_rate numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS lat double precision,
ADD COLUMN IF NOT EXISTS lng double precision;

-- 2) Try to backfill coordinates from customer_location text: "lat,lng"
UPDATE public.customers_import
SET
  lat = COALESCE(lat, NULLIF(SPLIT_PART(customer_location, ',', 1), '')::double precision),
  lng = COALESCE(lng, NULLIF(SPLIT_PART(customer_location, ',', 2), '')::double precision)
WHERE customer_location LIKE '%,%';

-- 3) Strategic targeting engine
-- Defaults from references/customerBundleRecommendation.js:
--   Class A: occupancy 82.7, apartments 103, avgRate 248.69
--   Class B: occupancy 65.8, apartments 70,  avgRate 196.40
-- Potential logic from references/dailyAssignmentRecommendation.js:
--   Class A/B + has past interactions + no recent activity (last 30 days)
--
-- IMPORTANT: remove legacy overloaded signatures first to avoid PostgREST ambiguity (PGRST203)
DROP FUNCTION IF EXISTS public.get_smart_targets(double precision, double precision, integer);
DROP FUNCTION IF EXISTS public.get_smart_targets(integer);
DROP FUNCTION IF EXISTS public.get_smart_targets();

CREATE OR REPLACE FUNCTION public.get_smart_targets(
  limit_count integer DEFAULT 50
)
RETURNS TABLE (
  customerid text,
  customer_name text,
  district text,
  phone_number text,
  class_type text,
  location text,
  lat double precision,
  lng double precision,
  apart_count numeric,
  occupancy_rate numeric,
  avg_daily_rate numeric,
  priority_score numeric,
  suggested_segment text
)
LANGUAGE sql
STABLE
AS $$
  WITH interactions AS (
    SELECT customer_id::text AS customerid, timestamp::timestamptz AS interaction_at
    FROM public.visits
    WHERE customer_id IS NOT NULL
    UNION ALL
    SELECT customer_id::text AS customerid, timestamp::timestamptz AS interaction_at
    FROM public.calls_submit
    WHERE customer_id IS NOT NULL
  ),
  interaction_stats AS (
    SELECT
      i.customerid,
      COUNT(*)::int AS interaction_count,
      MAX(i.interaction_at) AS last_interaction_at
    FROM interactions i
    GROUP BY i.customerid
  ),
  base AS (
    SELECT
      c.customerid,
      c.customer_name,
      c.district,
      c.phone_number,
      UPPER(TRIM(COALESCE(NULLIF(c.class_type, ''), NULLIF(c.class, ''), 'NA'))) AS class_type,
      c.customer_location AS location,
      COALESCE(c.lat, NULLIF(SPLIT_PART(c.customer_location, ',', 1), '')::double precision) AS lat,
      COALESCE(c.lng, NULLIF(SPLIT_PART(c.customer_location, ',', 2), '')::double precision) AS lng,
      COALESCE(
        c.apart_count,
        CASE
          WHEN UPPER(TRIM(COALESCE(NULLIF(c.class_type, ''), NULLIF(c.class, ''), 'NA'))) IN ('A', 'A+') THEN 103
          WHEN UPPER(TRIM(COALESCE(NULLIF(c.class_type, ''), NULLIF(c.class, ''), 'NA'))) IN ('B', 'B+') THEN 70
          ELSE 0
        END
      )::numeric AS apart_count,
      COALESCE(
        c.occupancy_rate,
        CASE
          WHEN UPPER(TRIM(COALESCE(NULLIF(c.class_type, ''), NULLIF(c.class, ''), 'NA'))) IN ('A', 'A+') THEN 82.7
          WHEN UPPER(TRIM(COALESCE(NULLIF(c.class_type, ''), NULLIF(c.class, ''), 'NA'))) IN ('B', 'B+') THEN 65.8
          ELSE 0
        END
      )::numeric AS occupancy_rate,
      COALESCE(
        c.avg_daily_rate,
        CASE
          WHEN UPPER(TRIM(COALESCE(NULLIF(c.class_type, ''), NULLIF(c.class, ''), 'NA'))) IN ('A', 'A+') THEN 248.69
          WHEN UPPER(TRIM(COALESCE(NULLIF(c.class_type, ''), NULLIF(c.class, ''), 'NA'))) IN ('B', 'B+') THEN 196.40
          ELSE 0
        END
      )::numeric AS avg_daily_rate,
      COALESCE(s.interaction_count, 0) AS interaction_count,
      s.last_interaction_at
    FROM public.customers_import c
    LEFT JOIN interaction_stats s ON s.customerid = c.customerid
    WHERE UPPER(TRIM(COALESCE(NULLIF(c.class_type, ''), NULLIF(c.class, ''), 'NA'))) IN ('A', 'B', 'A+', 'B+')
  ),
  scored AS (
    SELECT
      b.customerid,
      b.customer_name,
      b.district,
      b.phone_number,
      b.class_type,
      b.location,
      b.lat,
      b.lng,
      b.apart_count,
      b.occupancy_rate,
      b.avg_daily_rate,
      (
        (b.apart_count * 10) +
        (b.occupancy_rate * 5)
      )::numeric AS priority_score,
      (
        b.class_type IN ('A', 'B', 'A+', 'B+')
        AND b.interaction_count > 0
        AND b.last_interaction_at < (NOW() - INTERVAL '30 days')
      ) AS is_potential
    FROM base b
  )
  SELECT
    s.customerid,
    s.customer_name,
    s.district,
    s.phone_number,
    s.class_type,
    s.location,
    s.lat,
    s.lng,
    s.apart_count,
    s.occupancy_rate,
    s.avg_daily_rate,
    s.priority_score,
    CASE
      WHEN s.is_potential THEN 'High-Value Potential'
      WHEN s.class_type IN ('A', 'A+') THEN 'Premium Opportunity'
      WHEN s.class_type IN ('B', 'B+') THEN 'Upper-mid Opportunity'
      ELSE 'Standard'
    END AS suggested_segment
  FROM scored s
  ORDER BY
    s.is_potential DESC,
    s.priority_score DESC
  LIMIT limit_count;
$$;
