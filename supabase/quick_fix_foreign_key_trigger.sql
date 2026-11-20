-- ===================================================================
-- WAKEFIT SUPABASE QUICK FIX: Drop FK Constraint + Auto-Create Models Trigger
-- ===================================================================
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- After running this 1 time, you can upload ANY CSV file into the "variants" table
-- without EVER getting "violates foreign key constraint variants_model_name_fkey"!
-- If you upload existing SKUs, it will automatically UPDATE them with the latest data!
-- ===================================================================

-- 1. Ensure all columns exist
ALTER TABLE variants ADD COLUMN IF NOT EXISTS variant_category VARCHAR(50);
ALTER TABLE variants ADD COLUMN IF NOT EXISTS product_url TEXT;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS product_link TEXT;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS length VARCHAR(50);
ALTER TABLE variants ADD COLUMN IF NOT EXISTS width VARCHAR(50);
ALTER TABLE variants ADD COLUMN IF NOT EXISTS height VARCHAR(50);
ALTER TABLE variants ADD COLUMN IF NOT EXISTS gallery_images TEXT;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS swatch_image TEXT;
ALTER TABLE variants ADD COLUMN IF NOT EXISTS mrp DECIMAL(10, 2);

-- 2. Drop the restrictive foreign key constraint permanently
ALTER TABLE variants DROP CONSTRAINT IF EXISTS variants_model_name_fkey;

-- 3. Create the Smart Trigger (Auto-creates missing Models + Updates existing SKUs)
CREATE OR REPLACE FUNCTION handle_variant_import()
RETURNS TRIGGER AS $$
BEGIN
    -- Auto-create parent model in "models" table if it does not exist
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
            is_active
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
            TRUE
        )
        ON CONFLICT (model_name) DO NOTHING;
    END IF;

    -- If the SKU already exists, update the existing row with new data
    -- and return NULL to cancel duplicate insert error
    IF EXISTS (SELECT 1 FROM variants WHERE sku = NEW.sku) THEN
        UPDATE variants
        SET
            model_name = NEW.model_name,
            variant = NEW.variant,
            fabric = NEW.fabric,
            color = NEW.color,
            color_hex = NEW.color_hex,
            price = NEW.price,
            mrp = NEW.mrp,
            image_url = NEW.image_url,
            gallery_images = COALESCE(NEW.gallery_images, variants.gallery_images),
            swatch_image = COALESCE(NEW.swatch_image, variants.swatch_image),
            product_url = COALESCE(NEW.product_url, variants.product_url),
            product_link = COALESCE(NEW.product_link, variants.product_link),
            length = COALESCE(NEW.length, variants.length),
            width = COALESCE(NEW.width, variants.width),
            height = COALESCE(NEW.height, variants.height),
            variant_category = COALESCE(NEW.variant_category, variants.variant_category),
            is_available = COALESCE(NEW.is_available, variants.is_available),
            created_at = NOW()
        WHERE sku = NEW.sku;
        RETURN NULL;
    END IF;

    -- If SKU is new, proceed with normal insert
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_handle_variant_import ON variants;
CREATE TRIGGER trg_handle_variant_import
BEFORE INSERT ON variants
FOR EACH ROW
EXECUTE FUNCTION handle_variant_import();
