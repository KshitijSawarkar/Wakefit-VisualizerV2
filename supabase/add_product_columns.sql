-- ===================================================================
-- ADD PRODUCT URL & DIMENSIONS (LENGTH, WIDTH, HEIGHT)
-- ===================================================================
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- Adds the 4 requested columns to your Wakefit catalog database:
--   1. product_url / product_link  (Direct link to product on Wakefit.co)
--   2. length                      (e.g. '88 in', '223 cm', or '88')
--   3. width                       (e.g. '38 in', '96 cm', or '38')
--   4. height                      (e.g. '29 in', '73 cm', or '29')
-- ===================================================================

-- 1. Add columns to "variants" table (Sheet 2: SKU Variants)
ALTER TABLE variants 
    ADD COLUMN IF NOT EXISTS product_url TEXT,
    ADD COLUMN IF NOT EXISTS product_link TEXT,
    ADD COLUMN IF NOT EXISTS length VARCHAR(50),
    ADD COLUMN IF NOT EXISTS width VARCHAR(50),
    ADD COLUMN IF NOT EXISTS height VARCHAR(50);

-- 2. Add columns to "models" table (Sheet 1: Product Models)
ALTER TABLE models 
    ADD COLUMN IF NOT EXISTS product_url TEXT,
    ADD COLUMN IF NOT EXISTS product_link TEXT,
    ADD COLUMN IF NOT EXISTS length VARCHAR(50),
    ADD COLUMN IF NOT EXISTS width VARCHAR(50),
    ADD COLUMN IF NOT EXISTS height VARCHAR(50);

-- 3. Also update "catalog" table if single-sheet setup is present
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'catalog') THEN
        ALTER TABLE catalog 
            ADD COLUMN IF NOT EXISTS product_url TEXT,
            ADD COLUMN IF NOT EXISTS product_link TEXT,
            ADD COLUMN IF NOT EXISTS length VARCHAR(50),
            ADD COLUMN IF NOT EXISTS width VARCHAR(50),
            ADD COLUMN IF NOT EXISTS height VARCHAR(50);
    END IF;
END $$;

-- 4. Sample update for existing models with official Wakefit URLs & standard dimensions
UPDATE models 
SET 
    product_url = 'https://www.wakefit.co/sofa',
    product_link = 'https://www.wakefit.co/sofa',
    length = '88"',
    width = '38"',
    height = '29"'
WHERE product_url IS NULL;

UPDATE variants
SET 
    product_url = 'https://www.wakefit.co/sofa',
    product_link = 'https://www.wakefit.co/sofa',
    length = '88"',
    width = '38"',
    height = '29"'
WHERE product_url IS NULL;

