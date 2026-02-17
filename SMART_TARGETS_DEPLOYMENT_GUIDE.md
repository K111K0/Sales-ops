# Smart Targets Enhancement & Bug Fixes - Deployment Guide

## Summary of Changes

Three major improvements have been implemented:

1. ✅ **Fixed Date Format Error** - Smart Targets now loads successfully
2. ✅ **Fixed Geolocation Violation** - No more browser warnings
3. 🆕 **User-Scoped Assignments** - Each user sees only their assigned customers
4. 🆕 **Distinct Assignment Badges** - "Assignee" (visit) vs "Call" (call assignment)

---

## Issue 1: Date Format Error in Smart Targets RPC ❌ → ✅

**Error**: `date/time field value out of range: "17/12/2025 13:25:49"`

**Root Cause**: The RPC tried to cast `created_at` (TEXT field with DD/MM/YYYY dates) to `timestamptz`.

**Fix Applied**:
- Uses proper `timestamp` field (already typed as `timestamptz`)
- RPC now accepts `user_id` parameter for filtering
- Returns `assignee` and `call_assignee` fields

**Files Modified**:
- [supabase/FIX_SMART_TARGETS_DATE_ERROR.sql](supabase/FIX_SMART_TARGETS_DATE_ERROR.sql)

---

## Issue 2: Geolocation Browser Violation ⚠️ → ✅

**Warning**: `[Violation] Only request geolocation information in response to a user gesture.`

**Root Cause**: Called `watchPosition()` during React effect lifecycle.

**Fix Applied**:
- Uses `requestAnimationFrame` to defer outside render cycle
- Only starts watching when permission is explicitly 'granted'
- Removed async permission checking that triggered violations

**Files Modified**:
- [components/LocationStatus.tsx](components/LocationStatus.tsx)

---

## Feature 3: User-Scoped Smart Targets 🆕

**Requirement**: Users should see ONLY their assigned customers.

**Changes**:
1. **RPC Function** - Now filters by `assignee = user_id OR call_assignee = user_id`
2. **API Call** - Passes current user's ID to RPC
3. **Database Fields** - Returns both assignee types for proper badging

**Files Modified**:
- [supabase/FIX_SMART_TARGETS_DATE_ERROR.sql](supabase/FIX_SMART_TARGETS_DATE_ERROR.sql)
- [services/api.ts](services/api.ts)

---

## Feature 4: Distinct Assignment Badges 🆕

**Change**: Replace single "TARGET" badge with:
- **"Assignee"** (Emerald/Green) - For visit assignments
- **"Call"** (Blue) - For call assignments

**How It Works**:
```typescript
// From customer.assignmentSource
'assignee' → Show "Assignee" badge
'call_assignee' → Show "Call" badge  
'none' → Show no badge
```

**Files Modified**:
- [components/CustomerCard.tsx](components/CustomerCard.tsx)

---

## Deployment Steps

### Step 1: Update Supabase RPC (Required)

Run in **Supabase SQL Editor**:

```sql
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
  -- See FIX_SMART_TARGETS_DATE_ERROR.sql for full implementation
$$;
```

Copy the full SQL from [supabase/FIX_SMART_TARGETS_DATE_ERROR.sql](supabase/FIX_SMART_TARGETS_DATE_ERROR.sql)

### Step 2: Optional - Clean Malformed Dates

```sql
UPDATE public.calls_submit
SET created_at = to_char(timestamp::date, 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
WHERE created_at IS NOT NULL 
  AND created_at ~ '^\d{1,2}/\d{1,2}/\d{4}';
```

### Step 3: Deploy Code Changes

Push these files:
- [services/api.ts](services/api.ts)
- [components/CustomerCard.tsx](components/CustomerCard.tsx)
- [components/LocationStatus.tsx](components/LocationStatus.tsx)

---

## Verification Checklist

### ✅ Smart Targets Loads
```
Navigate to: Home → Customers → "Smart Targets" button
Expected: Shows customers assigned to you only
           Shows relevant badges ("Assignee" or "Call")
           No errors in console
```

