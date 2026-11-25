const fs = require('fs');
const path = require('path');

const defaultDataPath = path.join(__dirname, '../src/services/catalog/defaultCatalogData.ts');
const rawContent = fs.readFileSync(defaultDataPath, 'utf8');

// 1. Separate SOFA_CATALOG and BED_CATALOG source
const sofaStartMarker = 'export const SOFA_CATALOG: SofaItem[] = [';
const bedStartMarker = 'export const BED_CATALOG: SofaItem[] = [';

const sofaStartIdx = rawContent.indexOf(sofaStartMarker);
const bedStartIdx = rawContent.indexOf(bedStartMarker);

if (sofaStartIdx === -1 || bedStartIdx === -1) {
  console.error('Could not find catalog boundaries in defaultCatalogData.ts');
  process.exit(1);
}

// Extract Sofa section
const sofaSection = rawContent.slice(sofaStartIdx, bedStartIdx).trim();
// Extract Bed section
const bedSection = rawContent.slice(bedStartIdx).trim();

// 2. Write src/services/catalog/sofaCatalogData.ts
const sofaTsContent = `import { SofaItem } from '@/types/visualizer';\n\n${sofaSection}\n`;
fs.writeFileSync(path.join(__dirname, '../src/services/catalog/sofaCatalogData.ts'), sofaTsContent, 'utf8');
console.log('Created src/services/catalog/sofaCatalogData.ts');

// 3. Write src/services/catalog/bedCatalogData.ts
const bedTsContent = `import { SofaItem } from '@/types/visualizer';\n\n${bedSection}\n`;
fs.writeFileSync(path.join(__dirname, '../src/services/catalog/bedCatalogData.ts'), bedTsContent, 'utf8');
console.log('Created src/services/catalog/bedCatalogData.ts');

// 4. Update src/services/catalog/defaultCatalogData.ts to re-export both cleanly
const reExportContent = `import { SOFA_CATALOG } from './sofaCatalogData';
import { BED_CATALOG } from './bedCatalogData';

export { SOFA_CATALOG } from './sofaCatalogData';
export { BED_CATALOG } from './bedCatalogData';
`;
fs.writeFileSync(defaultDataPath, reExportContent, 'utf8');
console.log('Updated src/services/catalog/defaultCatalogData.ts');

// 5. Parse JSON objects
const sofaJsonStart = sofaSection.indexOf('= [') + 2;
const sofaJsonEnd = sofaSection.lastIndexOf('];');
const sofaItems = JSON.parse(sofaSection.slice(sofaJsonStart, sofaJsonEnd + 1));

const bedJsonStart = bedSection.indexOf('= [') + 2;
const bedJsonEnd = bedSection.lastIndexOf('];');
const bedItems = JSON.parse(bedSection.slice(bedJsonStart, bedJsonEnd + 1));

console.log(`Loaded ${sofaItems.length} sofa models and ${bedItems.length} bed models.`);

// 6. Write JSON datasets
const publicDataDir = path.join(__dirname, '../public/data');
if (!fs.existsSync(publicDataDir)) {
  fs.mkdirSync(publicDataDir, { recursive: true });
}

fs.writeFileSync(path.join(publicDataDir, 'sofas_dataset.json'), JSON.stringify(sofaItems, null, 2), 'utf8');
fs.writeFileSync(path.join(publicDataDir, 'beds_dataset.json'), JSON.stringify(bedItems, null, 2), 'utf8');
console.log('Wrote public/data/sofas_dataset.json and public/data/beds_dataset.json');

// 7. Helper to convert items to CSV
const csvHeaders = [
  'sku',
  'model_name',
  'category',
  'variant',
  'fabric',
  'color',
  'color_hex',
  'price',
  'mrp',
  'image_url',
  'product_url',
  'length',
  'width',
  'height',
  'is_available'
];

