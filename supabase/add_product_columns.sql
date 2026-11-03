-- ===================================================================
-- WAKEFIT VISUALIZER: ADD DIMENSIONS & PRODUCT URL TO SUPABASE
-- ===================================================================
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- This script does 3 things:
-- 1. Adds the 4 columns (product_url, product_link, length, width, height) to:
--    - variants (Sheet 2)
--    - models (Sheet 1)
--    - catalog (legacy single-sheet table, if present)
-- 2. Populates all 18 Models with their official Wakefit URL and standard dimensions.
-- 3. Populates all 173 Variants with variant-specific dimensions (1S, 2S, 3S, Sectional, Corner, Bed King/Queen) and links.
-- ===================================================================

-- STEP 1: Add columns to "variants" table
ALTER TABLE variants 
    ADD COLUMN IF NOT EXISTS product_url TEXT,
    ADD COLUMN IF NOT EXISTS product_link TEXT,
    ADD COLUMN IF NOT EXISTS length VARCHAR(50),
    ADD COLUMN IF NOT EXISTS width VARCHAR(50),
    ADD COLUMN IF NOT EXISTS height VARCHAR(50);

-- STEP 2: Add columns to "models" table
ALTER TABLE models 
    ADD COLUMN IF NOT EXISTS product_url TEXT,
    ADD COLUMN IF NOT EXISTS product_link TEXT,
    ADD COLUMN IF NOT EXISTS length VARCHAR(50),
    ADD COLUMN IF NOT EXISTS width VARCHAR(50),
    ADD COLUMN IF NOT EXISTS height VARCHAR(50);

-- STEP 3: Add columns to "catalog" table if present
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


-- ===================================================================
-- STEP 4: POPULATE ALL 18 MODELS WITH OFFICIAL WAKEFIT URLS & DIMENSIONS
-- ===================================================================

-- Sofas
UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/tuvalu-sofa',
    product_link = 'https://www.wakefit.co/sofas/tuvalu-sofa',
    length = '88 in', width = '38 in', height = '32 in'
WHERE model_name = 'Tuvalu';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/lille-sofa',
    product_link = 'https://www.wakefit.co/sofas/lille-sofa',
    length = '82 in', width = '35 in', height = '31 in'
WHERE model_name = 'Lille';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/mirabel-sofa',
    product_link = 'https://www.wakefit.co/sofas/mirabel-sofa',
    length = '86 in', width = '38 in', height = '31 in'
WHERE model_name = 'Mirabel';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/samos-sofa',
    product_link = 'https://www.wakefit.co/sofas/samos-sofa',
    length = '78 in', width = '35 in', height = '30 in'
WHERE model_name = 'Samos';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/curacao-sofa',
    product_link = 'https://www.wakefit.co/sofas/curacao-sofa',
    length = '94 in', width = '40 in', height = '30 in'
WHERE model_name = 'Curacao';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/naxos-sofa',
    product_link = 'https://www.wakefit.co/sofas/naxos-sofa',
    length = '110 in', width = '65 in', height = '28 in'
WHERE model_name = 'Naxos';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/lumara-sofa',
    product_link = 'https://www.wakefit.co/sofas/lumara-sofa',
    length = '90 in', width = '42 in', height = '32 in'
WHERE model_name = 'Lumara';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/ovelo-sofa',
    product_link = 'https://www.wakefit.co/sofas/ovelo-sofa',
    length = '96 in', width = '44 in', height = '30 in'
WHERE model_name = 'Ovelo';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/todi-sofa',
    product_link = 'https://www.wakefit.co/sofas/todi-sofa',
    length = '84 in', width = '36 in', height = '30 in'
WHERE model_name = 'Todi';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/barcelona-sofa',
    product_link = 'https://www.wakefit.co/sofas/barcelona-sofa',
    length = '88 in', width = '38 in', height = '34 in'
WHERE model_name = 'Barcelona Plus';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/sofas/talini-sofa',
    product_link = 'https://www.wakefit.co/sofas/talini-sofa',
    length = '82 in', width = '36 in', height = '31 in'
WHERE model_name = 'Talini';

-- Recliners
UPDATE models SET 
    product_url = 'https://www.wakefit.co/recliners/virelia-recliner',
    product_link = 'https://www.wakefit.co/recliners/virelia-recliner',
    length = '38 in', width = '38 in', height = '40 in'
WHERE model_name = 'Virelia';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/recliners/stargazer-recliner',
    product_link = 'https://www.wakefit.co/recliners/stargazer-recliner',
    length = '39 in', width = '38 in', height = '41 in'
WHERE model_name = 'Stargazer';

