-- ===================================================================
-- WAKEFIT FURNITURE CATALOG SCHEMA (SUPABASE POSTGRESQL FREE TIER)
-- Run this in your Supabase Project: SQL Editor -> New Query -> Run
-- ===================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Categories Table (sofas, beds, recliners, etc.)
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    sort_order INT DEFAULT 0
);

-- 2. Base Products (Models)
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(80) PRIMARY KEY,                    -- e.g. 'wakefit-solace'
    category_id VARCHAR(50) REFERENCES categories(id) ON DELETE RESTRICT,
    name VARCHAR(150) NOT NULL,
    style VARCHAR(100) NOT NULL,                   -- e.g. 'Modern Minimalist', 'Japandi'
    description TEXT,
    base_price DECIMAL(10, 2) NOT NULL,
    tag VARCHAR(50),                               -- 'Best Seller', 'Trend', 'Eco-Crafted'
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Dynamic Product Options (e.g. Seating, Fabric, Color)
CREATE TABLE IF NOT EXISTS product_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id VARCHAR(80) REFERENCES products(id) ON DELETE CASCADE,
    name VARCHAR(60) NOT NULL,                     -- 'Seating', 'Size', 'Fabric', 'Color'
    display_type VARCHAR(30) DEFAULT 'pills',      -- 'pills', 'color_swatch', 'dropdown'
    position INT DEFAULT 0,
    CONSTRAINT uq_product_option UNIQUE (product_id, name)
);

-- 4. Option Values (Choices for each option)
CREATE TABLE IF NOT EXISTS product_option_values (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    option_id UUID REFERENCES product_options(id) ON DELETE CASCADE,
    label VARCHAR(100) NOT NULL,                   -- '3-Seater', 'Alpine Bouclé', 'Forest Sage'
    value_code VARCHAR(60) NOT NULL,               -- '3s', 'boucle', 'sage-green'
    metadata JSONB DEFAULT '{}',                  -- e.g. '{"hex": "#768571", "swatchUrl": "..."}'
    sort_order INT DEFAULT 0
);

-- 5. Concrete Product SKUs (Sellable Variants with dynamic JSONB attributes)
CREATE TABLE IF NOT EXISTS product_variants (
    sku VARCHAR(80) PRIMARY KEY,                   -- e.g. 'WF-SOL-3S-BOU-OAT'
    product_id VARCHAR(80) REFERENCES products(id) ON DELETE CASCADE,
    attributes JSONB NOT NULL,                     -- {"seating": "3s", "fabric": "boucle", "color": "oatmeal"}
    price DECIMAL(10, 2) NOT NULL,
    mrp DECIMAL(10, 2),
    stock_quantity INT DEFAULT 10,
    is_available BOOLEAN DEFAULT TRUE,
    dimensions VARCHAR(100),
    cutout_image_url TEXT NOT NULL,                -- Studio isolated image used by Visualizer
    ai_prompt_tag TEXT NOT NULL,                   -- Exact descriptive tag fed to OpenAI
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for lightning fast lookups
CREATE INDEX IF NOT EXISTS idx_variants_attributes_gin ON product_variants USING gin(attributes);
CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id, is_active);

-- Enable Row Level Security (RLS)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_option_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

-- Public Read Policies (Allows your web visualizer to read products without authentication)
DROP POLICY IF EXISTS "Public can view categories" ON categories;
CREATE POLICY "Public can view categories" ON categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can view active products" ON products;
CREATE POLICY "Public can view active products" ON products FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public can view options" ON product_options;
CREATE POLICY "Public can view options" ON product_options FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can view option values" ON product_option_values;
CREATE POLICY "Public can view option values" ON product_option_values FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can view variants" ON product_variants;
CREATE POLICY "Public can view variants" ON product_variants FOR SELECT USING (is_available = true);


-- ===================================================================
-- SEED DATA: 8 SOFAS & 5 BEDS WITH MULTI-TIER VARIANTS
-- ===================================================================

-- Categories
INSERT INTO categories (id, name, description, sort_order) VALUES
('sofa', 'Sofas & Sectionals', 'Curated architectural living room sofas, sectionals and settees', 1),
('bed', 'Beds & Platforms', 'Designer platform, hydraulic storage and upholstered beds', 2)
ON CONFLICT (id) DO NOTHING;

