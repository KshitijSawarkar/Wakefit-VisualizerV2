-- ===================================================================
-- WAKEFIT SUPABASE DATABASE: AUTOMATIC AUTO-UPSERT FOR VARIANTS & MODELS
-- ===================================================================
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- WHAT THIS DOES:
-- 1. Drops the restrictive foreign key constraint permanently so imports never fail.
-- 2. If you upload an updated CSV:
--    - EXISTING SKUs: Auto-updated with the newest price, MRP, images, and details.
--    - NEW SKUs: Cleanly inserted without duplicate key errors.
--    - NEW MODELS: Auto-created in the "models" table with hero image, category, and links!
--    - EXISTING MODELS: Auto-updated with latest images and dimensions!
-- ===================================================================

-- Step 1: Ensure all required columns exist on both tables
ALTER TABLE variants ADD COLUMN IF NOT EXISTS variant_category VARCHAR(50);
ALTER TABLE variants ADD COLUMN IF NOT EXISTS product_url TEXT;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS product_link TEXT;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS length VARCHAR(50);
ALTER TABLE variants ADD COLUMN IF NOT EXISTS width VARCHAR(50);
ALTER TABLE variants ADD COLUMN IF NOT EXISTS height VARCHAR(50);
ALTER TABLE variants ADD COLUMN IF NOT EXISTS gallery_images TEXT;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS swatch_image TEXT;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS mrp DECIMAL(10, 2);
ALTER TABLE variants ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE models ADD COLUMN IF NOT EXISTS product_url TEXT;
ALTER TABLE models ADD COLUMN IF NOT EXISTS product_link TEXT;
ALTER TABLE models ADD COLUMN IF NOT EXISTS length VARCHAR(50);
ALTER TABLE models ADD COLUMN IF NOT EXISTS width VARCHAR(50);
ALTER TABLE models ADD COLUMN IF NOT EXISTS height VARCHAR(50);
ALTER TABLE models ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Step 2: Drop the restrictive Foreign Key Constraint permanently
ALTER TABLE variants DROP CONSTRAINT IF EXISTS variants_model_name_fkey;

-- Step 3: Trigger for variants table (Handles New Models + SKU Auto-Update)
CREATE OR REPLACE FUNCTION handle_variant_sku_upsert()
RETURNS TRIGGER AS $$
BEGIN
    -- A. If the model does not exist in "models", automatically create it!
    IF NOT EXISTS (SELECT 1 FROM models WHERE model_name = NEW.model_name) THEN
        INSERT INTO models (
            model_name,
            category,
            style,
            hero_image,
            tag,
            product_url,
            product_link,
            length,
            width,
            height,
            is_active,
            updated_at
        )
        VALUES (
            NEW.model_name,
            CASE 
                WHEN LOWER(NEW.variant) IN ('single', 'queen', 'king', 'double') 
                     OR LOWER(NEW.model_name) LIKE '%bed%' 
                THEN 'bed' 
                ELSE 'sofa' 
            END,
            'Modern Minimalist',
            NEW.image_url,
            'Best Seller',
            COALESCE(NEW.product_url, NEW.product_link),
            COALESCE(NEW.product_link, NEW.product_url),
            NEW.length,
            NEW.width,
            NEW.height,
            TRUE,
            NOW()
        )
        ON CONFLICT (model_name) DO NOTHING;
    ELSE
        -- If model already exists, keep its hero image, dimensions, and URLs up to date
        UPDATE models
        SET
            hero_image   = COALESCE(models.hero_image, NEW.image_url),
            product_url  = COALESCE(NEW.product_url, NEW.product_link, models.product_url),
            product_link = COALESCE(NEW.product_link, NEW.product_url, models.product_link),
            length       = COALESCE(NEW.length, models.length),
            width        = COALESCE(NEW.width, models.width),
            height       = COALESCE(NEW.height, models.height),
            updated_at   = NOW()
        WHERE model_name = NEW.model_name;
    END IF;

    -- B. If the SKU already exists in "variants", update it with the latest data
    IF EXISTS (SELECT 1 FROM variants WHERE sku = NEW.sku) THEN
        UPDATE variants
        SET
            model_name       = COALESCE(NEW.model_name, variants.model_name),
            variant          = COALESCE(NEW.variant, variants.variant),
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
            variant_category = COALESCE(NEW.variant_category, variants.variant_category),
            is_available     = COALESCE(NEW.is_available, variants.is_available),
            updated_at       = NOW()
        WHERE sku = NEW.sku;

        -- Return NULL to cancel the INSERT so no primary key / unique violation occurs
        RETURN NULL;
    END IF;

    -- C. SKU is brand new, proceed with normal INSERT
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach trigger to variants
DROP TRIGGER IF EXISTS trg_variant_sku_upsert ON variants;
CREATE TRIGGER trg_variant_sku_upsert
BEFORE INSERT ON variants
FOR EACH ROW
EXECUTE FUNCTION handle_variant_sku_upsert();

-- Step 4: Trigger for models table (Matching on 'model_name')
CREATE OR REPLACE FUNCTION handle_model_name_upsert()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM models WHERE model_name = NEW.model_name) THEN
        UPDATE models
        SET
            category     = COALESCE(NEW.category, models.category),
            style        = COALESCE(NEW.style, models.style),
            description  = COALESCE(NEW.description, models.description),
            hero_image   = COALESCE(NEW.hero_image, models.hero_image),
            tag          = COALESCE(NEW.tag, models.tag),
            product_url  = COALESCE(NEW.product_url, models.product_url),
            product_link = COALESCE(NEW.product_link, models.product_link),
            length       = COALESCE(NEW.length, models.length),
            width        = COALESCE(NEW.width, models.width),
            height       = COALESCE(NEW.height, models.height),
            sort_order   = COALESCE(NEW.sort_order, models.sort_order),
            is_active    = COALESCE(NEW.is_active, models.is_active),
            updated_at   = NOW()
        WHERE model_name = NEW.model_name;

        RETURN NULL;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach trigger to models
DROP TRIGGER IF EXISTS trg_model_name_upsert ON models;
CREATE TRIGGER trg_model_name_upsert
BEFORE INSERT ON models
FOR EACH ROW
EXECUTE FUNCTION handle_model_name_upsert();
