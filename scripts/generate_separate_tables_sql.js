const fs = require('fs');
const path = require('path');

const sofaItems = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/sofas_dataset.json'), 'utf8'));
const bedItems = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/beds_dataset.json'), 'utf8'));

const sql = [];

sql.push(`-- =========================================================================`);
sql.push(`-- WAKEFIT FUTURE-OPTIMIZED SEPARATE DATASETS ARCHITECTURE`);
sql.push(`-- Dedicated Tables for Sofas (sofa_models, sofa_variants)`);
sql.push(`-- Dedicated Tables for Beds  (bed_models, bed_variants)`);
sql.push(`-- + Unified Compatibility Views (models, variants) for 100% backward compatibility`);
sql.push(`-- =========================================================================`);
sql.push(`-- Run this in your Supabase SQL Editor:`);
sql.push(`-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new\n`);

sql.push(`-- =========================================================================`);
sql.push(`-- 1. SOFA DATASET TABLES`);
sql.push(`-- =========================================================================`);
sql.push(`CREATE TABLE IF NOT EXISTS sofa_models (`);
sql.push(`    model_name VARCHAR(100) PRIMARY KEY,`);
sql.push(`    style VARCHAR(100) NOT NULL DEFAULT 'Modern Contemporary',`);
sql.push(`    description TEXT,`);
sql.push(`    hero_image TEXT NOT NULL,`);
sql.push(`    tag VARCHAR(50) DEFAULT 'Best Seller',`);
sql.push(`    product_url TEXT,`);
sql.push(`    length VARCHAR(50) DEFAULT '82 in',`);
sql.push(`    width VARCHAR(50) DEFAULT '35 in',`);
sql.push(`    height VARCHAR(50) DEFAULT '32 in',`);
sql.push(`    sort_order INT DEFAULT 0,`);
sql.push(`    is_active BOOLEAN DEFAULT TRUE,`);
sql.push(`    created_at TIMESTAMPTZ DEFAULT NOW(),`);
sql.push(`    updated_at TIMESTAMPTZ DEFAULT NOW()`);
sql.push(`);\n`);

sql.push(`CREATE TABLE IF NOT EXISTS sofa_variants (`);
sql.push(`    sku VARCHAR(100) PRIMARY KEY,`);
sql.push(`    model_name VARCHAR(100) NOT NULL REFERENCES sofa_models(model_name) ON UPDATE CASCADE ON DELETE CASCADE,`);
sql.push(`    variant VARCHAR(100) NOT NULL, -- '1 Seater', '2 Seater', '3 Seater', 'Sectional', 'L-Shape', 'Corner', 'Recliner'`);
sql.push(`    fabric VARCHAR(100) NOT NULL,`);
sql.push(`    color VARCHAR(100) NOT NULL,`);
sql.push(`    color_hex VARCHAR(20) DEFAULT '#333333',`);
sql.push(`    price DECIMAL(10, 2) NOT NULL,`);
sql.push(`    mrp DECIMAL(10, 2),`);
sql.push(`    image_url TEXT NOT NULL,`);
sql.push(`    gallery_images TEXT,`);
sql.push(`    swatch_image TEXT,`);
sql.push(`    product_url TEXT,`);
sql.push(`    length VARCHAR(50) DEFAULT '82 in',`);
sql.push(`    width VARCHAR(50) DEFAULT '35 in',`);
sql.push(`    height VARCHAR(50) DEFAULT '32 in',`);
sql.push(`    is_available BOOLEAN DEFAULT TRUE,`);
sql.push(`    created_at TIMESTAMPTZ DEFAULT NOW(),`);
sql.push(`    updated_at TIMESTAMPTZ DEFAULT NOW()`);
sql.push(`);\n`);

sql.push(`-- Indexes for lightning fast lookups & foreign key performance`);
sql.push(`CREATE INDEX IF NOT EXISTS idx_sofa_variants_model ON sofa_variants(model_name);`);
sql.push(`CREATE INDEX IF NOT EXISTS idx_sofa_variants_price ON sofa_variants(price);`);
sql.push(`CREATE INDEX IF NOT EXISTS idx_sofa_models_order ON sofa_models(sort_order, is_active);\n`);

