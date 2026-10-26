export async function onRequestGet() {
  const SOFA_CATALOG = [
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

  const SAMPLE_ROOMS = [
    {
      id: 'sample-room-1',
      name: 'Sunlit Hardwood Living Room',
      dataUrl: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85',
      isSample: true
    },
    {
      id: 'sample-room-2',
      name: 'Modern Industrial Loft',
      dataUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
      isSample: true
    },
    {
      id: 'sample-room-3',
      name: 'Minimalist Bright Apartment',
      dataUrl: 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=85',
      isSample: true
    }
  ];

  return new Response(
    JSON.stringify({
      success: true,
      data: {
        sofas: SOFA_CATALOG,
        sampleRooms: SAMPLE_ROOMS
      }
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    }
  );
}
