-- ===================================================================
-- ENABLE WRITE PERMISSIONS FOR IN-APP ADMIN PORTAL
-- ===================================================================
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- This allows your in-app Admin Portal (/admin) to:
--   - Add new sofa variants and models
--   - Edit prices, colors, fabrics, and image URLs
--   - Delete variants or upload bulk CSVs
-- ===================================================================

-- 1. Enable Full Access on Sheet 1: models
DROP POLICY IF EXISTS "Allow public read on models" ON models;
DROP POLICY IF EXISTS "Allow public write on models" ON models;
DROP POLICY IF EXISTS "Allow admin all on models" ON models;
CREATE POLICY "Allow admin all on models" ON models 
    FOR ALL 
    USING (true) 
    WITH CHECK (true);

-- 2. Enable Full Access on Sheet 2: variants
DROP POLICY IF EXISTS "Allow public read on variants" ON variants;
DROP POLICY IF EXISTS "Allow public write on variants" ON variants;
DROP POLICY IF EXISTS "Allow admin all on variants" ON variants;
CREATE POLICY "Allow admin all on variants" ON variants 
    FOR ALL 
    USING (true) 
    WITH CHECK (true);
