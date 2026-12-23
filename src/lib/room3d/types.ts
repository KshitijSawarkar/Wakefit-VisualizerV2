export type WallId = 'north' | 'east' | 'south' | 'west';
export type CameraViewMode =
  | 'dollhouse'
  | 'top'
  | 'inside'
  | 'wall_north'
  | 'wall_east'
  | 'wall_south'
  | 'wall_west';

export type FloorMaterialType = 'oak' | 'ash' | 'walnut' | 'teak' | 'marble' | 'travertine' | 'slate' | 'concrete';

export type OpeningType = 'window' | 'door';
export type WindowStyle = 'sliding' | 'casement' | 'panoramic';
export type DoorStyle = 'flush' | 'panel' | 'balcony_glass' | 'double';

export interface RoomOpening {
  id: string;
  type: OpeningType;
  wall: WallId;
  /** Offset along the wall from its center, in feet */
  offsetFt: number;
  widthFt: number;
  heightFt: number;
  /** Sill height from floor in feet (0 for doors) */
  sillHeightFt: number;
  style: WindowStyle | DoorStyle;
  frameColor: string;
}

export interface Room3DConfig {
  id: string;
  name: string;
  category: 'living' | 'bedroom';
  description: string;
  badge: string;
  widthFt: number;   // X axis (East-West)
  depthFt: number;   // Z axis (North-South)
  heightFt: number;  // Y axis (Floor-Ceiling)
  wallColors: Record<WallId, string>;
  baseboardColor: string;
  ceilingColor: string;
  floorMaterial: FloorMaterialType;
  floorTint: string;
  openings: RoomOpening[];
}

export type FurnitureModelKind =
  | 'sofa_3s'
  | 'sofa_2s'
  | 'sectional_l'
  | 'armchair'
  | 'bed_king'
  | 'bed_queen'
  | 'bed_single'
  | 'wardrobe_3d'
  | 'chest_drawers'
  | 'nightstand'
  | 'coffee_table'
  | 'dining_table'
  | 'tv_unit'
  | 'fridge'
  | 'ac_unit'
  | 'rug';

export interface FurnitureCatalog3DItem {
  id: string;
  name: string;
  brandLabel: string;
  category: 'sofas' | 'beds' | 'wardrobes' | 'tables' | 'appliances' | 'storage' | 'rugs';
  kind: FurnitureModelKind;
  widthFt: number;
  depthFt: number;
  heightFt: number;
  /** Optional vertical elevation from floor (ft), e.g. wall-mounted AC */
  mountHeightFt?: number;
  defaultColor: string;
  swatches: { name: string; hex: string }[];
  priceInr: number;
  subtitle: string;
  supportsAr: boolean;
}

export interface PlacedFurniture3D {
  instanceId: string;
  catalogId: string;
  name: string;
  category: FurnitureCatalog3DItem['category'];
  kind: FurnitureModelKind;
  widthFt: number;
  depthFt: number;
  heightFt: number;
  mountHeightFt?: number;
  xFt: number;
  zFt: number;
  rotationDeg: number;
  colorHex: string;
  priceInr: number;
  accentHex?: string;
}

export const FLOOR_MATERIALS: {
  id: FloorMaterialType;
  name: string;
  hex: string;
  kind: 'wood' | 'tile' | 'concrete';
}[] = [
  { id: 'oak', name: 'Warm Natural Oak', hex: '#B48863', kind: 'wood' },
  { id: 'ash', name: 'Bleached Nordic Ash', hex: '#D8CFC2', kind: 'wood' },
  { id: 'walnut', name: 'Smoked Walnut', hex: '#634832', kind: 'wood' },
  { id: 'teak', name: 'Golden Teak', hex: '#B8844D', kind: 'wood' },
  { id: 'marble', name: 'Carrara Marble', hex: '#ECEAE4', kind: 'tile' },
  { id: 'travertine', name: 'Warm Travertine', hex: '#D9CFC0', kind: 'tile' },
  { id: 'slate', name: 'Graphite Slate', hex: '#494D53', kind: 'tile' },
  { id: 'concrete', name: 'Loft Concrete', hex: '#9D9B97', kind: 'concrete' }
];

