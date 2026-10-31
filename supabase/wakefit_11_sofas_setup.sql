-- ===================================================================
-- WAKEFIT 11 SOFAS SETUP (CLEARS ALL OLD DATA & LEAVES ONLY 2 SHEETS)
-- ===================================================================
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- This DROPS all old sample data and sets up your exact 11 Sofa Models:
--   1. Tuvalu
--   2. Lille
--   3. Mirabel
--   4. Samos
--   5. Curacao
--   6. Naxos
--   7. Lumara
--   8. Ovelo
--   9. Todi
--  10. Barcelona Plus
--  11. Talini
-- ===================================================================

-- Step 1: Drop all old legacy tables and clear old data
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

-- Step 2: Create Sheet 1: "models" (11 Wakefit Sofa Models)
CREATE TABLE models (
    model_name VARCHAR(100) PRIMARY KEY,              -- 'Tuvalu', 'Lille', 'Mirabel', etc.
    category VARCHAR(50) NOT NULL DEFAULT 'sofa',     -- 'sofa'
    style VARCHAR(100) NOT NULL,                      -- 'Modern Minimalist', 'Contemporary', etc.
    description TEXT,                                 -- Product description
    hero_image TEXT NOT NULL,                         -- Main studio display image
    tag VARCHAR(50) DEFAULT 'Popular',                -- 'Best Seller', 'Trend', 'New'
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 3: Create Sheet 2: "variants" (Master sheet for SKUs, variants, fabrics, colors, prices & images)
CREATE TABLE variants (
    sku VARCHAR(100) PRIMARY KEY,                     -- e.g. 'WF-TUV-3S-BOU-OAT'
    model_name VARCHAR(100) NOT NULL REFERENCES models(model_name) ON UPDATE CASCADE ON DELETE CASCADE,
    variant VARCHAR(100) NOT NULL,                    -- '1 Seater', '2 Seater', '3 Seater', 'Left Sectional', 'Right Sectional', 'Corner'
    fabric VARCHAR(100) NOT NULL,                     -- 'Textured Bouclé', 'Royal Velvet', 'Breathe Linen', etc.
    color VARCHAR(100) NOT NULL,                      -- 'Oatmeal Cream', 'Sage Green', 'Midnight Charcoal', etc.
    color_hex VARCHAR(20) DEFAULT '#999999',         -- '#e4ded5', '#768571' (displays as clickable color dot)
    price DECIMAL(10, 2) NOT NULL,                    -- Selling price in INR
    mrp DECIMAL(10, 2),                               -- MRP in INR
    image_url TEXT NOT NULL,                          -- Reference photo used by website and AI visualizer
    gallery_images TEXT DEFAULT '',                   -- Extra photos (comma-separated URLs)
    swatch_image TEXT DEFAULT '',                     -- Fabric swatch close-up photo
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 4: Row Level Security (Allows your website to read products)
ALTER TABLE models ENABLE ROW LEVEL SECURITY;
ALTER TABLE variants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on models" ON models;
CREATE POLICY "Allow public read on models" ON models FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Allow public read on variants" ON variants;
CREATE POLICY "Allow public read on variants" ON variants FOR SELECT USING (is_available = true);


-- ===================================================================
-- INSERT THE 11 WAKEFIT SOFA MODELS (SHEET 1: "models")
-- ===================================================================

INSERT INTO models (model_name, category, style, description, hero_image, tag, sort_order) VALUES
('Tuvalu', 'sofa', 'Contemporary Comfort', 'Plush, deep-seated silhouette with tailored backrests and premium high-resilience foam cushioning.', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', 'Best Seller', 1),
('Lille', 'sofa', 'Scandinavian Minimalist', 'Clean Nordic architectural lines, tapered solid wood legs, and breathable structured upholstery.', 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', 'Popular', 2),
('Mirabel', 'sofa', 'Modern Elegant', 'Refined shelter silhouette with supportive lumber cushions and handcrafted seam details.', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', 'Trend', 3),
('Samos', 'sofa', 'Compact Versatile', 'Ergonomic proportioned silhouette perfect for versatile urban living rooms without compromising lounging depth.', 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80', 'Compact', 4),
('Curacao', 'sofa', 'Organic Modern', 'Soft flowing contours with relaxed proportions, deep seats, and wrap-around cushioned comfort.', 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80', 'Architectural', 5),
('Naxos', 'sofa', 'European Low-Profile', 'Low-slung architectural profile with expansive chaise options and modern European living styling.', 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', 'Modern', 6),
('Lumara', 'sofa', 'Plush Cloud Lounge', 'Supreme comfort with multi-layered down-like padding, broad track arms, and cloud-soft feel.', 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80', 'Luxury', 7),
('Ovelo', 'sofa', 'Sculptural Curved', 'Striking curved arc silhouette that serves as a commanding centerpiece for contemporary spaces.', 'https://images.unsplash.com/photo-1550581190-9c1c48d21d6c?auto=format&fit=crop&w=1000&q=80', 'Statement', 8),
('Todi', 'sofa', 'Urban Tailored', 'Crisp geometric contours with sturdy internal hardwood framing and clean, modern piping lines.', 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1000&q=80', 'Urban', 9),
('Barcelona Plus', 'sofa', 'Classic Lounger', 'High-back ergonomic support with expansive armrests and heavy-duty, daily-use durability.', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', 'Heritage', 10),
('Talini', 'sofa', 'Mid-Century Poise', 'Tailored retro-modern silhouette with button-accented cushions and slender architectural profile.', 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1000&q=80', 'Retro Modern', 11);


-- ===================================================================
-- STARTER VARIANTS (SHEET 2: "variants")
-- (You can edit, replace, or add more rows in Supabase Table Editor anytime)
-- ===================================================================

INSERT INTO variants (sku, model_name, variant, fabric, color, color_hex, price, mrp, image_url, gallery_images, swatch_image) VALUES
-- 1. Tuvalu
('WF-TUV-3S-BOU-OAT', 'Tuvalu', '3 Seater', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 24999, 32999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-TUV-2S-BOU-OAT', 'Tuvalu', '2 Seater', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 19999, 26999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-TUV-3S-VEL-GRN', 'Tuvalu', '3 Seater', 'Royal Velvet', 'Forest Sage', '#768571', 26999, 35999, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-TUV-LSEC-BOU-OAT', 'Tuvalu', 'Left Sectional', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 38999, 49999, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 2. Lille
('WF-LIL-3S-LIN-NAT', 'Lille', '3 Seater', 'Breathe Flax Linen', 'Natural Flax', '#d7cfc5', 22999, 29999, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-LIL-2S-LIN-NAT', 'Lille', '2 Seater', 'Breathe Flax Linen', 'Natural Flax', '#d7cfc5', 17999, 23999, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-LIL-3S-LIN-SLT', 'Lille', '3 Seater', 'Breathe Flax Linen', 'Slate Grey', '#4a5568', 22999, 29999, 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 3. Mirabel
('WF-MIR-3S-VEL-NVY', 'Mirabel', '3 Seater', 'Royal Velvet', 'Midnight Navy', '#2c3e50', 27999, 36999, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-MIR-3S-VEL-IVR', 'Mirabel', '3 Seater', 'Royal Velvet', 'Warm Ivory', '#f4f1ea', 27999, 36999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 4. Samos
('WF-SAM-3S-WEV-GRY', 'Samos', '3 Seater', 'Resilient Weave', 'Smoke Grey', '#8a8d91', 19999, 25999, 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-SAM-2S-WEV-GRY', 'Samos', '2 Seater', 'Resilient Weave', 'Smoke Grey', '#8a8d91', 15999, 20999, 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 5. Curacao
('WF-CUR-3S-CHN-AMB', 'Curacao', '3 Seater', 'Chenille Weave', 'Cognac Amber', '#b57946', 31999, 41999, 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-CUR-CRN-CHN-AMB', 'Curacao', 'Corner', 'Chenille Weave', 'Cognac Amber', '#b57946', 44999, 57999, 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 6. Naxos
('WF-NAX-LSEC-BOU-OAT', 'Naxos', 'Left Sectional', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 36999, 47999, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', '', ''),
('WF-NAX-RSEC-BOU-OAT', 'Naxos', 'Right Sectional', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 36999, 47999, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 7. Lumara
('WF-LUM-3S-BOU-WHT', 'Lumara', '3 Seater', 'Plush Cloud Bouclé', 'Pure White', '#fafafa', 29999, 39999, 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 8. Ovelo
('WF-OVE-3S-CHN-IVR', 'Ovelo', '3 Seater', 'Fine Texture Chenille', 'Warm Ivory', '#ece8e1', 34999, 45999, 'https://images.unsplash.com/photo-1550581190-9c1c48d21d6c?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 9. Todi
('WF-TOD-3S-LTH-TAN', 'Todi', '3 Seater', 'Matte Tan Leatherette', 'Cognac Tan', '#9c6f44', 28999, 37999, 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 10. Barcelona Plus
('WF-BAR-3S-LTH-COG', 'Barcelona Plus', '3 Seater', 'Classic Leatherette', 'Vintage Cognac', '#8d4d29', 32999, 42999, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', '', ''),

-- 11. Talini
('WF-TAL-3S-LIN-FLX', 'Talini', '3 Seater', 'Woven Bamboo Linen', 'Natural Flax', '#d7cfc5', 23999, 31999, 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1000&q=80', '', '')
ON CONFLICT (sku) DO NOTHING;

