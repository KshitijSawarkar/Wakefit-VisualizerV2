-- =========================================================================
-- WAKEFIT CUSTOMER VISUALIZER FEEDBACK SCHEMA (4 CORE QUESTIONS + RATINGS)
-- 1. Did the customer like the visualization? (satisfied + image_rating)
-- 2. What problems did they notice? (issue_tags + problem_description)
-- 3. What features are they expecting? (expected_features + feature_request_note)
-- 4. Did the application help them make a furniture decision? (helped_decision)
-- =========================================================================

CREATE TABLE IF NOT EXISTS customer_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL,
    visitor_id VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(30),
    customer_name VARCHAR(150),
    employee_code VARCHAR(50),
    mode VARCHAR(20) DEFAULT 'sofa',
    product_name VARCHAR(150),
    product_sku VARCHAR(100),
    satisfied BOOLEAN,
    image_rating SMALLINT CHECK (image_rating BETWEEN 1 AND 5),
    experience_rating SMALLINT CHECK (experience_rating BETWEEN 1 AND 5),
    issue_tags JSONB DEFAULT '[]'::jsonb,
    problem_description TEXT,
    expected_features JSONB DEFAULT '[]'::jsonb,
    feature_request_note TEXT,
    helped_decision VARCHAR(30),
    review_text TEXT,
    is_mock BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE customer_feedback
  ADD COLUMN IF NOT EXISTS expected_features JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS feature_request_note TEXT,
  ADD COLUMN IF NOT EXISTS helped_decision VARCHAR(30);

CREATE INDEX IF NOT EXISTS idx_customer_feedback_session
    ON customer_feedback(session_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_feedback_created
    ON customer_feedback(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_feedback_ratings
    ON customer_feedback(image_rating, experience_rating);

ALTER TABLE customer_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert customer feedback" ON customer_feedback;
CREATE POLICY "Public can insert customer feedback" ON customer_feedback
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view customer feedback" ON customer_feedback;
CREATE POLICY "Public can view customer feedback" ON customer_feedback
    FOR SELECT USING (true);