export const WALL_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Warm Alabaster', hex: '#F3EFE6' },
  { name: 'Pure White', hex: '#FAFAFA' },
  { name: 'Modern Greige', hex: '#D6CEBE' },
  { name: 'Soft Linen', hex: '#EAE4DA' },
  { name: 'Sage Green', hex: '#96A48B' },
  { name: 'Nordic Slate', hex: '#6E7F8D' },
  { name: 'Earthy Terracotta', hex: '#BF6A54' },
  { name: 'Dusty Rose', hex: '#D2ACA3' },
  { name: 'Forest Olive', hex: '#5E6852' },
  { name: 'Deep Navy', hex: '#273646' },
  { name: 'Moody Charcoal', hex: '#37393D' },
  { name: 'Warm Ochre', hex: '#D09B4D' }
];

export const ROOM_3D_PRESETS: Room3DConfig[] = [
  {
    id: 'room3d-classic-living',
    name: 'Classic Living Box',
    category: 'living',
    description: 'Bright square living room with sliding window and flush door — clean IKEA-style cutaway.',
    badge: 'Popular',
    widthFt: 14,
    depthFt: 13,
    heightFt: 9.5,
    wallColors: {
      north: '#F4F4F2',
      east: '#F4F4F2',
      south: '#F4F4F2',
      west: '#F4F4F2'
    },
    baseboardColor: '#FFFFFF',
    ceilingColor: '#F7F5F0',
    floorMaterial: 'oak',
    floorTint: '#B48863',
    openings: [
      {
        id: 'w-west-1',
        type: 'window',
        wall: 'west',
        offsetFt: -1.5,
        widthFt: 4.5,
        heightFt: 4,
        sillHeightFt: 3,
        style: 'sliding',
        frameColor: '#EAEAEA'
      },
      {
        id: 'd-north-1',
        type: 'door',
        wall: 'north',
        offsetFt: 3.5,
        widthFt: 3,
        heightFt: 7,
        sillHeightFt: 0,
        style: 'flush',
        frameColor: '#F5F5F5'
      }
    ]
  },
  {
    id: 'room3d-balcony-apt',
    name: 'Indian Balcony Living',
    category: 'living',
    description: 'Spacious apartment living room with panoramic balcony glass door and marble tile floor.',
    badge: 'Indian Home',
    widthFt: 16,
    depthFt: 13,
    heightFt: 10,
    wallColors: {
      north: '#EAE5DC',
      east: '#F0ECE3',
      south: '#F0ECE3',
      west: '#F0ECE3'
    },
    baseboardColor: '#FFFFFF',
    ceilingColor: '#F8F7F4',
    floorMaterial: 'marble',
    floorTint: '#ECEAE4',
    openings: [
      {
        id: 'd-east-balcony',
        type: 'door',
        wall: 'east',
        offsetFt: 0,
        widthFt: 6.5,
        heightFt: 7.5,
        sillHeightFt: 0,
        style: 'balcony_glass',
        frameColor: '#2E3136'
      },
      {
        id: 'd-west-entry',
        type: 'door',
        wall: 'west',
        offsetFt: 3,
        widthFt: 3.2,
        heightFt: 7,
        sillHeightFt: 0,
        style: 'panel',
        frameColor: '#E8E3DC'
      }
    ]
  },
  {
    id: 'room3d-urban-loft',
    name: 'Urban Corner Loft',
    category: 'living',
    description: 'Wide concrete-tinted loft with tall dual windows and smoked walnut plank floor.',
    badge: 'Loft',
    widthFt: 18,
    depthFt: 14,
    heightFt: 11,
    wallColors: {
      north: '#D7D0C5',
      east: '#E4DFD6',
      south: '#E4DFD6',
      west: '#E4DFD6'
    },
    baseboardColor: '#3A3A3A',
    ceilingColor: '#F4F3F0',
    floorMaterial: 'walnut',
    floorTint: '#634832',
    openings: [
      {
        id: 'w-west-pano',
        type: 'window',
        wall: 'west',
        offsetFt: -1,
        widthFt: 7.5,
        heightFt: 6.5,
        sillHeightFt: 2,
        style: 'panoramic',
        frameColor: '#2A2D32'
      },
      {
        id: 'w-north-side',
        type: 'window',
        wall: 'north',
        offsetFt: -4.5,
        widthFt: 4.5,
        heightFt: 5.5,
        sillHeightFt: 2.5,
        style: 'casement',
        frameColor: '#2A2D32'
      },
      {
        id: 'd-east-double',
        type: 'door',
        wall: 'east',
        offsetFt: 2.5,
        widthFt: 5,
        heightFt: 7.5,
        sillHeightFt: 0,
        style: 'double',
        frameColor: '#2A2D32'
      }
    ]
  },
  {
    id: 'room3d-master-bedroom',
    name: 'Master Bedroom Suite',
    category: 'bedroom',
    description: 'Balanced master bedroom with calm alabaster walls, entry door, and warm oak floor.',
    badge: 'Popular',
    widthFt: 14,
    depthFt: 12,
    heightFt: 9.5,
    wallColors: {
      north: '#F0ECE3',
      east: '#F4F4F2',
      south: '#F4F4F2',
      west: '#F4F4F2'
    },
    baseboardColor: '#FFFFFF',
    ceilingColor: '#F7F5F0',
    floorMaterial: 'oak',
    floorTint: '#B48863',
    openings: [
      {
        id: 'd-west-door',
        type: 'door',
        wall: 'west',
        offsetFt: -2.2,
        widthFt: 3,
        heightFt: 7,
        sillHeightFt: 0,
        style: 'flush',
        frameColor: '#F5F5F5'
      },
      {
        id: 'w-east-win',
        type: 'window',
        wall: 'east',
        offsetFt: 0,
        widthFt: 4.5,
        heightFt: 4.2,
        sillHeightFt: 2.8,
        style: 'sliding',
        frameColor: '#EAEAEA'
      }
    ]
  },
  {
    id: 'room3d-sage-sanctuary',
    name: 'Sage Sanctuary Bedroom',
    category: 'bedroom',
    description: 'Muted sage headboard wall paired with bleached Nordic ash wood flooring.',
    badge: 'Accent Wall',
    widthFt: 13,
    depthFt: 12,
    heightFt: 9.5,
    wallColors: {
      north: '#B5BFAC',
      east: '#F4F4F2',
      south: '#F4F4F2',
      west: '#F4F4F2'
    },
    baseboardColor: '#FFFFFF',
    ceilingColor: '#F8F7F4',
    floorMaterial: 'ash',
    floorTint: '#D8CFC2',
    openings: [
      {
        id: 'w-west-sage',
        type: 'window',
        wall: 'west',
        offsetFt: -0.5,
        widthFt: 5,
        heightFt: 4.5,
        sillHeightFt: 2.5,
        style: 'casement',
        frameColor: '#FFFFFF'
      },
      {
        id: 'd-east-sage',
        type: 'door',
        wall: 'east',
        offsetFt: 2.5,
        widthFt: 3,
        heightFt: 7,
        sillHeightFt: 0,
        style: 'panel',
        frameColor: '#FFFFFF'
      }
    ]
  },
  {
    id: 'room3d-compact-bedroom',
    name: 'Compact Studio Bedroom',
    category: 'bedroom',
    description: 'Cozy 10×11 ft Indian bedroom layout ideal for testing Queen beds & wardrobes.',
    badge: 'Compact',
    widthFt: 10.5,
    depthFt: 11,
    heightFt: 9.2,
    wallColors: {
      north: '#F4F4F2',
      east: '#F4F4F2',
      south: '#F4F4F2',
      west: '#F4F4F2'
    },
    baseboardColor: '#FFFFFF',
    ceilingColor: '#F7F5F0',
    floorMaterial: 'travertine',
    floorTint: '#D9CFC0',
    openings: [
      {
        id: 'd-north-compact',
        type: 'door',
        wall: 'north',
        offsetFt: 3,
        widthFt: 2.8,
        heightFt: 7,
        sillHeightFt: 0,
        style: 'flush',
        frameColor: '#F5F5F5'
      },
      {
        id: 'w-west-compact',
        type: 'window',
        wall: 'west',
        offsetFt: 0,
        widthFt: 3.8,
        heightFt: 3.8,
        sillHeightFt: 3,
        style: 'sliding',
        frameColor: '#EAEAEA'
      }
    ]
  }
];

