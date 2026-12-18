-- =========================================================================
-- WAKEFIT CUSTOMER ANALYTICS CLEANUP MIGRATION
-- Removes irrelevant columns (H: Email, I: City, J: Total Time seconds,
-- M: Device, N: Browser, O: OS, plus active_dwell_seconds) from
-- customer_sessions and keeps total_time_formatted.
-- Run this once in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
-- =========================================================================

-- 1. Add formatted duration column if missing
ALTER TABLE customer_sessions
  ADD COLUMN IF NOT EXISTS total_time_formatted VARCHAR(50) DEFAULT '0s';

-- 2. Ensure employee columns exist
ALTER TABLE customer_sessions
  ADD COLUMN IF NOT EXISTS employee_code VARCHAR(50),
  ADD COLUMN IF NOT EXISTS employee_name VARCHAR(150),
  ADD COLUMN IF NOT EXISTS employee_location VARCHAR(100);

-- 3. Backfill total_time_formatted from existing total_duration_seconds before dropping it
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'customer_sessions'
      AND column_name = 'total_duration_seconds'
  ) THEN
    UPDATE customer_sessions
    SET total_time_formatted = CASE
      WHEN COALESCE(total_duration_seconds, 0) <= 0 THEN '0s'
      WHEN total_duration_seconds < 60 THEN total_duration_seconds || 's'
      WHEN total_duration_seconds < 3600 THEN (total_duration_seconds / 60) || 'm ' || (total_duration_seconds % 60) || 's'
      ELSE (total_duration_seconds / 3600) || 'h ' || ((total_duration_seconds % 3600) / 60) || 'm'
    END
    WHERE total_time_formatted IS NULL OR total_time_formatted = '0s';
  END IF;
END $$;

-- 4. Drop dependent view, index, and legacy RPC before removing columns
DROP VIEW IF EXISTS v_customer_leads;
DROP INDEX IF EXISTS idx_customer_sessions_duration;
DROP FUNCTION IF EXISTS record_customer_heartbeat(
  VARCHAR, VARCHAR, INT, INT, VARCHAR, VARCHAR, VARCHAR, VARCHAR, JSONB
);

-- 5. Remove irrelevant columns from customer_sessions
ALTER TABLE customer_sessions
  DROP COLUMN IF EXISTS customer_email,
  DROP COLUMN IF EXISTS customer_city,
  DROP COLUMN IF EXISTS total_duration_seconds,
  DROP COLUMN IF EXISTS active_dwell_seconds,
  DROP COLUMN IF EXISTS device_type,
  DROP COLUMN IF EXISTS browser,
  DROP COLUMN IF EXISTS os;

-- 6. Recreate clean Customer Leads View without removed columns
CREATE OR REPLACE VIEW v_customer_leads AS
SELECT
    id,
    session_id,
    visitor_id,
    customer_phone,
    customer_name,
    employee_code,
    employee_name,
    employee_location,
    total_time_formatted,
    primary_segment,
    models_viewed,
    visualizations_count,
    downloads_count,
    created_at AS lead_captured_at,
    last_active_at
FROM customer_sessions
WHERE customer_name IS NOT NULL OR customer_phone IS NOT NULL
ORDER BY last_active_at DESC;
