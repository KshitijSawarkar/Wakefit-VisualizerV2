// @ts-nocheck
/**
 * Utility script to populate or verify dimensions and product URLs in Supabase.
 * Run with: node scripts/populate_supabase_data.js
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://azdbeijixoihiswcjozq.supabase.co';
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6ZGJlaWppeG9paGlzd2Nqb3pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MTk2NzEsImV4cCI6MjEwODk5NTY3MX0.NAKCFUaH_0VMz0VD1TiNfZyl11CD-GMq8ycysW0bs-8';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const MODEL_DATA = {
  'Tuvalu': { url: 'https://www.wakefit.co/sofas/tuvalu-sofa', l: '88 in', w: '38 in', h: '32 in' },
  'Lille': { url: 'https://www.wakefit.co/sofas/lille-sofa', l: '82 in', w: '35 in', h: '31 in' },
  'Mirabel': { url: 'https://www.wakefit.co/sofas/mirabel-sofa', l: '86 in', w: '38 in', h: '31 in' },
  'Samos': { url: 'https://www.wakefit.co/sofas/samos-sofa', l: '78 in', w: '35 in', h: '30 in' },
  'Curacao': { url: 'https://www.wakefit.co/sofas/curacao-sofa', l: '94 in', w: '40 in', h: '30 in' },
  'Naxos': { url: 'https://www.wakefit.co/sofas/naxos-sofa', l: '110 in', w: '65 in', h: '28 in' },
  'Lumara': { url: 'https://www.wakefit.co/sofas/lumara-sofa', l: '90 in', w: '42 in', h: '32 in' },
  'Ovelo': { url: 'https://www.wakefit.co/sofas/ovelo-sofa', l: '96 in', w: '44 in', h: '30 in' },
  'Todi': { url: 'https://www.wakefit.co/sofas/todi-sofa', l: '84 in', w: '36 in', h: '30 in' },
  'Barcelona Plus': { url: 'https://www.wakefit.co/sofas/barcelona-sofa', l: '88 in', w: '38 in', h: '34 in' },
  'Talini': { url: 'https://www.wakefit.co/sofas/talini-sofa', l: '82 in', w: '36 in', h: '31 in' },
  'Virelia': { url: 'https://www.wakefit.co/recliners/virelia-recliner', l: '38 in', w: '38 in', h: '40 in' },
  'Stargazer': { url: 'https://www.wakefit.co/recliners/stargazer-recliner', l: '39 in', w: '38 in', h: '41 in' },
  'Antho': { url: 'https://www.wakefit.co/beds/antho-upholstered-bed', l: '85 in', w: '76 in', h: '48 in' },
  'Solis': { url: 'https://www.wakefit.co/beds/solis-upholstered-bed', l: '84 in', w: '76 in', h: '46 in' },
  'Surma': { url: 'https://www.wakefit.co/beds/surma-upholstered-bed', l: '85 in', w: '76 in', h: '48 in' },
  'Lumelle': { url: 'https://www.wakefit.co/beds/lumelle-upholstered-bed', l: '86 in', w: '76 in', h: '50 in' },
  'Zewail': { url: 'https://www.wakefit.co/beds/zewail-upholstered-bed', l: '85 in', w: '76 in', h: '47 in' }
};

function getVariantDimensions(variantName, modelName) {
  const v = (variantName || '').toLowerCase();
  const m = modelName || '';
  if (m === 'Virelia' || m === 'Stargazer') {
    if (v.includes('1')) return { l: '38 in', w: '38 in', h: '40 in' };
    if (v.includes('2')) return { l: '62 in', w: '38 in', h: '40 in' };
    return { l: '84 in', w: '38 in', h: '40 in' };
  }
  if (v.includes('1 seater')) return { l: '36 in', w: '35 in', h: '32 in' };
  if (v.includes('2 seater')) return { l: '60 in', w: '35 in', h: '32 in' };
  if (v.includes('3 seater')) return { l: '82 in', w: '35 in', h: '32 in' };
  if (v.includes('set') || v.includes('3+2')) return { l: '82 in + 60 in', w: '35 in', h: '32 in' };
  if (v.includes('sectional')) return { l: '106 in', w: '63 in', h: '32 in' };
  if (v.includes('corner')) return { l: '95 in', w: '95 in', h: '32 in' };
  if (v.includes('king')) return { l: '85 in', w: '76 in', h: '48 in' };
  if (v.includes('queen')) return { l: '85 in', w: '64 in', h: '48 in' };
  return { l: '82 in', w: '35 in', h: '32 in' };
}

async function main() {
  console.log('Connecting to Supabase at:', SUPABASE_URL);

  // 1. Check if columns exist
  const { data: testModel, error: testErr } = await supabase
    .from('models')
    .select('model_name, product_url, length, width, height')
    .limit(1);

  if (testErr && testErr.message.includes('column')) {
    console.log('\n❌ PostgreSQL columns do not exist yet in your Supabase database.');
    console.log('👉 Please execute "supabase/add_product_columns.sql" in your Supabase SQL editor:');
    console.log('   https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new\n');
    return;
  }

  console.log('✅ Columns verified in Supabase! Starting synchronization...');

  // 2. Update Models
  let modelsUpdated = 0;
  for (const [name, meta] of Object.entries(MODEL_DATA)) {
    const { error } = await supabase
      .from('models')
      .update({
        product_url: meta.url,
        product_link: meta.url,
        length: meta.l,
        width: meta.w,
        height: meta.h
      })
      .eq('model_name', name);
    if (!error) modelsUpdated++;
  }
  console.log(`✅ Updated ${modelsUpdated} models with product URLs & dimensions.`);

  // 3. Update Variants
  const { data: allVariants } = await supabase.from('variants').select('sku, model_name, variant');
  if (allVariants && allVariants.length > 0) {
    let variantsUpdated = 0;
    for (const v of allVariants) {
      const modelMeta = MODEL_DATA[v.model_name] || { url: 'https://www.wakefit.co/sofas' };
      const dims = getVariantDimensions(v.variant, v.model_name);
      const { error } = await supabase
        .from('variants')
        .update({
          product_url: modelMeta.url,
          product_link: modelMeta.url,
          length: dims.l,
          width: dims.w,
          height: dims.h
        })
        .eq('sku', v.sku);
      if (!error) variantsUpdated++;
    }
    console.log(`✅ Updated ${variantsUpdated} / ${allVariants.length} variants with dimensions & URLs.`);
  }

  console.log('🎉 Supabase synchronization completed successfully!');
}

main().catch(console.error);

