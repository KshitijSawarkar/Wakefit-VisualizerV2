-- ===================================================================
-- WAKEFIT SINGLE-SHEET CATALOG (ULTRA-SIMPLE 1-TABLE SETUP)
-- ===================================================================
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
--
-- After running this, your Supabase Table Editor will have JUST 1 SHEET
-- where you can view, add, or edit any sofa/bed row just like Excel!
-- ===================================================================

DROP TABLE IF EXISTS catalog CASCADE;

CREATE TABLE catalog (
    sku VARCHAR(100) PRIMARY KEY,                    -- e.g. 'WF-SOL-3S-BOU-OAT'
    product_name VARCHAR(150) NOT NULL,              -- e.g. 'Wakefit Solace'
    category VARCHAR(50) NOT NULL DEFAULT 'sofa',   -- 'sofa' or 'bed'
    variant VARCHAR(100) NOT NULL,                  -- '1 Seater', '2 Seater', '3 Seater', 'Left Sectional', 'Right Sectional', 'Corner', 'Queen', 'King'
    fabric VARCHAR(100) NOT NULL,                   -- 'Textured Bouclé', 'Royal Velvet', 'Natural Linen', 'Leatherette'
    color VARCHAR(100) NOT NULL,                    -- 'Oatmeal Cream', 'Sage Green', 'Midnight Charcoal', 'Cognac Tan'
    color_hex VARCHAR(20) DEFAULT '#999999',       -- '#e4ded5', '#768571' (displays as color circle on site)
    price DECIMAL(10, 2) NOT NULL,                  -- Selling price in INR (e.g. 24999)
    mrp DECIMAL(10, 2),                             -- Original MRP in INR (e.g. 32999)
    image_url TEXT NOT NULL,                        -- Reference photo used by website and visualizer
    description TEXT,                               -- Short product summary
    tag VARCHAR(50) DEFAULT 'Best Seller',          -- 'Best Seller', 'Trend', 'Popular'
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable public viewing on your website
ALTER TABLE catalog ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view active catalog items" ON catalog;
CREATE POLICY "Public can view active catalog items" ON catalog FOR SELECT USING (is_active = true);


-- ===================================================================
-- SAMPLE SEED ROWS (8 SOFAS & 5 BEDS READY TO USE)
-- ===================================================================

INSERT INTO catalog (sku, product_name, category, variant, fabric, color, color_hex, price, mrp, image_url, description, tag) VALUES
-- 1. Wakefit Solace
('WF-SOL-1S-BOU-OAT', 'Wakefit Solace', 'sofa', '1 Seater', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 14999, 19999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', 'Architectural low-profile silhouette with deep cushions.', 'Best Seller'),
('WF-SOL-2S-BOU-OAT', 'Wakefit Solace', 'sofa', '2 Seater', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 19999, 25999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', 'Architectural low-profile silhouette with deep cushions.', 'Best Seller'),
('WF-SOL-3S-BOU-OAT', 'Wakefit Solace', 'sofa', '3 Seater', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 24999, 32999, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', 'Architectural low-profile silhouette with deep cushions.', 'Best Seller'),
('WF-SOL-3S-VEL-SAGE', 'Wakefit Solace', 'sofa', '3 Seater', 'Royal Velvet', 'Sage Green', '#768571', 26499, 34999, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', 'Plush high-resilience foam wrapped in royal velvet.', 'Trend'),
('WF-SOL-LSEC-BOU-OAT', 'Wakefit Solace', 'sofa', 'Left Sectional', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 38999, 48999, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', 'Spacious chaise lounger on the left side.', 'Popular'),
('WF-SOL-RSEC-BOU-OAT', 'Wakefit Solace', 'sofa', 'Right Sectional', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 38999, 48999, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', 'Spacious chaise lounger on the right side.', 'Popular'),
('WF-SOL-CRN-BOU-OAT', 'Wakefit Solace', 'sofa', 'Corner', 'Textured Bouclé', 'Oatmeal Cream', '#e4ded5', 44999, 56999, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', 'L-shaped full corner modular layout.', 'Spacious'),

-- 2. Wakefit Napper
('WF-NAP-3S-LIN-FLAX', 'Wakefit Napper', 'sofa', '3 Seater', 'Breathe Flax Linen', 'Natural Flax', '#d7cfc5', 26999, 34999, 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80', 'Interlocking modular units for relaxed lounging.', 'Popular'),
('WF-NAP-LSEC-LIN-SLT', 'Wakefit Napper', 'sofa', 'Left Sectional', 'Breathe Flax Linen', 'Slate Blue', '#4a5568', 34999, 44999, 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80', 'Interlocking modular units for relaxed lounging.', 'Popular'),

-- 3. Wakefit Athena
('WF-ATH-1S-LTH-COG', 'Wakefit Athena', 'sofa', '1 Seater', 'Italian Leatherette', 'Cognac Brown', '#8d4d29', 17999, 22999, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', 'Deep diamond button tufting with shelter rolled arms.', 'Heritage'),
('WF-ATH-3S-LTH-COG', 'Wakefit Athena', 'sofa', '3 Seater', 'Italian Leatherette', 'Cognac Brown', '#8d4d29', 34999, 44999, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', 'Deep diamond button tufting with shelter rolled arms.', 'Heritage'),

-- 4. Wakefit Kyoto
('WF-KYO-2S-LIN-NAT', 'Wakefit Kyoto', 'sofa', '2 Seater', 'Woven Bamboo Linen', 'Natural Flax', '#d7cfc5', 18999, 24999, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', 'Solid white-oak undercarriage with tatami cushions.', 'Eco-Crafted'),
('WF-KYO-3S-LIN-NAT', 'Wakefit Kyoto', 'sofa', '3 Seater', 'Woven Bamboo Linen', 'Natural Flax', '#d7cfc5', 22999, 29999, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', 'Solid white-oak undercarriage with tatami cushions.', 'Eco-Crafted'),

-- 5. Wakefit Manhattan
('WF-MAN-3S-LTH-TAN', 'Wakefit Manhattan', 'sofa', '3 Seater', 'Matte Tan Leatherette', 'Cognac Tan', '#9c6f44', 31499, 39999, 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1000&q=80', 'Slim bronze stiletto legs with tailored bolsters.', 'Premium'),

-- 6. Wakefit Stockholm
('WF-STK-3S-BOU-WHT', 'Wakefit Stockholm', 'sofa', '3 Seater', 'Alpine Bouclé', 'Ivory White', '#f4f1ea', 26999, 35999, 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80', 'Soft rounded edges in heavy wool-blend bouclé.', 'Trend'),

-- 7. Wakefit Milan
('WF-MIL-CRV-CHN-IVR', 'Wakefit Milan', 'sofa', '3 Seater', 'Fine Texture Chenille', 'Warm Ivory', '#ece8e1', 36999, 46999, 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80', 'Sculptural arc silhouette with organic curves.', 'Architectural'),

-- 8. Wakefit Horizon
('WF-HRZ-CHS-WEV-NVY', 'Wakefit Horizon', 'sofa', 'Right Sectional', 'Resilient Weave', 'Navy Slate', '#3b4252', 29999, 38999, 'https://images.unsplash.com/photo-1550581190-9c1c48d21d6c?auto=format&fit=crop&w=1000&q=80', 'Deep lounging chaise with multi-density foam.', 'Spacious'),

-- Beds (5 models)
('WF-AUR-QUEEN-OAK', 'Wakefit Aurora Platform Bed', 'bed', 'Queen', 'Natural Oak Wood', 'Natural Oak', '#c49a6c', 17999, 22999, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80', 'Solid hardwood platform bed with posture slats.', 'Best Seller'),
('WF-AUR-KING-OAK', 'Wakefit Aurora Platform Bed', 'bed', 'King', 'Natural Oak Wood', 'Natural Oak', '#c49a6c', 19999, 25999, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80', 'Solid hardwood platform bed with posture slats.', 'Best Seller'),
('WF-MIL-KING-BOU-IVR', 'Wakefit Milan Wingback Bed', 'bed', 'King', 'Heavyweight Bouclé', 'Ivory Bouclé', '#f5f2eb', 28499, 36999, 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef7?auto=format&fit=crop&w=1000&q=80', 'Tall wingback upholstered headboard with curves.', 'Trend'),
('WF-MAN-KING-LTH-COG', 'Wakefit Manhattan Leather Bed', 'bed', 'King', 'Channel Leatherette', 'Cognac Tan', '#7c4b2c', 32999, 41999, 'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=1000&q=80', 'Vertical channel-tufted headboard with bronze frame.', 'Heritage'),
('WF-HAV-QUEEN-HYD-GRY', 'Wakefit Havana Hydraulic Bed', 'bed', 'Queen', 'Belgian Washed Linen', 'Stone Grey', '#888278', 24999, 31999, 'https://images.unsplash.com/photo-1582582621959-48d27397dc69?auto=format&fit=crop&w=1000&q=80', 'Pneumatic German gas-lift storage mechanism.', 'Smart Living'),
('WF-KYO-KING-WAL-NAT', 'Wakefit Kyoto Tatami Bed', 'bed', 'King', 'Smoked Walnut Wood', 'Smoked Walnut', '#5a4638', 23999, 30999, 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80', 'Ultra-low minimalist platform with natural wood grain.', 'Eco-Crafted');

