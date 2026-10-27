import { SofaItem, RoomImage } from '@/types/visualizer';

export const SOFA_CATALOG: SofaItem[] = [
  {
    id: 'sofa-minimalist-horizon',
    name: 'Horizon Modular Sectional',
    category: 'sectional',
    style: 'Modern Minimalist',
    dimensions: '112" W x 68" D x 29" H',
    fabric: 'Textured Oatmeal Bouclé',
    colors: ['#e4ded5', '#333333', '#8b7d6b'],
    price: '$2,450',
    imageUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80',
    tag: 'Best Seller',
    description: 'Low-profile architectural silhouette with deep, down-blend cushions and expansive chaise lounge.'
  },
  {
    id: 'sofa-kyoto-japandi',
    name: 'Kyoto Low-Platform Sofa',
    category: 'minimalist',
    style: 'Japandi Zen',
    dimensions: '88" W x 38" D x 26" H',
    fabric: 'Natural Woven Flax Linen',
    colors: ['#d7cfc5', '#5a554f', '#a69f93'],
    price: '$1,890',
    imageUrl: 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80',
    tag: 'Eco-Crafted',
    description: 'Solid white-oak undercarriage with continuous tatami-inspired cushions and ergonomic backrests.'
  },
  {
    id: 'sofa-manhattan-leather',
    name: 'Manhattan Atelier Chesterfield',
    category: 'leather',
    style: 'Mid-Century Modern',
    dimensions: '94" W x 40" D x 31" H',
    fabric: 'Full-Grain Italian Saddle Leather',
    colors: ['#8d4d29', '#2c1e18', '#b57946'],
    price: '$3,200',
    imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
    tag: 'Heritage',
    description: 'Hand-burnished cognac leather with deep diamond button tufting and blackened bronze stiletto legs.'
  },
  {
    id: 'sofa-stockholm-boucle',
    name: 'Stockholm Cloud Settee',
    category: 'boucle',
    style: 'Scandinavian Warmth',
    dimensions: '82" W x 36" D x 30" H',
    fabric: 'Plush Alpine Wool Bouclé',
    colors: ['#f4f1ea', '#dfd9cf', '#4a4a4a'],
    price: '$2,150',
    imageUrl: 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80',
    tag: 'Trend',
    description: 'Soft rounded pillowy edges wrapped in heavy bouclé fleece with hidden recessed glides.'
  },
  {
    id: 'sofa-milan-curved',
    name: 'Milan Organic Curved Sofa',
    category: 'minimalist',
    style: 'Contemporary Italian',
    dimensions: '104" W x 46" D x 30" H',
    fabric: 'Heavy Weight Chenille',
    colors: ['#ebe6df', '#23312c', '#d6a87c'],
    price: '$2,800',
    imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1000&q=80',
    tag: 'Architectural',
    description: 'Sculptural serpentine curve that establishes a conversational focal point in open-concept living rooms.'
  },
  {
    id: 'sofa-haven-sectional',
    name: 'Haven Deep Comfort Sectional',
    category: 'sectional',
    style: 'Casual Modern Luxury',
    dimensions: '124" W x 72" D x 32" H',
    fabric: 'Performance Heather Slate',
    colors: ['#4b515d', '#d9dbe0', '#1f242d'],
    price: '$3,450',
    imageUrl: 'https://images.unsplash.com/photo-1540574163026-643ea20ade25?auto=format&fit=crop&w=1000&q=80',
    tag: 'Family Favorite',
    description: 'Double-layer feather-down cushions with stain-resistant performance weave and wide track arms.'
  }
];