-- Products (8 Sofas)
INSERT INTO products (id, category_id, name, style, description, base_price, tag) VALUES
('sofa-solace', 'sofa', 'Wakefit Solace Minimalist Lounge', 'Modern Minimalist', 'Low-profile architectural silhouette with deep, down-blend cushions and expansive relaxation space.', 18999, 'Best Seller'),
('sofa-napper', 'sofa', 'Wakefit Napper Modular Sectional', 'Contemporary Living', 'Interlocking modular units allowing flexible L-shape, U-shape or extended straight setups.', 24999, 'Popular'),
('sofa-athena', 'sofa', 'Wakefit Athena Classic Chesterfield', 'Mid-Century Modern', 'Deep button tufting with high shelter rolled arms and tailored piping craftsmanship.', 28999, 'Heritage'),
('sofa-kyoto', 'sofa', 'Wakefit Kyoto Low-Platform Sofa', 'Japandi Zen', 'Solid white-oak undercarriage with continuous tatami-inspired cushions and ergonomic backrests.', 21999, 'Eco-Crafted'),
('sofa-manhattan', 'sofa', 'Wakefit Manhattan Atelier Leatherette', 'Urban Industrial', 'Hand-burnished leatherette finish with slim architectural blackened metal stiletto legs.', 31999, 'Premium'),
('sofa-stockholm', 'sofa', 'Wakefit Stockholm Cloud Bouclé', 'Scandinavian Warmth', 'Soft rounded pillowy edges wrapped in heavy wool-blend bouclé fleece with hidden recessed glides.', 26999, 'Trend'),
('sofa-milan', 'sofa', 'Wakefit Milan Organic Curved Sofa', 'Contemporary Italian', 'Fluid sculptured arc silhouette that commands attention as a central living room anchor.', 34999, 'Architectural'),
('sofa-horizon', 'sofa', 'Wakefit Horizon Chaise Sectional', 'Modern Comfort', 'Deep lounging chaise with multi-density foam layers and reversible cushion orientation.', 29999, 'Spacious')
ON CONFLICT (id) DO NOTHING;

-- Products (5 Beds)
INSERT INTO products (id, category_id, name, style, description, base_price, tag) VALUES
('bed-aurora', 'bed', 'Wakefit Aurora Nordic Platform Bed', 'Scandinavian Zen', 'Low-profile solid hardwood platform with floating side ledges and integrated headboard posture slats.', 19999, 'Best Seller'),
('bed-milan', 'bed', 'Wakefit Milan Bouclé Wingback Bed', 'Modern Luxury', 'Statement tall upholstered wingback headboard with gentle organic curves and recessed platform base.', 27999, 'Trend'),
('bed-manhattan', 'bed', 'Wakefit Manhattan Channel Leather Bed', 'Mid-Century Atelier', 'Vertical channel-tufted headboard upholstered in durable saddle leatherette with slender bronze frame.', 32999, 'Heritage'),
('bed-havana', 'bed', 'Wakefit Havana Hydraulic Storage Bed', 'Contemporary Functional', 'Pneumatic German gas-lift mechanism revealing cavernous under-mattress storage without sacrificing elegance.', 26999, 'Smart Living'),
('bed-kyoto', 'bed', 'Wakefit Kyoto Tatami Platform Bed', 'Japandi Minimalist', 'Ultra-low minimalist platform bed with extended perimeter ledges crafted from natural grain wood.', 23999, 'Eco-Crafted')
ON CONFLICT (id) DO NOTHING;

-- Sample Variants for Wakefit Solace
INSERT INTO product_variants (sku, product_id, attributes, price, mrp, dimensions, cutout_image_url, ai_prompt_tag) VALUES
('WF-SOL-3S-BOU-OAT', 'sofa-solace', '{"seating": "3-Seater", "fabric": "Textured Bouclé", "color": "Oatmeal Cream"}', 24999, 32999, '88" W x 38" D x 29" H', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', 'Wakefit Solace 3-seater sofa in Oatmeal Cream textured bouclé fabric'),
('WF-SOL-3S-VEL-SAGE', 'sofa-solace', '{"seating": "3-Seater", "fabric": "Royal Velvet", "color": "Sage Green"}', 26999, 34999, '88" W x 38" D x 29" H', 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', 'Wakefit Solace 3-seater sofa in Sage Green royal velvet fabric'),
('WF-SOL-LSEC-BOU-OAT', 'sofa-solace', '{"seating": "L-Shape Sectional", "fabric": "Textured Bouclé", "color": "Oatmeal Cream"}', 36999, 45999, '112" W x 68" D x 29" H', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', 'Wakefit Solace L-shape sectional sofa in Oatmeal Cream textured bouclé fabric')
ON CONFLICT (sku) DO NOTHING;

