-- =========================================================================
-- WAKEFIT CUSTOMER VISUALIZATIONS METADATA TABLE (Cloudflare R2 Index)
-- Stores R2 object keys pairing each customer's room photo with its generated image.
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
-- =========================================================================

CREATE TABLE IF NOT EXISTS customer_visualizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL,
    visitor_id VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(30),
    employee_code VARCHAR(50),
    mode VARCHAR(20) DEFAULT 'sofa',
    product_name VARCHAR(150),
    product_sku VARCHAR(100),
    alignment VARCHAR(30) DEFAULT 'center',
    room_image_key TEXT NOT NULL,
    generated_image_key TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_visualizations_session
    ON customer_visualizations(session_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_visualizations_visitor
    ON customer_visualizations(visitor_id, created_at DESC);

ALTER TABLE customer_visualizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert customer visualizations" ON customer_visualizations;
CREATE POLICY "Public can insert customer visualizations" ON customer_visualizations
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view customer visualizations" ON customer_visualizations;
CREATE POLICY "Public can view customer visualizations" ON customer_visualizations
    FOR SELECT USING (true);