export const BED_CATALOG: SofaItem[] = [
  {
    id: 'bed-nordic-platform',
    name: 'Nordic Oak Platform Bed',
    category: 'platform',
    style: 'Scandinavian Minimalist',
    dimensions: '84" L x 66" W x 38" H',
    fabric: 'Solid White Oak & Natural Linen',
    colors: ['#dfd6c8', '#8a7968', '#38322c'],
    price: '$2,190',
    imageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80',
    tag: 'Best Seller',
    description: 'Low-profile architectural silhouette in solid white oak with floating headboard and integrated nightstand ledges.'
  },
  {
    id: 'bed-milan-wingback',
    name: 'Milan Bouclé Wingback Bed',
    category: 'boucle',
    style: 'Modern Luxury',
    dimensions: '88" L x 72" W x 52" H',
    fabric: 'Plush Heavyweight Wool Bouclé',
    colors: ['#f5f2eb', '#dfdad1', '#4a4744'],
    price: '$2,850',
    imageUrl: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef7?auto=format&fit=crop&w=1000&q=80',
    tag: 'Trend',
    description: 'Statement tall upholstered wingback headboard with gentle organic curves and hidden recessed platform base.'
  },
  {
    id: 'bed-manhattan-leather',
    name: 'Manhattan Channel Leather Bed',
    category: 'leather',
    style: 'Mid-Century Atelier',
    dimensions: '86" L x 68" W x 46" H',
    fabric: 'Full-Grain Italian Saddle Leather',
    colors: ['#7c4b2c', '#2c1e18', '#b57946'],
    price: '$3,600',
    imageUrl: 'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=1000&q=80',
    tag: 'Heritage',
    description: 'Vertical channel-tufted headboard upholstered in vegetable-tanned cognac leather with slender bronze frame.'
  },
  {
    id: 'bed-kyoto-tatami',
    name: 'Kyoto Low Tatami Platform',
    category: 'minimalist',
    style: 'Japandi Zen',
    dimensions: '90" L x 74" W x 18" H',
    fabric: 'Smoked Walnut & Woven Flax',
    colors: ['#5a4638', '#d6cec2', '#2f2823'],
    price: '$2,450',
    imageUrl: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80',
    tag: 'Eco-Crafted',
    description: 'Ultra-low minimalist platform bed with extended perimeter ledges crafted from sustainably harvested walnut.'
  },
  {
    id: 'bed-havana-storage',
    name: 'Havana Hydraulic Storage Bed',
    category: 'storage',
    style: 'Contemporary Functional',
    dimensions: '85" L x 65" W x 44" H',
    fabric: 'Belgian Washed Linen',
    colors: ['#c9c2b7', '#4f555e', '#888278'],
    price: '$2,750',
    imageUrl: 'https://images.unsplash.com/photo-1582582621959-48d27397dc69?auto=format&fit=crop&w=1000&q=80',
    tag: 'Smart Living',
    description: 'Smooth gas-lift pneumatic mechanism revealing cavernous under-mattress storage without sacrificing refined aesthetics.'
  },
  {
    id: 'bed-aspen-canopy',
    name: 'Aspen Architectural Canopy Bed',
    category: 'canopy',
    style: 'Modern Industrial',
    dimensions: '86" L x 64" W x 80" H',
    fabric: 'Matte Black Steel & Oatmeal Linen',
    colors: ['#1d1f21', '#ece7df', '#636569'],
    price: '$2,990',
    imageUrl: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
    tag: 'Architectural',
    description: 'Clean-lined geometric steel poster frame with inset upholstered headboard panel and structural rigidity.'
  }
];

export class CatalogService {
  static getSofaCatalog(category: string = 'all'): SofaItem[] {
    if (category === 'all') return SOFA_CATALOG;
    return SOFA_CATALOG.filter(item => item.category === category);
  }

  static getBedCatalog(category: string = 'all'): SofaItem[] {
    if (category === 'all') return BED_CATALOG;
    return BED_CATALOG.filter(item => item.category === category);
  }

  static getCatalog(mode: 'sofa' | 'bed' = 'sofa', category: string = 'all'): SofaItem[] {
    const catalog = mode === 'bed' ? BED_CATALOG : SOFA_CATALOG;
    if (category === 'all') return catalog;
    return catalog.filter(item => item.category === category);
  }

  static getSofaById(id: string): SofaItem | undefined {
    return SOFA_CATALOG.find(item => item.id === id);
  }

  static getBedById(id: string): SofaItem | undefined {
    return BED_CATALOG.find(item => item.id === id);
  }
}
