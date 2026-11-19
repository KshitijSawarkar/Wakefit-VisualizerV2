-- ===================================================================
-- WAKEFIT SUPABASE DATABASE: AUTOMATIC UPSERT ON EXISTING SKU
-- ===================================================================
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- PURPOSE:
-- When you upload or import data (via Supabase Table Editor CSV import,
-- SQL INSERTs, or scripts), if an SKU already exists in the database,
-- this trigger automatically UPDATES the existing row with the most
-- recent data instead of throwing a "duplicate key violates unique constraint" error.
-- ===================================================================

-- 1. Ensure updated_at timestamp columns exist
ALTER TABLE variants ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE models ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 2. Create the Trigger Function for variants (matching on 'sku')
CREATE OR REPLACE FUNCTION handle_variant_sku_upsert()
RETURNS TRIGGER AS $$
BEGIN
    -- Check if the SKU already exists in the variants table
    IF EXISTS (SELECT 1 FROM variants WHERE sku = NEW.sku) THEN
        -- Update the existing record with the new incoming data
        UPDATE variants
        SET
            model_name     = COALESCE(NEW.model_name, variants.model_name),
            variant        = COALESCE(NEW.variant, variants.variant),
            fabric         = COALESCE(NEW.fabric, variants.fabric),
            color          = COALESCE(NEW.color, variants.color),
            color_hex      = COALESCE(NEW.color_hex, variants.color_hex),
            price          = COALESCE(NEW.price, variants.price),
            mrp            = COALESCE(NEW.mrp, variants.mrp),
            image_url      = COALESCE(NEW.image_url, variants.image_url),
            gallery_images = COALESCE(NEW.gallery_images, variants.gallery_images),
            swatch_image   = COALESCE(NEW.swatch_image, variants.swatch_image),
            product_url    = COALESCE(NEW.product_url, variants.product_url),
            product_link   = COALESCE(NEW.product_link, variants.product_link),
            length         = COALESCE(NEW.length, variants.length),
            width          = COALESCE(NEW.width, variants.width),
            height         = COALESCE(NEW.height, variants.height),
            is_available   = COALESCE(NEW.is_available, variants.is_available),
            updated_at     = NOW()
        WHERE sku = NEW.sku;

        -- Return NULL to cancel the INSERT so no primary key / unique violation occurs
        RETURN NULL;
    END IF;

    -- SKU is new, proceed with normal INSERT
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Attach the trigger to the variants table
DROP TRIGGER IF EXISTS trg_variant_sku_upsert ON variants;
CREATE TRIGGER trg_variant_sku_upsert
BEFORE INSERT ON variants
FOR EACH ROW
EXECUTE FUNCTION handle_variant_sku_upsert();

-- 4. Create the Trigger Function for models (matching on 'model_name')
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

-- 5. Attach the trigger to the models table
DROP TRIGGER IF EXISTS trg_model_name_upsert ON models;
CREATE TRIGGER trg_model_name_upsert
BEFORE INSERT ON models
FOR EACH ROW
EXECUTE FUNCTION handle_model_name_upsert();