function escapeCsv(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function itemsToCsv(items, defaultCat) {
  const rows = [];
  rows.push(csvHeaders.join(','));

  for (const item of items) {
    const modelName = item.name;
    const category = defaultCat || item.category || 'sofa';
    const variants = item.variants && item.variants.length > 0
      ? item.variants
      : [{
          sku: item.sku || `WF-${modelName.slice(0, 3).toUpperCase()}-STD`,
          attributes: { Variant: 'Standard', Fabric: item.fabric || 'Fabric', Color: 'Standard' },
          price: item.price,
          mrp: item.price,
          cutoutImage: item.imageUrl,
          product_url: item.product_url,
          length: item.length || '82 in',
          width: item.width || '35 in',
          height: item.height || '32 in'
        }];

    for (const v of variants) {
      const attrs = v.attributes || {};
      const variantType = attrs['Variant'] || attrs['Size'] || attrs['Seater'] || 'Standard';
      const fabric = attrs['Fabric'] || item.fabric || 'Fabric';
      const color = attrs['Color'] || 'Standard';
      const colorHex = v.color_hex || (item.colors && item.colors[0]) || '#333333';
      const priceNum = parseInt(String(v.price || item.price || 0).replace(/[^0-9]/g, ''), 10) || 0;
      let mrpNum = parseInt(String(v.mrp || 0).replace(/[^0-9]/g, ''), 10) || 0;
      if (!mrpNum || mrpNum <= priceNum) {
        mrpNum = Math.round((priceNum * 1.32) / 100) * 100;
      }
      const img = v.cutoutImage || item.imageUrl || '';
      const prodUrl = v.product_url || v.product_link || item.product_url || item.product_link || '';
      const length = v.length || item.length || (defaultCat === 'bed' ? '85 in' : '82 in');
      const width = v.width || item.width || (defaultCat === 'bed' ? '76 in' : '35 in');
      const height = v.height || item.height || (defaultCat === 'bed' ? '48 in' : '32 in');

      const row = [
        escapeCsv(v.sku || item.sku || `SKU-${modelName}`),
        escapeCsv(modelName),
        escapeCsv(category),
        escapeCsv(variantType),
        escapeCsv(fabric),
        escapeCsv(color),
        escapeCsv(colorHex),
        escapeCsv(priceNum),
        escapeCsv(mrpNum),
        escapeCsv(img),
        escapeCsv(prodUrl),
        escapeCsv(length),
        escapeCsv(width),
        escapeCsv(height),
        'true'
      ];
      rows.push(row.join(','));
    }
  }

  return rows.join('\n');
}

fs.writeFileSync(path.join(publicDataDir, 'sofas_dataset.csv'), itemsToCsv(sofaItems, 'sofa'), 'utf8');
fs.writeFileSync(path.join(publicDataDir, 'beds_dataset.csv'), itemsToCsv(bedItems, 'bed'), 'utf8');
console.log('Wrote public/data/sofas_dataset.csv and public/data/beds_dataset.csv');

// 8. Generate Supabase SQL scripts
function generateSqlSeed(items, defaultCat, tableName) {
  const sqlLines = [];
  sqlLines.push(`-- =========================================================================`);
  sqlLines.push(`-- WAKEFIT ${defaultCat.toUpperCase()} DATASET SEED`);
  sqlLines.push(`-- Generated: ${new Date().toISOString()}`);
  sqlLines.push(`-- =========================================================================\n`);

  // Models insert
  sqlLines.push(`-- 1. Insert ${defaultCat} models`);
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const cleanDesc = (item.description || '').replace(/'/g, "''");
    const cleanName = item.name.replace(/'/g, "''");
    const cleanImg = (item.imageUrl || '').replace(/'/g, "''");
    const cleanUrl = (item.product_url || '').replace(/'/g, "''");
    sqlLines.push(
      `INSERT INTO models (model_name, category, style, description, hero_image, tag, sort_order, is_active, product_url, length, width, height)` +
      ` VALUES ('${cleanName}', '${defaultCat}', '${item.style || 'Modern'}', '${cleanDesc}', '${cleanImg}', '${item.tag || 'Popular'}', ${i + 1}, true, '${cleanUrl}', '${item.length || ''}', '${item.width || ''}', '${item.height || ''}')` +
      ` ON CONFLICT (model_name) DO UPDATE SET category = EXCLUDED.category, hero_image = EXCLUDED.hero_image, product_url = EXCLUDED.product_url;`
    );
  }

  sqlLines.push(`\n-- 2. Insert ${defaultCat} variants`);
  for (const item of items) {
    const modelName = item.name.replace(/'/g, "''");
    const variants = item.variants || [];
    for (const v of variants) {
      const sku = (v.sku || '').replace(/'/g, "''");
      const attrs = v.attributes || {};
      const variant = (attrs['Variant'] || attrs['Size'] || attrs['Seater'] || 'Standard').replace(/'/g, "''");
      const fabric = (attrs['Fabric'] || item.fabric || 'Fabric').replace(/'/g, "''");
      const color = (attrs['Color'] || 'Standard').replace(/'/g, "''");
      const colorHex = (v.color_hex || item.colors?.[0] || '#333333').replace(/'/g, "''");
      const price = parseInt(String(v.price || 0).replace(/[^0-9]/g, ''), 10) || 0;
      let mrp = parseInt(String(v.mrp || 0).replace(/[^0-9]/g, ''), 10) || Math.round(price * 1.3);
      const img = (v.cutoutImage || item.imageUrl || '').replace(/'/g, "''");
      const prodUrl = (v.product_url || item.product_url || '').replace(/'/g, "''");

      sqlLines.push(
        `INSERT INTO variants (sku, model_name, variant, fabric, color, color_hex, price, mrp, image_url, product_url, length, width, height, is_available)` +
        ` VALUES ('${sku}', '${modelName}', '${variant}', '${fabric}', '${color}', '${colorHex}', ${price}, ${mrp}, '${img}', '${prodUrl}', '${v.length || item.length || ''}', '${v.width || item.width || ''}', '${v.height || item.height || ''}', true)` +
        ` ON CONFLICT (sku) DO UPDATE SET price = EXCLUDED.price, mrp = EXCLUDED.mrp, image_url = EXCLUDED.image_url, product_url = EXCLUDED.product_url;`
      );
    }
  }

  return sqlLines.join('\n');
}

const supabaseDir = path.join(__dirname, '../supabase');
fs.writeFileSync(path.join(supabaseDir, 'sofa_dataset.sql'), generateSqlSeed(sofaItems, 'sofa', 'models'), 'utf8');
fs.writeFileSync(path.join(supabaseDir, 'bed_dataset.sql'), generateSqlSeed(bedItems, 'bed', 'models'), 'utf8');
console.log('Wrote supabase/sofa_dataset.sql and supabase/bed_dataset.sql');
console.log('All dataset tasks completed successfully!');