sql.push(`-- Trigger for sofa_variants (Auto-creates missing sofa_models + Auto-updates existing SKUs)`);
sql.push(`CREATE OR REPLACE FUNCTION handle_sofa_sku_upsert()`);
sql.push(`RETURNS TRIGGER AS $$`);
sql.push(`BEGIN`);
sql.push(`    IF NOT EXISTS (SELECT 1 FROM sofa_models WHERE model_name = NEW.model_name) THEN`);
sql.push(`        INSERT INTO sofa_models (model_name, style, hero_image, tag, product_url, length, width, height, is_active, updated_at)`);
sql.push(`        VALUES (NEW.model_name, 'Modern Contemporary', NEW.image_url, 'Popular', NEW.product_url, NEW.length, NEW.width, NEW.height, TRUE, NOW())`);
sql.push(`        ON CONFLICT (model_name) DO NOTHING;`);
sql.push(`    END IF;`);
sql.push(`    IF EXISTS (SELECT 1 FROM sofa_variants WHERE sku = NEW.sku) THEN`);
sql.push(`        UPDATE sofa_variants SET`);
sql.push(`            model_name   = COALESCE(NEW.model_name, sofa_variants.model_name),`);
sql.push(`            variant      = COALESCE(NEW.variant, sofa_variants.variant),`);
sql.push(`            fabric       = COALESCE(NEW.fabric, sofa_variants.fabric),`);
sql.push(`            color        = COALESCE(NEW.color, sofa_variants.color),`);
sql.push(`            color_hex    = COALESCE(NEW.color_hex, sofa_variants.color_hex),`);
sql.push(`            price        = COALESCE(NEW.price, sofa_variants.price),`);
sql.push(`            mrp          = COALESCE(NEW.mrp, sofa_variants.mrp),`);
sql.push(`            image_url    = COALESCE(NEW.image_url, sofa_variants.image_url),`);
sql.push(`            product_url  = COALESCE(NEW.product_url, sofa_variants.product_url),`);
sql.push(`            length       = COALESCE(NEW.length, sofa_variants.length),`);
sql.push(`            width        = COALESCE(NEW.width, sofa_variants.width),`);
sql.push(`            height       = COALESCE(NEW.height, sofa_variants.height),`);
sql.push(`            is_available = COALESCE(NEW.is_available, sofa_variants.is_available),`);
sql.push(`            updated_at   = NOW()`);
sql.push(`        WHERE sku = NEW.sku;`);
sql.push(`        RETURN NULL;`);
sql.push(`    END IF;`);
sql.push(`    RETURN NEW;`);
sql.push(`END;`);
sql.push(`$$ LANGUAGE plpgsql;`);
sql.push(`DROP TRIGGER IF EXISTS trg_sofa_sku_upsert ON sofa_variants;`);
sql.push(`CREATE TRIGGER trg_sofa_sku_upsert BEFORE INSERT ON sofa_variants FOR EACH ROW EXECUTE FUNCTION handle_sofa_sku_upsert();\n`);

sql.push(`-- =========================================================================`);
sql.push(`-- 2. BED DATASET TABLES`);
sql.push(`-- =========================================================================`);
sql.push(`CREATE TABLE IF NOT EXISTS bed_models (`);
sql.push(`    model_name VARCHAR(100) PRIMARY KEY,`);
sql.push(`    style VARCHAR(100) NOT NULL DEFAULT 'Upholstered Bed',`);
sql.push(`    description TEXT,`);
sql.push(`    hero_image TEXT NOT NULL,`);
sql.push(`    tag VARCHAR(50) DEFAULT 'Bed',`);
sql.push(`    product_url TEXT,`);
sql.push(`    length VARCHAR(50) DEFAULT '85 in',`);
sql.push(`    width VARCHAR(50) DEFAULT '76 in',`);
sql.push(`    height VARCHAR(50) DEFAULT '48 in',`);
sql.push(`    sort_order INT DEFAULT 0,`);
sql.push(`    is_active BOOLEAN DEFAULT TRUE,`);
sql.push(`    created_at TIMESTAMPTZ DEFAULT NOW(),`);
sql.push(`    updated_at TIMESTAMPTZ DEFAULT NOW()`);
sql.push(`);\n`);

