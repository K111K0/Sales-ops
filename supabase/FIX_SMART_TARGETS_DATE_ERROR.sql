-- FIX: Smart Targets RPC - Date Format Error + User Assignment Filtering
-- Issue: calls_submit.created_at is TEXT and contains DD/MM/YYYY format dates
-- Solution: Use the properly typed 'timestamp' field instead
-- Also: Filter by assignee/call_assignee to show only user's assigned customers
-- Run this in Supabase SQL Editor to fix the error:
-- "date/time field value out of range: "17/12/2025 13:25:49""

DROP FUNCTION IF EXISTS public.get_smart_targets(uuid, integer);
DROP FUNCTION IF EXISTS public.get_smart_targets(integer);

CREATE OR REPLACE FUNCTION public.get_smart_targets(
  user_id uuid DEFAULT NULL,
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
  suggested_segment text,
  assignee text,
  call_assignee text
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
      s.last_interaction_at,
      c.assignee,
      c.call_assignee
    FROM public.customers_import c
    LEFT JOIN interaction_stats s ON s.customerid = c.customerid
    WHERE UPPER(TRIM(COALESCE(NULLIF(c.class_type, ''), NULLIF(c.class, ''), 'NA'))) IN ('A', 'B', 'A+', 'B+')
  ),
  user_assigned AS (
    -- Filter: Show only customers assigned to current user
    SELECT b.*
    FROM base b
    WHERE (user_id IS NULL) OR (b.assignee::text = user_id::text OR b.call_assignee::text = user_id::text)
  ),
  scored AS (
    SELECT
      ua.customerid,
      ua.customer_name,
      ua.district,
      ua.phone_number,
      ua.class_type,
      ua.location,
      ua.lat,
      ua.lng,
      ua.apart_count,
      ua.occupancy_rate,
      ua.avg_daily_rate,
      (
        (ua.apart_count * 10) +
        (ua.occupancy_rate * 5)
      )::numeric AS priority_score,
      (
        ua.class_type IN ('A', 'B', 'A+', 'B+')
        AND ua.interaction_count > 0
        AND ua.last_interaction_at < (NOW() - INTERVAL '30 days')
      ) AS is_potential,
      ua.assignee,
      ua.call_assignee
    FROM user_assigned ua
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
    END AS suggested_segment,
    s.assignee,
    s.call_assignee
  FROM scored s
  ORDER BY
    s.is_potential DESC,
    s.priority_score DESC
  LIMIT limit_count;
$$;

-- Also clean up any malformed dates in calls_submit.created_at
-- (converts DD/MM/YYYY format to ISO format where applicable)
UPDATE public.calls_submit
SET created_at = to_char(timestamp::date, 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
WHERE created_at IS NOT NULL 
  AND created_at ~ '^\d{1,2}/\d{1,2}/\d{4}';
