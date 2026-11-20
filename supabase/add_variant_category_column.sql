-- ===================================================================
-- OPTIONAL: ADD VARIANT_CATEGORY COLUMN TO SUPABASE (VARIANTS TABLE)
-- ===================================================================
-- Run this script in your Supabase SQL Editor if you wish to store
-- explicit category values directly in the database:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- NOTE: The frontend already categorizes variants dynamically without
-- requiring any database changes. This script is only needed if you want
-- to store custom/manual category overrides per SKU.
-- ===================================================================

-- 1. Add variant_category column to variants table
ALTER TABLE variants ADD COLUMN IF NOT EXISTS variant_category VARCHAR(50);

-- 2. Backfill existing variants using intelligent pattern matching
-- A. Bed sizes
UPDATE variants
SET variant_category = 'Bed Sizes'
WHERE variant_category IS NULL
  AND (
    LOWER(variant) IN ('single', 'double', 'queen', 'king')
    OR LOWER(variant) LIKE '%super king%'
    OR LOWER(variant) LIKE '%bed size%'
  );

-- B. Corner Sofas & Sets (e.g. Corner 3+2, Corner 3+3, Corner Set)
UPDATE variants
SET variant_category = 'Corner'
WHERE variant_category IS NULL
  AND LOWER(variant) LIKE '%corner%';

-- C. Combo & Multi-piece Sets & Ottomans (e.g. 3+1+1 Seater, 3+2+1 Seater, 2+1+1 Seater, Ottoman, Set (3+2), etc.)
UPDATE variants
SET variant_category = 'Combo'
WHERE variant_category IS NULL
  AND (
    LOWER(variant) LIKE '%combo%'
    OR LOWER(variant) LIKE '%ottoman%'
    OR LOWER(variant) LIKE '%puffy%'
    OR LOWER(variant) LIKE '%pouffe%'
    OR LOWER(variant) LIKE '%stool%'
    OR LOWER(variant) LIKE '%bench%'
    OR LOWER(variant) LIKE '%+%'
    OR LOWER(variant) LIKE '%set%'
  );

-- D. Chaise & Aligned Sectionals (e.g. 3 Seater Right Aligned Chaise, Left Sectional, etc.)
UPDATE variants
SET variant_category = 'Chaise'
WHERE variant_category IS NULL
  AND (
    LOWER(variant) LIKE '%chaise%'
    OR LOWER(variant) LIKE '%sectional%'
    OR LOWER(variant) LIKE '%aligned%'
    OR LOWER(variant) LIKE '%lounger%'
    OR LOWER(variant) LIKE '%l-shape%'
    OR LOWER(variant) LIKE '%left%'
    OR LOWER(variant) LIKE '%right%'
  );

-- E. Regular Seating (1 Seater, 2 Seater, 3 Seater, 4 Seater, Standard)
UPDATE variants
SET variant_category = 'Regular'
WHERE variant_category IS NULL;

-- 3. Update the SKU Upsert Trigger to include variant_category
CREATE OR REPLACE FUNCTION handle_variant_sku_upsert()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM variants WHERE sku = NEW.sku) THEN
        UPDATE variants
        SET
            model_name       = COALESCE(NEW.model_name, variants.model_name),
            variant          = COALESCE(NEW.variant, variants.variant),
            variant_category = COALESCE(NEW.variant_category, variants.variant_category),
            fabric           = COALESCE(NEW.fabric, variants.fabric),
            color            = COALESCE(NEW.color, variants.color),
            color_hex        = COALESCE(NEW.color_hex, variants.color_hex),
            price            = COALESCE(NEW.price, variants.price),
            mrp              = COALESCE(NEW.mrp, variants.mrp),
            image_url        = COALESCE(NEW.image_url, variants.image_url),
            gallery_images   = COALESCE(NEW.gallery_images, variants.gallery_images),
            swatch_image     = COALESCE(NEW.swatch_image, variants.swatch_image),
            product_url      = COALESCE(NEW.product_url, variants.product_url),
            product_link     = COALESCE(NEW.product_link, variants.product_link),
            length           = COALESCE(NEW.length, variants.length),
            width            = COALESCE(NEW.width, variants.width),
            height           = COALESCE(NEW.height, variants.height),
            is_available     = COALESCE(NEW.is_available, variants.is_available),
            updated_at       = NOW()
        WHERE sku = NEW.sku;

        RETURN NULL;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