sql.push(`CREATE TABLE IF NOT EXISTS bed_variants (`);
sql.push(`    sku VARCHAR(100) PRIMARY KEY,`);
sql.push(`    model_name VARCHAR(100) NOT NULL REFERENCES bed_models(model_name) ON UPDATE CASCADE ON DELETE CASCADE,`);
sql.push(`    variant VARCHAR(100) NOT NULL, -- 'King', 'Queen', 'Single', 'Double'`);
sql.push(`    fabric VARCHAR(100) NOT NULL,`);
sql.push(`    color VARCHAR(100) NOT NULL,`);
sql.push(`    color_hex VARCHAR(20) DEFAULT '#b5875f',`);
sql.push(`    price DECIMAL(10, 2) NOT NULL,`);
sql.push(`    mrp DECIMAL(10, 2),`);
sql.push(`    image_url TEXT NOT NULL,`);
sql.push(`    gallery_images TEXT,`);
sql.push(`    swatch_image TEXT,`);
sql.push(`    product_url TEXT,`);
sql.push(`    length VARCHAR(50) DEFAULT '85 in',`);
sql.push(`    width VARCHAR(50) DEFAULT '76 in',`);
sql.push(`    height VARCHAR(50) DEFAULT '48 in',`);
sql.push(`    is_available BOOLEAN DEFAULT TRUE,`);
sql.push(`    created_at TIMESTAMPTZ DEFAULT NOW(),`);
sql.push(`    updated_at TIMESTAMPTZ DEFAULT NOW()`);
sql.push(`);\n`);

sql.push(`-- Indexes for bed performance`);
sql.push(`CREATE INDEX IF NOT EXISTS idx_bed_variants_model ON bed_variants(model_name);`);
sql.push(`CREATE INDEX IF NOT EXISTS idx_bed_variants_price ON bed_variants(price);`);
sql.push(`CREATE INDEX IF NOT EXISTS idx_bed_models_order ON bed_models(sort_order, is_active);\n`);

sql.push(`-- Trigger for bed_variants (Auto-creates missing bed_models + Auto-updates existing SKUs)`);
sql.push(`CREATE OR REPLACE FUNCTION handle_bed_sku_upsert()`);
sql.push(`RETURNS TRIGGER AS $$`);
sql.push(`BEGIN`);
sql.push(`    IF NOT EXISTS (SELECT 1 FROM bed_models WHERE model_name = NEW.model_name) THEN`);
sql.push(`        INSERT INTO bed_models (model_name, style, hero_image, tag, product_url, length, width, height, is_active, updated_at)`);
sql.push(`        VALUES (NEW.model_name, 'Upholstered Bed', NEW.image_url, 'Bed', NEW.product_url, NEW.length, NEW.width, NEW.height, TRUE, NOW())`);
sql.push(`        ON CONFLICT (model_name) DO NOTHING;`);
sql.push(`    END IF;`);
sql.push(`    IF EXISTS (SELECT 1 FROM bed_variants WHERE sku = NEW.sku) THEN`);
sql.push(`        UPDATE bed_variants SET`);
sql.push(`            model_name   = COALESCE(NEW.model_name, bed_variants.model_name),`);
sql.push(`            variant      = COALESCE(NEW.variant, bed_variants.variant),`);
sql.push(`            fabric       = COALESCE(NEW.fabric, bed_variants.fabric),`);
sql.push(`            color        = COALESCE(NEW.color, bed_variants.color),`);
sql.push(`            color_hex    = COALESCE(NEW.color_hex, bed_variants.color_hex),`);
sql.push(`            price        = COALESCE(NEW.price, bed_variants.price),`);
sql.push(`            mrp          = COALESCE(NEW.mrp, bed_variants.mrp),`);
sql.push(`            image_url    = COALESCE(NEW.image_url, bed_variants.image_url),`);
sql.push(`            product_url  = COALESCE(NEW.product_url, bed_variants.product_url),`);
sql.push(`            length       = COALESCE(NEW.length, bed_variants.length),`);
sql.push(`            width        = COALESCE(NEW.width, bed_variants.width),`);
sql.push(`            height       = COALESCE(NEW.height, bed_variants.height),`);
sql.push(`            is_available = COALESCE(NEW.is_available, bed_variants.is_available),`);
sql.push(`            updated_at   = NOW()`);
sql.push(`        WHERE sku = NEW.sku;`);
sql.push(`        RETURN NULL;`);
sql.push(`    END IF;`);
sql.push(`    RETURN NEW;`);
sql.push(`END;`);
sql.push(`$$ LANGUAGE plpgsql;`);
sql.push(`DROP TRIGGER IF EXISTS trg_bed_sku_upsert ON bed_variants;`);
sql.push(`CREATE TRIGGER trg_bed_sku_upsert BEFORE INSERT ON bed_variants FOR EACH ROW EXECUTE FUNCTION handle_bed_sku_upsert();\n`);