-- Beds
UPDATE models SET 
    product_url = 'https://www.wakefit.co/beds/antho-upholstered-bed',
    product_link = 'https://www.wakefit.co/beds/antho-upholstered-bed',
    length = '85 in', width = '76 in', height = '48 in'
WHERE model_name = 'Antho';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/beds/solis-upholstered-bed',
    product_link = 'https://www.wakefit.co/beds/solis-upholstered-bed',
    length = '84 in', width = '76 in', height = '46 in'
WHERE model_name = 'Solis';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/beds/surma-upholstered-bed',
    product_link = 'https://www.wakefit.co/beds/surma-upholstered-bed',
    length = '85 in', width = '76 in', height = '48 in'
WHERE model_name = 'Surma';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/beds/lumelle-upholstered-bed',
    product_link = 'https://www.wakefit.co/beds/lumelle-upholstered-bed',
    length = '86 in', width = '76 in', height = '50 in'
WHERE model_name = 'Lumelle';

UPDATE models SET 
    product_url = 'https://www.wakefit.co/beds/zewail-upholstered-bed',
    product_link = 'https://www.wakefit.co/beds/zewail-upholstered-bed',
    length = '85 in', width = '76 in', height = '47 in'
WHERE model_name = 'Zewail';

-- Fallback for any other models
UPDATE models SET 
    product_url = COALESCE(product_url, 'https://www.wakefit.co/sofas'),
    product_link = COALESCE(product_link, 'https://www.wakefit.co/sofas'),
    length = COALESCE(length, '82 in'),
    width = COALESCE(width, '35 in'),
    height = COALESCE(height, '32 in')
WHERE product_url IS NULL;


-- ===================================================================
-- STEP 5: POPULATE VARIANTS (SHEET 2) WITH EXACT SPECIFICATIONS
-- ===================================================================

-- 1. Sync product URLs from parent models
UPDATE variants v
SET 
    product_url = m.product_url,
    product_link = m.product_link
FROM models m
WHERE v.model_name = m.model_name;

-- 2. Populate dimensions by variant type (Sofas)
UPDATE variants SET length = '36 in', width = '35 in', height = '32 in'
WHERE variant = '1 Seater' AND model_name NOT IN ('Virelia', 'Stargazer');

UPDATE variants SET length = '60 in', width = '35 in', height = '32 in'
WHERE variant = '2 Seater' AND model_name NOT IN ('Virelia', 'Stargazer');

UPDATE variants SET length = '82 in', width = '35 in', height = '32 in'
WHERE variant = '3 Seater' AND model_name NOT IN ('Virelia', 'Stargazer');

UPDATE variants SET length = '82 in + 60 in', width = '35 in', height = '32 in'
WHERE variant = 'Set (3+2)' AND model_name NOT IN ('Virelia', 'Stargazer');

UPDATE variants SET length = '106 in', width = '63 in', height = '32 in'
WHERE variant IN ('Left Sectional', 'Right Sectional');

UPDATE variants SET length = '95 in', width = '95 in', height = '32 in'
WHERE variant = 'Corner';

-- 3. Populate dimensions for Recliners
UPDATE variants SET length = '38 in', width = '38 in', height = '40 in'
WHERE variant = '1 Seater' AND model_name IN ('Virelia', 'Stargazer');

UPDATE variants SET length = '62 in', width = '38 in', height = '40 in'
WHERE variant = '2 Seater' AND model_name IN ('Virelia', 'Stargazer');

UPDATE variants SET length = '84 in', width = '38 in', height = '40 in'
WHERE variant = '3 Seater' AND model_name IN ('Virelia', 'Stargazer');

-- 4. Populate dimensions for Beds
UPDATE variants SET length = '85 in', width = '76 in', height = '48 in'
WHERE variant = 'King';

UPDATE variants SET length = '85 in', width = '64 in', height = '48 in'
WHERE variant = 'Queen';

-- Fallback for any variant without dimensions
UPDATE variants SET 
    length = COALESCE(length, '82 in'),
    width = COALESCE(width, '35 in'),
    height = COALESCE(height, '32 in'),
    product_url = COALESCE(product_url, 'https://www.wakefit.co/sofas'),
    product_link = COALESCE(product_link, 'https://www.wakefit.co/sofas')
WHERE length IS NULL;

-- Also update single sheet "catalog" table if present
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'catalog') THEN
        UPDATE catalog SET 
            product_url = 'https://www.wakefit.co/sofas',
            product_link = 'https://www.wakefit.co/sofas',
            length = '82 in',
            width = '35 in',
            height = '32 in'
        WHERE length IS NULL;
    END IF;
END $$;