export const FURNITURE_3D_CATALOG: FurnitureCatalog3DItem[] = [
  // Sofas & Living
  {
    id: 'wf-3d-sofa-3s',
    name: 'Solace 3-Seater Sofa',
    brandLabel: 'WAKEFIT',
    category: 'sofas',
    kind: 'sofa_3s',
    widthFt: 6.8,
    depthFt: 2.9,
    heightFt: 2.8,
    defaultColor: '#7A8378',
    swatches: [
      { name: 'Sage Grey', hex: '#7A8378' },
      { name: 'Oat Beige', hex: '#CFC5B4' },
      { name: 'Slate Blue', hex: '#4F6373' },
      { name: 'Terracotta', hex: '#B46854' },
      { name: 'Charcoal', hex: '#3D4044' }
    ],
    priceInr: 24999,
    subtitle: '82" × 35" × 34" · Fabric',
    supportsAr: true
  },
  {
    id: 'wf-3d-sectional',
    name: 'Napier L-Shape Sectional',
    brandLabel: 'WAKEFIT',
    category: 'sofas',
    kind: 'sectional_l',
    widthFt: 8.6,
    depthFt: 5.5,
    heightFt: 2.75,
    defaultColor: '#C8BEB0',
    swatches: [
      { name: 'Warm Sand', hex: '#C8BEB0' },
      { name: 'Ash Grey', hex: '#7C8085' },
      { name: 'Deep Navy', hex: '#2F4054' },
      { name: 'Olive', hex: '#636B58' }
    ],
    priceInr: 42999,
    subtitle: '103" × 66" × 33" · Chaise',
    supportsAr: true
  },
  {
    id: 'wf-3d-sofa-2s',
    name: 'Kora 2-Seater Loveseat',
    brandLabel: 'WAKEFIT',
    category: 'sofas',
    kind: 'sofa_2s',
    widthFt: 5.0,
    depthFt: 2.75,
    heightFt: 2.7,
    defaultColor: '#4D5C6B',
    swatches: [
      { name: 'Nordic Slate', hex: '#4D5C6B' },
      { name: 'Ivory Bouclé', hex: '#E3DCD0' },
      { name: 'Cognac', hex: '#9A633C' },
      { name: 'Forest', hex: '#4D5D4E' }
    ],
    priceInr: 17999,
    subtitle: '60" × 33" × 32" · Compact',
    supportsAr: true
  },
  {
    id: 'wf-3d-armchair',
    name: 'Aurelia Accent Chair',
    brandLabel: 'WAKEFIT',
    category: 'sofas',
    kind: 'armchair',
    widthFt: 2.6,
    depthFt: 2.5,
    heightFt: 2.8,
    defaultColor: '#B86E56',
    swatches: [
      { name: 'Rust Clay', hex: '#B86E56' },
      { name: 'Mustard', hex: '#C89B45' },
      { name: 'Cream', hex: '#E6DFD3' },
      { name: 'Ink', hex: '#34363B' }
    ],
    priceInr: 10999,
    subtitle: '31" × 30" × 34" · Lounge',
    supportsAr: true
  },
  // Beds
  {
    id: 'wf-3d-bed-king',
    name: 'Taurus King Bed + Storage',
    brandLabel: 'WAKEFIT',
    category: 'beds',
    kind: 'bed_king',
    widthFt: 6.3,
    depthFt: 6.8,
    heightFt: 3.3,
    defaultColor: '#7B563A',
    swatches: [
      { name: 'Columbian Walnut', hex: '#7B563A' },
      { name: 'Natural Oak', hex: '#C29B72' },
      { name: 'Espresso', hex: '#45352A' },
      { name: 'Soft Grey', hex: '#A3A5A8' }
    ],
    priceInr: 19999,
    subtitle: '76" × 82" × 40" · King',
    supportsAr: true
  },
  {
    id: 'wf-3d-bed-queen',
    name: 'Milan Queen Upholstered Bed',
    brandLabel: 'WAKEFIT',
    category: 'beds',
    kind: 'bed_queen',
    widthFt: 5.3,
    depthFt: 6.7,
    heightFt: 3.6,
    defaultColor: '#BFB8AE',
    swatches: [
      { name: 'Warm Linen', hex: '#BFB8AE' },
      { name: 'Stone Grey', hex: '#7E8287' },
      { name: 'Velvet Navy', hex: '#34445B' },
      { name: 'Dusty Rose', hex: '#BE9B95' }
    ],
    priceInr: 22499,
    subtitle: '64" × 80" × 43" · Queen',
    supportsAr: true
  },
  {
    id: 'wf-3d-bed-single',
    name: 'Kosmo Single Platform Bed',
    brandLabel: 'WAKEFIT',
    category: 'beds',
    kind: 'bed_single',
    widthFt: 3.3,
    depthFt: 6.5,
    heightFt: 2.9,
    defaultColor: '#C4A07A',
    swatches: [
      { name: 'Honey Oak', hex: '#C4A07A' },
      { name: 'Matte White', hex: '#ECEAE4' },
      { name: 'Walnut', hex: '#694932' }
    ],
    priceInr: 11499,
    subtitle: '40" × 78" × 35" · Single',
    supportsAr: true
  },
  // Wardrobes & Storage
  {
    id: 'wf-3d-wardrobe',
    name: 'Klepps 3-Door Wardrobe',
    brandLabel: 'WAKEFIT',
    category: 'wardrobes',
    kind: 'wardrobe_3d',
    widthFt: 4.0,
    depthFt: 1.9,
    heightFt: 6.4,
    defaultColor: '#EFECE6',
    swatches: [
      { name: 'Matte White', hex: '#EFECE6' },
      { name: 'Columbian Walnut', hex: '#7A5438' },
      { name: 'Oak Veneer', hex: '#BE9A73' },
      { name: 'Slate Grey', hex: '#63686E' }
    ],
    priceInr: 12990,
    subtitle: '48" × 23" × 77" · 3 Doors',
    supportsAr: true
  },
  {
    id: 'wf-3d-chest',
    name: 'Gursk 3-Drawer Chest',
    brandLabel: 'WAKEFIT',
    category: 'storage',
    kind: 'chest_drawers',
    widthFt: 2.4,
    depthFt: 1.4,
    heightFt: 2.3,
    defaultColor: '#E1D8C8',
    swatches: [
      { name: 'Light Beige', hex: '#E1D8C8' },
      { name: 'Pure White', hex: '#F2F2EF' },
      { name: 'Walnut', hex: '#6F4E35' }
    ],
    priceInr: 4990,
    subtitle: '29" × 17" × 28" · Storage',
    supportsAr: true
  },
  // Tables & Nightstands
  {
    id: 'wf-3d-coffee-table',
    name: 'Modern Tea Table',
    brandLabel: 'WAKEFIT',
    category: 'tables',
    kind: 'coffee_table',
    widthFt: 3.6,
    depthFt: 2.2,
    heightFt: 1.45,
    defaultColor: '#A97C54',
    swatches: [
      { name: 'Warm Oak', hex: '#A97C54' },
      { name: 'Smoked Walnut', hex: '#5C402B' },
      { name: 'White Marble', hex: '#ECE9E2' },
      { name: 'Matte Black', hex: '#2F3135' }
    ],
    priceInr: 6999,
    subtitle: '43" × 26" × 17" · Oval Tea Table',
    supportsAr: true
  },
  {
    id: 'wf-3d-dining-table',
    name: '4-Seater Dining Table',
    brandLabel: 'WAKEFIT',
    category: 'tables',
    kind: 'dining_table',
    widthFt: 4.5,
    depthFt: 2.8,
    heightFt: 2.5,
    defaultColor: '#8B6242',
    swatches: [
      { name: 'Columbian Walnut', hex: '#8B6242' },
      { name: 'Natural Oak', hex: '#C6A077' },
      { name: 'Espresso', hex: '#413227' },
      { name: 'Off White', hex: '#EDEAE4' }
    ],
    priceInr: 14999,
    subtitle: '54" × 34" × 30" · Solid Wood',
    supportsAr: true
  },
  // Appliances (TV, Fridge, AC)
  {
    id: 'wf-3d-tv',
    name: '55" Wall-Mounted TV',
    brandLabel: 'APPLIANCE',
    category: 'appliances',
    kind: 'tv_unit',
    widthFt: 4.5,
    depthFt: 0.28,
    heightFt: 2.65,
    mountHeightFt: 3.8,
    defaultColor: '#181A1F',
    swatches: [
      { name: 'Matte Black', hex: '#181A1F' },
      { name: 'Graphite', hex: '#2D3138' },
      { name: 'Brushed Silver', hex: '#A7ACB2' }
    ],
    priceInr: 34999,
    subtitle: '55" 4K LED · Wall Mount',
    supportsAr: true
  },
  {
    id: 'wf-3d-fridge',
    name: 'Double-Door Fridge',
    brandLabel: 'APPLIANCE',
    category: 'appliances',
    kind: 'fridge',
    widthFt: 2.4,
    depthFt: 2.3,
    heightFt: 5.6,
    defaultColor: '#C5C9CE',
    swatches: [
      { name: 'Brushed Steel', hex: '#C5C9CE' },
      { name: 'Matte Charcoal', hex: '#383B40' },
      { name: 'Pearl White', hex: '#EFECE8' },
      { name: 'Deep Slate', hex: '#45515E' }
    ],
    priceInr: 28990,
    subtitle: '29" × 28" × 67" · 320L',
    supportsAr: true
  },
  {
    id: 'wf-3d-ac',
    name: '1.5T Split AC Unit',
    brandLabel: 'APPLIANCE',
    category: 'appliances',
    kind: 'ac_unit',
    widthFt: 3.2,
    depthFt: 0.85,
    heightFt: 1.05,
    mountHeightFt: 7.2,
    defaultColor: '#F4F5F6',
    swatches: [
      { name: 'Arctic White', hex: '#F4F5F6' },
      { name: 'Silver Trim', hex: '#D8DCE0' },
      { name: 'Graphite', hex: '#3C4045' }
    ],
    priceInr: 32990,
    subtitle: '38" × 10" × 12" · Wall Mount',
    supportsAr: true
  },
  {
    id: 'wf-3d-nightstand',
    name: 'Solis Bedside Table',
    brandLabel: 'WAKEFIT',
    category: 'tables',
    kind: 'nightstand',
    widthFt: 1.5,
    depthFt: 1.4,
    heightFt: 1.7,
    defaultColor: '#8A6344',
    swatches: [
      { name: 'Natural Walnut', hex: '#8A6344' },
      { name: 'White Oak', hex: '#D3BDA3' },
      { name: 'Off White', hex: '#ECE9E2' }
    ],
    priceInr: 3499,
    subtitle: '18" × 17" × 20" · Drawer',
    supportsAr: true
  },
  // Rugs
  {
    id: 'wf-3d-rug',
    name: 'Loom Woven Area Rug',
    brandLabel: 'WAKEFIT',
    category: 'rugs',
    kind: 'rug',
    widthFt: 8.0,
    depthFt: 5.0,
    heightFt: 0.04,
    defaultColor: '#DED5C6',
    swatches: [
      { name: 'Natural Jute', hex: '#DED5C6' },
      { name: 'Mist Grey', hex: '#B9BDC0' },
      { name: 'Terracotta', hex: '#B87A67' },
      { name: 'Deep Teal', hex: '#4B6B73' }
    ],
    priceInr: 4999,
    subtitle: '96" × 60" · Soft Weave',
    supportsAr: true
  }
];