sql.push(`-- =========================================================================`);
sql.push(`-- 3. ROW LEVEL SECURITY (RLS) POLICIES`);
sql.push(`-- =========================================================================`);
sql.push(`ALTER TABLE sofa_models ENABLE ROW LEVEL SECURITY;`);
sql.push(`ALTER TABLE sofa_variants ENABLE ROW LEVEL SECURITY;`);
sql.push(`ALTER TABLE bed_models ENABLE ROW LEVEL SECURITY;`);
sql.push(`ALTER TABLE bed_variants ENABLE ROW LEVEL SECURITY;`);
sql.push(`DROP POLICY IF EXISTS "Public can view sofa_models" ON sofa_models;`);
sql.push(`CREATE POLICY "Public can view sofa_models" ON sofa_models FOR SELECT USING (is_active = true);`);
sql.push(`DROP POLICY IF EXISTS "Public can view sofa_variants" ON sofa_variants;`);
sql.push(`CREATE POLICY "Public can view sofa_variants" ON sofa_variants FOR SELECT USING (is_available = true);`);
sql.push(`DROP POLICY IF EXISTS "Public can view bed_models" ON bed_models;`);
sql.push(`CREATE POLICY "Public can view bed_models" ON bed_models FOR SELECT USING (is_active = true);`);
sql.push(`DROP POLICY IF EXISTS "Public can view bed_variants" ON bed_variants;`);
sql.push(`CREATE POLICY "Public can view bed_variants" ON bed_variants FOR SELECT USING (is_available = true);\n`);

