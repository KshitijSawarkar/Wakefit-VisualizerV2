-- =========================================================================
-- PURGE UNVISUALIZED CUSTOMER SESSIONS FROM SUPABASE
-- Run once in your Supabase SQL Editor if historical sessions with 0
-- visualizations exist from older builds:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
-- =========================================================================

DELETE FROM customer_sessions
WHERE COALESCE(visualizations_count, 0) < 1;

DELETE FROM customer_events
WHERE session_id NOT IN (SELECT session_id FROM customer_sessions);
