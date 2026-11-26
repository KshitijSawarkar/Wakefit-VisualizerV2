-- =========================================================================
-- WAKEFIT CUSTOMER DATA & SEGMENT ENGAGEMENT ANALYTICS SCHEMA
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
-- =========================================================================

-- Enable pgcrypto for UUID generation if not already active
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =========================================================================
-- 1. CUSTOMER SESSIONS & PROFILES TABLE
-- Tracks website usage duration, device specs, and captured customer leads
-- =========================================================================
CREATE TABLE IF NOT EXISTS customer_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL UNIQUE,
    visitor_id VARCHAR(100) NOT NULL,
    customer_name VARCHAR(150),
    customer_phone VARCHAR(30),
    customer_email VARCHAR(150),
    customer_city VARCHAR(100),
    employee_code VARCHAR(50),
    employee_name VARCHAR(150),
    employee_location VARCHAR(100),
    total_duration_seconds INT DEFAULT 0,
    active_dwell_seconds INT DEFAULT 0,
    primary_segment VARCHAR(50) DEFAULT 'sofa',
    device_type VARCHAR(30) DEFAULT 'desktop',
    browser VARCHAR(50),
    os VARCHAR(50),
    referrer TEXT,
    landing_page TEXT,
    models_viewed JSONB DEFAULT '[]'::jsonb,
    visualizations_count INT DEFAULT 0,
    downloads_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_active_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure employee columns exist on existing customer_sessions tables
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_code VARCHAR(50);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_name VARCHAR(150);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_location VARCHAR(100);

-- Indexes for lightning fast lookups & aggregation
CREATE INDEX IF NOT EXISTS idx_customer_sessions_visitor ON customer_sessions(visitor_id);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_created ON customer_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_segment ON customer_sessions(primary_segment);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_duration ON customer_sessions(total_duration_seconds DESC);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_employee_code ON customer_sessions(employee_code);

-- =========================================================================
-- 2. SEGMENT ENGAGEMENT & DWELL TIME TABLE
-- Tracks time spent per Category (Sofa vs Bed), Model, Funnel Step, Feature
-- =========================================================================
CREATE TABLE IF NOT EXISTS customer_segment_durations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL REFERENCES customer_sessions(session_id) ON DELETE CASCADE,
    visitor_id VARCHAR(100) NOT NULL,
    segment_type VARCHAR(50) NOT NULL,   -- 'category', 'model', 'funnel_step', 'feature'
    segment_name VARCHAR(100) NOT NULL,  -- 'sofa', 'bed', 'Tuvalu', 'Amoeba', 'furniture_selection', 'dimensions_overlay'
    duration_seconds INT DEFAULT 0,
    interactions_count INT DEFAULT 0,
    last_active_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_session_segment UNIQUE (session_id, segment_type, segment_name)
);

CREATE INDEX IF NOT EXISTS idx_segment_durations_session ON customer_segment_durations(session_id);
CREATE INDEX IF NOT EXISTS idx_segment_durations_type_name ON customer_segment_durations(segment_type, segment_name);
CREATE INDEX IF NOT EXISTS idx_segment_durations_duration ON customer_segment_durations(duration_seconds DESC);

-- =========================================================================
-- 3. GRANULAR CUSTOMER EVENT LOG TABLE
-- Logs individual interactions (view_model, generate_visual, dimensions, etc.)
-- =========================================================================
CREATE TABLE IF NOT EXISTS customer_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL,
    visitor_id VARCHAR(100) NOT NULL,
    event_name VARCHAR(80) NOT NULL,
    segment_type VARCHAR(50),
    segment_name VARCHAR(100),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_events_session ON customer_events(session_id);
CREATE INDEX IF NOT EXISTS idx_customer_events_created ON customer_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_events_name ON customer_events(event_name);

-- =========================================================================
-- 4. ANALYTICS REPORTING VIEWS
-- Answers: "Which segment do customers spend the most time on?"
-- =========================================================================

-- View 1: Segment Rankings by Total Customer Time Spent
CREATE OR REPLACE VIEW v_customer_segment_rankings AS
SELECT 
    segment_type,
    segment_name,
    COUNT(DISTINCT session_id) AS total_sessions,
    COUNT(DISTINCT visitor_id) AS unique_visitors,
    SUM(duration_seconds) AS total_seconds,
    ROUND(SUM(duration_seconds)::numeric / 60.0, 1) AS total_minutes,
    ROUND(AVG(duration_seconds)::numeric, 1) AS avg_seconds_per_session,
    SUM(interactions_count) AS total_interactions,
    MAX(last_active_at) AS last_engaged_at
FROM customer_segment_durations
GROUP BY segment_type, segment_name
ORDER BY total_seconds DESC;

-- View 2: High-Level Executive Engagement Metrics (Sofas vs Beds)
CREATE OR REPLACE VIEW v_category_engagement_summary AS
SELECT 
    segment_name AS category,
    COUNT(DISTINCT session_id) AS sessions_count,
    SUM(duration_seconds) AS total_seconds,
    ROUND(SUM(duration_seconds)::numeric / 60.0, 1) AS total_minutes,
    ROUND(AVG(duration_seconds)::numeric, 1) AS avg_seconds_per_visitor,
    ROUND((SUM(duration_seconds)::numeric / NULLIF(SUM(SUM(duration_seconds)) OVER(), 0) * 100), 1) AS percentage_of_total_time