sql.push(`-- =========================================================================`);
sql.push(`-- 4. SEED SOFA DATASET (14 Models, 145 Variants)`);
sql.push(`-- =========================================================================`);
for (let i = 0; i < sofaItems.length; i++) {
  const m = sofaItems[i];
  const name = m.name.replace(/'/g, "''");
  const desc = (m.description || '').replace(/'/g, "''");
  const img = (m.imageUrl || '').replace(/'/g, "''");
  const url = (m.product_url || '').replace(/'/g, "''");
  sql.push(`INSERT INTO sofa_models (model_name, style, description, hero_image, tag, product_url, length, width, height, sort_order, is_active) VALUES ('${name}', '${m.style || 'Modern'}', '${desc}', '${img}', '${m.tag || 'Popular'}', '${url}', '${m.length || '82 in'}', '${m.width || '35 in'}', '${m.height || '32 in'}', ${i+1}, true) ON CONFLICT (model_name) DO UPDATE SET hero_image = EXCLUDED.hero_image, product_url = EXCLUDED.product_url;`);
}

for (const m of sofaItems) {
  const name = m.name.replace(/'/g, "''");
  for (const v of (m.variants || [])) {
    const sku = (v.sku || '').replace(/'/g, "''");
    const attrs = v.attributes || {};
    const variant = (attrs['Variant'] || attrs['Size'] || attrs['Seater'] || 'Standard').replace(/'/g, "''");
    const fabric = (attrs['Fabric'] || m.fabric || 'Fabric').replace(/'/g, "''");
    const color = (attrs['Color'] || 'Standard').replace(/'/g, "''");
    const colorHex = (v.color_hex || m.colors?.[0] || '#333333').replace(/'/g, "''");
    const price = parseInt(String(v.price || 0).replace(/[^0-9]/g, ''), 10) || 0;
    const mrp = parseInt(String(v.mrp || 0).replace(/[^0-9]/g, ''), 10) || Math.round(price * 1.3);
    const img = (v.cutoutImage || m.imageUrl || '').replace(/'/g, "''");
    const url = (v.product_url || m.product_url || '').replace(/'/g, "''");
    sql.push(`INSERT INTO sofa_variants (sku, model_name, variant, fabric, color, color_hex, price, mrp, image_url, product_url, length, width, height, is_available) VALUES ('${sku}', '${name}', '${variant}', '${fabric}', '${color}', '${colorHex}', ${price}, ${mrp}, '${img}', '${url}', '${v.length || m.length || '82 in'}', '${v.width || m.width || '35 in'}', '${v.height || m.height || '32 in'}', true) ON CONFLICT (sku) DO UPDATE SET price = EXCLUDED.price, mrp = EXCLUDED.mrp, image_url = EXCLUDED.image_url;`);
  }
}

sql.push(`\n-- =========================================================================`);
sql.push(`-- 5. SEED BED DATASET (5 Models, 21 Variants)`);
sql.push(`-- =========================================================================`);
for (let i = 0; i < bedItems.length; i++) {
  const m = bedItems[i];
  const name = m.name.replace(/'/g, "''");
  const desc = (m.description || '').replace(/'/g, "''");
  const img = (m.imageUrl || '').replace(/'/g, "''");
  const url = (m.product_url || '').replace(/'/g, "''");
  sql.push(`INSERT INTO bed_models (model_name, style, description, hero_image, tag, product_url, length, width, height, sort_order, is_active) VALUES ('${name}', '${m.style || 'Upholstered Bed'}', '${desc}', '${img}', '${m.tag || 'Bed'}', '${url}', '${m.length || '85 in'}', '${m.width || '76 in'}', '${m.height || '48 in'}', ${i+1}, true) ON CONFLICT (model_name) DO UPDATE SET hero_image = EXCLUDED.hero_image, product_url = EXCLUDED.product_url;`);
}

for (const m of bedItems) {
  const name = m.name.replace(/'/g, "''");
  for (const v of (m.variants || [])) {
    const sku = (v.sku || '').replace(/'/g, "''");
    const attrs = v.attributes || {};
    const variant = (attrs['Size'] || attrs['Variant'] || 'King').replace(/'/g, "''");
    const fabric = (attrs['Fabric'] || m.fabric || 'Fabric').replace(/'/g, "''");
    const color = (attrs['Color'] || 'Standard').replace(/'/g, "''");
    const colorHex = (v.color_hex || m.colors?.[0] || '#b5875f').replace(/'/g, "''");
    const price = parseInt(String(v.price || 0).replace(/[^0-9]/g, ''), 10) || 0;
    const mrp = parseInt(String(v.mrp || 0).replace(/[^0-9]/g, ''), 10) || Math.round(price * 1.3);
    const img = (v.cutoutImage || m.imageUrl || '').replace(/'/g, "''");
    const url = (v.product_url || m.product_url || '').replace(/'/g, "''");
    sql.push(`INSERT INTO bed_variants (sku, model_name, variant, fabric, color, color_hex, price, mrp, image_url, product_url, length, width, height, is_available) VALUES ('${sku}', '${name}', '${variant}', '${fabric}', '${color}', '${colorHex}', ${price}, ${mrp}, '${img}', '${url}', '${v.length || m.length || '85 in'}', '${v.width || m.width || '76 in'}', '${v.height || m.height || '48 in'}', true) ON CONFLICT (sku) DO UPDATE SET price = EXCLUDED.price, mrp = EXCLUDED.mrp, image_url = EXCLUDED.image_url;`);
  }
}

sql.push(`\n-- =========================================================================`);
sql.push(`-- 6. UNIFIED COMPATIBILITY VIEWS (For 100% Backward Compatibility)`);
sql.push(`-- =========================================================================`);
sql.push(`CREATE OR REPLACE VIEW models AS`);
sql.push(`SELECT model_name, 'sofa'::varchar(50) AS category, style, description, hero_image, tag, product_url, NULL::text as product_link, length, width, height, sort_order, is_active, created_at, updated_at FROM sofa_models`);
sql.push(`UNION ALL`);
sql.push(`SELECT model_name, 'bed'::varchar(50) AS category, style, description, hero_image, tag, product_url, NULL::text as product_link, length, width, height, sort_order, is_active, created_at, updated_at FROM bed_models;\n`);

sql.push(`CREATE OR REPLACE VIEW variants AS`);
sql.push(`SELECT sku, model_name, variant, fabric, color, color_hex, price, mrp, image_url, gallery_images, swatch_image, product_url, NULL::text as product_link, length, width, height, is_available, created_at, updated_at FROM sofa_variants`);
sql.push(`UNION ALL`);
sql.push(`SELECT sku, model_name, variant, fabric, color, color_hex, price, mrp, image_url, gallery_images, swatch_image, product_url, NULL::text as product_link, length, width, height, is_available, created_at, updated_at FROM bed_variants;\n`);

const outputPath = path.join(__dirname, '../supabase/separate_sofa_bed_tables.sql');
fs.writeFileSync(outputPath, sql.join('\n'), 'utf8');
console.log('Successfully generated:', outputPath);
