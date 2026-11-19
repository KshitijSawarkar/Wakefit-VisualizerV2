-- ===================================================================
-- WAKEFIT 2-SHEET SETUP (CLEAN & SIMPLE)
-- ===================================================================
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- This removes ALL 6 old tables and leaves ONLY TWO CLEAN SHEETS:
--   1. "models"   -> Group your sofas & beds by Model Name (Athena, Solace, Napper, etc.)
--   2. "variants" -> Master sheet for SKUs, seating variants, fabrics, colors, prices & images
-- ===================================================================

-- Step 1: Remove all old legacy tables
DROP TABLE IF EXISTS product_option_values CASCADE;
DROP TABLE IF EXISTS product_options CASCADE;
DROP TABLE IF EXISTS product_variants CASCADE;
DROP TABLE IF EXISTS sku_images CASCADE;
DROP TABLE IF EXISTS product_assets CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS catalog CASCADE;
DROP TABLE IF EXISTS variants CASCADE;
DROP TABLE IF EXISTS models CASCADE;

-- Step 2: Create Sheet 1: "models" (Group models like Athena, Solace)
CREATE TABLE models (
    model_name VARCHAR(100) PRIMARY KEY,              -- 'Athena', 'Solace', 'Napper'
    category VARCHAR(50) NOT NULL DEFAULT 'sofa',     -- 'sofa' or 'bed'
    style VARCHAR(100) NOT NULL,                      -- 'Chesterfield', 'Modern Minimalist', 'Japandi'
    description TEXT,                                 -- Description of the model
    hero_image TEXT NOT NULL,                         -- Main studio display image
    tag VARCHAR(50) DEFAULT 'Best Seller',            -- 'Best Seller', 'Trend', 'Heritage'
    product_url TEXT,                                 -- Link to product page on Wakefit.co
    product_link TEXT,                                -- Link to product page on Wakefit.co
    length VARCHAR(50),                               -- e.g. '88 in' or '223 cm'
    width VARCHAR(50),                                -- e.g. '38 in' or '96 cm'
    height VARCHAR(50),                               -- e.g. '29 in' or '73 cm'
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 3: Create Sheet 2: "variants" (Master sheet with SKUs, variants, fabrics, colors, prices & images)
CREATE TABLE variants (
    sku VARCHAR(100) PRIMARY KEY,                     -- e.g. 'WF-ATH-3S-LTH-COG'
    model_name VARCHAR(100) NOT NULL REFERENCES models(model_name) ON UPDATE CASCADE ON DELETE CASCADE,
    variant VARCHAR(100) NOT NULL,                    -- '1 Seater', '2 Seater', '3 Seater', 'Left Sectional', 'Right Sectional', 'Corner', 'Queen', 'King'
    fabric VARCHAR(100) NOT NULL,                     -- 'Italian Leatherette', 'Textured Bouclé', 'Royal Velvet'
    color VARCHAR(100) NOT NULL,                      -- 'Cognac Brown', 'Oatmeal Cream', 'Sage Green'
    color_hex VARCHAR(20) DEFAULT '#999999',         -- '#8d4d29', '#e4ded5' (renders the color circle dot)
    price DECIMAL(10, 2) NOT NULL,                    -- 34999
    mrp DECIMAL(10, 2),                               -- 44999
    image_url TEXT NOT NULL,                          -- Main cutout image (used by website & visualizer)
    gallery_images TEXT,                              -- Additional image URLs (comma-separated)
    swatch_image TEXT,                                -- Close-up fabric texture image URL
    product_url TEXT,                                 -- Link to product page on Wakefit.co
    product_link TEXT,                                -- Link to product page on Wakefit.co
    length VARCHAR(50),                               -- e.g. '88 in' or '223 cm'
    width VARCHAR(50),                                -- e.g. '38 in' or '96 cm'
    height VARCHAR(50),                               -- e.g. '29 in' or '73 cm'
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 4: Allow public viewing on your website
ALTER TABLE models ENABLE ROW LEVEL SECURITY;
ALTER TABLE variants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on models" ON models;
CREATE POLICY "Allow public read on models" ON models FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Allow public read on variants" ON variants;
CREATE POLICY "Allow public read on variants" ON variants FOR SELECT USING (is_available = true);

-- Step 5: Automatic Upsert on duplicate SKU (updates with newest data)
CREATE OR REPLACE FUNCTION handle_variant_sku_upsert()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM variants WHERE sku = NEW.sku) THEN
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
            is_available   = COALESCE(NEW.is_available, variants.is_available)
        WHERE sku = NEW.sku;
        RETURN NULL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_variant_sku_upsert ON variants;
CREATE TRIGGER trg_variant_sku_upsert
BEFORE INSERT ON variants
FOR EACH ROW
EXECUTE FUNCTION handle_variant_sku_upsert();


-- ===================================================================
-- SEED DATA: 8 SOFAS & 5 BEDS
-- ===================================================================

-- 1. Insert Models (Sheet 1)
INSERT INTO models (model_name, category, style, description, hero_image, tag, sort_order) VALUES
('Athena', 'sofa', 'Classic Chesterfield', 'Deep diamond button tufting with high shelter rolled arms and tailored piping.', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', 'Heritage', 1),
('Solace', 'sofa', 'Modern Minimalist', 'Low-profile architectural silhouette with deep, down-blend cushions and expansive relaxation space.', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', 'Best Seller', 2),
('Napper', 'sofa', 'Contemporary Modular', 'Interlocking modular units allowing flexible L-shape, U-shape or straight layouts.', 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80', 'Popular', 3),
('Kyoto', 'sofa', 'Japandi Zen', 'Solid white-oak undercarriage with continuous tatami-inspired cushions and ergonomic backrests.', 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', 'Eco-Crafted', 4),
('Manhattan', 'sofa', 'Urban Industrial', 'Hand-burnished leatherette finish with slim architectural blackened metal stiletto legs.', 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1000&q=80', 'Premium', 5),
('Stockholm', 'sofa', 'Scandinavian Warmth', 'Soft rounded pillowy edges wrapped in heavy wool-blend bouclé fleece with hidden recessed glides.', 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80', 'Trend', 6),
('Milan', 'sofa', 'Contemporary Italian', 'Fluid sculptured arc silhouette that commands attention as a central living room anchor.', 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80', 'Architectural', 7),
('Horizon', 'sofa', 'Modern Comfort', 'Deep lounging chaise with multi-density foam layers and reversible cushion orientation.', 'https://images.unsplash.com/photo-1550581190-9c1c48d21d6c?auto=format&fit=crop&w=1000&q=80', 'Spacious', 8),

-- Beds
('Aurora Bed', 'bed', 'Scandinavian Platform', 'Solid hardwood platform bed with floating side ledges and integrated posture slats.', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80', 'Best Seller', 9),
('Milan Bed', 'bed', 'Modern Luxury', 'Statement tall upholstered wingback headboard with gentle organic curves and recessed base.', 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef7?auto=format&fit=crop&w=1000&q=80', 'Trend', 10),
('Manhattan Bed', 'bed', 'Mid-Century Atelier', 'Vertical channel-tufted headboard upholstered in durable saddle leatherette with bronze frame.', 'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=1000&q=80', 'Heritage', 11),
('Havana Bed', 'bed', 'Hydraulic Storage', 'Pneumatic German gas-lift mechanism revealing cavernous under-mattress storage.', 'https://images.unsplash.com/photo-1582582621959-48d27397dc69?auto=format&fit=crop&w=1000&q=80', 'Smart Living', 12),
('Kyoto Bed', 'bed', 'Japandi Minimalist', 'Ultra-low minimalist platform bed with extended perimeter ledges crafted from natural wood.', 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80', 'Eco-Crafted', 13)
ON CONFLICT (model_name) DO UPDATE SET hero_image = EXCLUDED.hero_image, description = EXCLUDED.description;


-- 2. Insert Variants (Sheet 2)
INSERT INTO variants (sku, model_name, variant, fabric, color, color_hex, price, mrp, image_url, gallery_images, swatch_image) VALUES
-- Athena Variants (1 Seater, 2 Seater, 3 Seater, Corner)
('WF-ATH-1S-LTH-COG', 'Athena', '1 Seater', 'Italian Leatherette', 'Cognac Brown', '#8d4d29', 17999, 22999, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-ATH-2S-LTH-COG', 'Athena', '2 Seater', 'Italian Leatherette', 'Cognac Brown', '#8d4d29', 26999, 34999, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-ATH-3S-LTH-COG', 'Athena', '3 Seater', 'Italian Leatherette', 'Cognac Brown', '#8d4d29', 34999, 44999, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-ATH-3S-LTH-BLK', 'Athena', '3 Seater', 'Italian Leatherette', 'Espresso Black', '#2c1e18', 34999, 44999, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-ATH-CRN-LTH-COG', 'Athena', 'Corner', 'Italian Leatherette', 'Cognac Brown', '#8d4d29', 48999, 59999, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', '', ''),

-- Solace Variants (1 Seater, 2 Seater, 3 Seater, Left Sectional, Right Sectional, Corner)
('WF-SOL-1S-BOU-OAT', 'Solace', '1 Seater', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 14999, 19999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-SOL-2S-BOU-OAT', 'Solace', '2 Seater', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 19999, 25999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-SOL-3S-BOU-OAT', 'Solace', '3 Seater', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 24999, 32999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-SOL-3S-VEL-SAGE', 'Solace', '3 Seater', 'Royal Velvet', 'Sage Green', '#768571', 26499, 34999, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-SOL-3S-BOU-CHAR', 'Solace', '3 Seater', 'Textured Bouclé', 'Midnight Charcoal', '#2e2e2e', 24999, 32999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-SOL-LSEC-BOU-OAT', 'Solace', 'Left Sectional', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 38999, 48999, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-SOL-RSEC-BOU-OAT', 'Solace', 'Right Sectional', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 38999, 48999, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-SOL-CRN-BOU-OAT', 'Solace', 'Corner', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 44999, 56999, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', '', ''),

-- Napper Variants
('WF-NAP-3S-LIN-FLAX', 'Napper', '3 Seater', 'Breathe Flax Linen', 'Natural Flax', '#d7cfc5', 26999, 34999, 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-NAP-LSEC-LIN-SLT', 'Napper', 'Left Sectional', 'Breathe Flax Linen', 'Slate Blue', '#4a5568', 34999, 44999, 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80', '', ''),

-- Kyoto Variants
('WF-KYO-2S-LIN-NAT', 'Kyoto', '2 Seater', 'Woven Bamboo Linen', 'Natural Flax', '#d7cfc5', 18999, 24999, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-KYO-3S-LIN-NAT', 'Kyoto', '3 Seater', 'Woven Bamboo Linen', 'Natural Flax', '#d7cfc5', 22999, 29999, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', '', ''),

-- Manhattan Variants
('WF-MAN-3S-LTH-TAN', 'Manhattan', '3 Seater', 'Matte Tan Leatherette', 'Cognac Tan', '#9c6f44', 31499, 39999, 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1000&q=80', '', ''),

-- Stockholm Variants
('WF-STK-3S-BOU-WHT', 'Stockholm', '3 Seater', 'Alpine Bouclé', 'Ivory White', '#f4f1ea', 26999, 35999, 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80', '', ''),

-- Milan Variants
('WF-MIL-CRV-CHN-IVR', 'Milan', '3 Seater', 'Fine Texture Chenille', 'Warm Ivory', '#ece8e1', 36999, 46999, 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80', '', ''),

-- Horizon Variants
('WF-HRZ-CHS-WEV-NVY', 'Horizon', 'Right Sectional', 'Resilient Weave', 'Navy Slate', '#3b4252', 29999, 38999, 'https://images.unsplash.com/photo-1550581190-9c1c48d21d6c?auto=format&fit=crop&w=1000&q=80', '', ''),

-- Beds
('WF-AUR-QUEEN-OAK', 'Aurora Bed', 'Queen', 'Natural Oak Wood', 'Natural Oak', '#c49a6c', 17999, 22999, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-AUR-KING-OAK', 'Aurora Bed', 'King', 'Natural Oak Wood', 'Natural Oak', '#c49a6c', 19999, 25999, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-MIL-KING-BOU-IVR', 'Milan Bed', 'King', 'Heavyweight Bouclé', 'Ivory Bouclé', '#f5f2eb', 28499, 36999, 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef7?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-MAN-KING-LTH-COG', 'Manhattan Bed', 'King', 'Channel Leatherette', 'Cognac Tan', '#7c4b2c', 32999, 41999, 'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-HAV-QUEEN-HYD-GRY', 'Havana Bed', 'Queen', 'Belgian Washed Linen', 'Stone Grey', '#888278', 24999, 31999, 'https://images.unsplash.com/photo-1582582621959-48d27397dc69?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-KYO-KING-WAL-NAT', 'Kyoto Bed', 'King', 'Smoked Walnut Wood', 'Smoked Walnut', '#5a4638', 23999, 30999, 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80', '', '')
ON CONFLICT (sku) DO UPDATE SET price = EXCLUDED.price, image_url = EXCLUDED.image_url;