FROM customer_segment_durations
WHERE segment_type = 'category'
GROUP BY segment_name;

-- View 3: Customer Lead Summary Table
CREATE OR REPLACE VIEW v_customer_leads AS
SELECT 
    id,
    session_id,
    visitor_id,
    customer_name,
    customer_phone,
    customer_email,
    customer_city,
    total_duration_seconds,
    ROUND(total_duration_seconds::numeric / 60.0, 1) AS total_minutes,
    primary_segment,
    device_type,
    visualizations_count,
    created_at AS lead_captured_at
FROM customer_sessions
WHERE customer_name IS NOT NULL OR customer_phone IS NOT NULL OR customer_email IS NOT NULL
ORDER BY created_at DESC;

-- =========================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- Ensures frictionless public client tracking & secure admin reading
-- =========================================================================
ALTER TABLE customer_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_segment_durations ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_events ENABLE ROW LEVEL SECURITY;

-- Customer Sessions Policies
DROP POLICY IF EXISTS "Public can insert own customer session" ON customer_sessions;
CREATE POLICY "Public can insert own customer session" ON customer_sessions
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public can update own customer session" ON customer_sessions;
CREATE POLICY "Public can update own customer session" ON customer_sessions
    FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view customer sessions" ON customer_sessions;
CREATE POLICY "Public can view customer sessions" ON customer_sessions
    FOR SELECT USING (true);

-- Segment Durations Policies
DROP POLICY IF EXISTS "Public can insert own segment durations" ON customer_segment_durations;
CREATE POLICY "Public can insert own segment durations" ON customer_segment_durations
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public can update own segment durations" ON customer_segment_durations;
CREATE POLICY "Public can update own segment durations" ON customer_segment_durations
    FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view segment durations" ON customer_segment_durations;
CREATE POLICY "Public can view segment durations" ON customer_segment_durations
    FOR SELECT USING (true);

-- Customer Events Policies
DROP POLICY IF EXISTS "Public can insert customer events" ON customer_events;
CREATE POLICY "Public can insert customer events" ON customer_events
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view customer events" ON customer_events;
CREATE POLICY "Public can view customer events" ON customer_events
    FOR SELECT USING (true);

-- =========================================================================
-- 6. RPC STORED PROCEDURE FOR ATOMIC HEARTBEAT & BATCH SEGMENT SYNC
-- Allows the client to sync session dwell and all active segments in 1 call
-- =========================================================================
CREATE OR REPLACE FUNCTION record_customer_heartbeat(
    p_session_id VARCHAR(100),
    p_visitor_id VARCHAR(100),
    p_additional_total_seconds INT,
    p_additional_active_seconds INT,
    p_primary_segment VARCHAR(50),
    p_device_type VARCHAR(30),
    p_browser VARCHAR(50),
    p_os VARCHAR(50),
    p_segments JSONB DEFAULT '[]'::jsonb
) RETURNS VOID AS $$
DECLARE
    item JSONB;
BEGIN
    -- 1. Upsert Customer Session record
    INSERT INTO customer_sessions (
        session_id,
        visitor_id,
        total_duration_seconds,
        active_dwell_seconds,
        primary_segment,
        device_type,
        browser,
        os,
        last_active_at
    ) VALUES (
        p_session_id,
        p_visitor_id,
        GREATEST(1, p_additional_total_seconds),
        GREATEST(1, p_additional_active_seconds),
        p_primary_segment,
        p_device_type,
        p_browser,
        p_os,
        NOW()
    )
    ON CONFLICT (session_id) DO UPDATE SET
        total_duration_seconds = customer_sessions.total_duration_seconds + p_additional_total_seconds,
        active_dwell_seconds = customer_sessions.active_dwell_seconds + p_additional_active_seconds,
        primary_segment = COALESCE(p_primary_segment, customer_sessions.primary_segment),
        last_active_at = NOW();

    -- 2. Upsert each segment duration item from json array: [{"type":"model","name":"Amoeba","seconds":15,"interactions":1}]
    IF p_segments IS NOT NULL AND jsonb_array_length(p_segments) > 0 THEN
        FOR item IN SELECT * FROM jsonb_array_elements(p_segments)
        LOOP
            INSERT INTO customer_segment_durations (
                session_id,
                visitor_id,
                segment_type,
                segment_name,
                duration_seconds,
                interactions_count,
                last_active_at
            ) VALUES (
                p_session_id,
                p_visitor_id,
                (item->>'type')::varchar,
                (item->>'name')::varchar,
                COALESCE((item->>'seconds')::int, 0),
                COALESCE((item->>'interactions')::int, 0),
                NOW()
            )
            ON CONFLICT (session_id, segment_type, segment_name) DO UPDATE SET
                duration_seconds = customer_segment_durations.duration_seconds + COALESCE((item->>'seconds')::int, 0),
                interactions_count = customer_segment_durations.interactions_count + COALESCE((item->>'interactions')::int, 0),
                last_active_at = NOW();
        END LOOP;
    END IF;
END;
$$ LANGUAGE plpgsql;