### ✅ No Geolocation Warnings
```
Open: DevTools → Console tab
Reload page
Expected: NO "[Violation]" messages related to geolocation
```

### ✅ Location Tracking Works
```
Allow geolocation when prompted
Navigate around
Refresh page
Expected: User location persists and updates
```

### ✅ User-Scoped Visibility
```
Login as User A
Navigate to Smart Targets
Note customers shown
Login as User B
Expected: Different set of customers shown (based on their assignments)
```

---

## Technical Details

### RPC Filtering Logic (NEW)

**Before**:
```sql
SELECT * FROM customers_import
WHERE class IN ('A', 'B')
-- Shows ALL customers to everyone
```

**After**:
```sql
SELECT * FROM customers_import
WHERE class IN ('A', 'B')
  AND (assignee = user_id OR call_assignee = user_id)  
-- Shows ONLY assigned customers
```

### Assignment Priority in RPC

```sql
ORDER BY
  is_potential DESC,      -- High-Value Potential (past interactions, no recent activity)
  priority_score DESC     -- Apartment count + occupancy rate score
LIMIT limit_count;
```

**Result**: Users get most promising targets first, filtered to their assignments.

### Badge Logic

| Field | Badge | Color | Icon |
|-------|-------|-------|------|
| `assignee` set | "Assignee" | Emerald | Person |
| `call_assignee` set | "Call" | Blue | Phone |
| Neither set | (hidden) | — | — |

---

## Database Schema Reference

### customers_import Table
```sql
CREATE TABLE public.customers_import (
  customerid text PRIMARY KEY,
  customer_name text,
  district text,
  class_type text,              -- 'A', 'B', 'C', 'D', 'E'
  assignee text,                -- ✅ User assigned for visits
  call_assignee text,           -- ✅ User assigned for calls
  apart_count numeric,
  occupancy_rate numeric,
  avg_daily_rate numeric,
  lat double precision,
  lng double precision,
  ...
);
```

### calls_submit Table
```sql
CREATE TABLE public.calls_submit (
  id uuid,
  timestamp timestamp with time zone,  -- ✅ Proper type (use this)
  created_at text,                     -- ⚠️ Legacy text field (don't use)
  user_id uuid,
  ...
);
```

---

## TypeScript Type Updates

### SmartTargetRpcRow (services/api.ts)
```typescript
type SmartTargetRpcRow = {
  // ... existing fields ...
  assignee: string | null;      // NEW
  call_assignee: string | null; // NEW
};
```

### Customer (types.ts)
```typescript
interface Customer {
  // ... existing fields ...
  assignee?: string | null;           // UPDATED
  callAssignee?: string | null;       // UPDATED
  assignmentSource?: 'assignee' | 'call_assignee' | 'none'; // NEW
}
```

---

## Migration Notes

- ✅ No data migration required
- ✅ Backward compatible (user_id parameter is optional)
- ✅ Old code still works with new RPC
- ✅ No breaking changes to API
- ✅ Existing data structure unchanged

---

## Support

### If Smart Targets Still Don't Load:

1. **Verify RPC exists**:  
   Supabase → SQL Editor → Run:
   ```sql
   SELECT * FROM information_schema.routines 
   WHERE routine_name = 'get_smart_targets';
   ```

2. **Check user has assignments**:  
   Supabase → customers_import table → Find row where:
   - `assignee` matches your user ID, OR
   - `call_assignee` matches your user ID

3. **Test RPC directly**:  
   ```sql
   SELECT * FROM get_smart_targets(
     YOUR_USER_ID_HERE::uuid, 
     50
   );
   ```

4. **Check Network tab**:  
   DevTools → Network → Look for `get_smart_targets` request
   - Status should be 200
   - Response should have assignee/call_assignee fields

### Common Issues:

| Issue | Solution |
|-------|----------|
| "No customers found" | Check `assignee`/`call_assignee` in DB match your user ID |
| "Function not found" | Re-run SQL migration in Supabase |
| Geolocation warnings | Clear browser cache, reload page |
| Wrong customer list | Verify user ID being passed to RPC vs DB assignments |
