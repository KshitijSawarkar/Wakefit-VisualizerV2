import type { DimensionEstimate } from '@/utils/dimensionEstimator';

export type VisualizerMode = 'sofa' | 'bed';

export type SofaCategory =
  | 'all'
  | 'sectional'
  | 'minimalist'
  | 'leather'
  | 'boucle'
  | 'custom'
  | 'platform'
  | 'upholstered'
  | 'storage'
  | 'canopy';

export interface ProductOptionValue {
  label: string;
  code: string;
  metadata?: {
    hex?: string;
    swatchUrl?: string;
  };
}

export interface ProductOption {
  name: string;
  type: 'pills' | 'color_swatch' | 'dropdown';
  values: ProductOptionValue[];
}

export interface ProductVariant {
  sku: string;
  attributes: Record<string, string>; // e.g. { seating: '3s', fabric: 'boucle', color: 'oatmeal' }
  price: string;
  mrp?: string;
  cutoutImage: string;
  aiPromptTag: string;
  dimensions?: string;
  stock?: number;
  product_url?: string;
  product_link?: string;
  length?: string;
  width?: string;
  height?: string;
  variant_category?: string;
}

export interface SofaItem {
  id: string;
  name: string;
  category: string;
  style: string;
  dimensions: string;
  fabric: string;
  colors: string[];
  price: string;
  imageUrl: string;
  tag?: string;
  description: string;
  sku?: string;
  options?: ProductOption[];
  variants?: ProductVariant[];
  selectedVariant?: ProductVariant;
  product_url?: string;
  product_link?: string;
  length?: string;
  width?: string;
  height?: string;
  variant_category?: string;
}

export interface RoomImage {
  id: string;
  name: string;
  dataUrl: string;
  width?: number;
  height?: number;
  isSample?: boolean;
  isDummyRoom?: boolean;
  isEmptyRoom?: boolean;
  emptyRoomStyle?: string;
  emptyRoomDimensions?: {
    widthFt: number;
    depthFt: number;
    ceilingFt: number;
  };
  lightingDirection?: 'left' | 'right' | 'center';
  roomColor?: {
    hex: string;
    name: string;
  };
  floorColor?: {
    hex: string;
    name: string;
  };
  dimensionEstimate?: DimensionEstimate;
}

export type PlacementOption = 'center' | 'left_wall' | 'right_wall' | 'near_window' | 'under_light';
export type AlignmentOption = 'left' | 'center' | 'right';

export interface VisualizerRequest {
  roomImage: string; // Base64 or URL
  roomWidth?: number;
  roomHeight?: number;
  sofaItem: SofaItem;
  customSofaImage?: string; // Optional custom reference image
  placementHint: PlacementOption;
  alignment?: AlignmentOption;
  customPrompt?: string;
  userApiKey?: string;
  forceMock?: boolean;
  lockCamera?: boolean; // Ensure zero zoom-in, zoom-out, or angle change
  preserveRoomLayout?: boolean; // Keep room structure 100% unaltered
  preserveSofaDesign?: boolean; // Keep exact sofa color, fabric, and silhouette
  sofaScale?: number; // Relative scale multiplier (e.g. 1.0)
  mode?: VisualizerMode;
  isEmptyRoom?: boolean;
  emptyRoomStyle?: string;
  emptyRoomDimensions?: {
    widthFt: number;
    depthFt: number;
    ceilingFt: number;
  };
  lightingDirection?: 'left' | 'right' | 'center';
  roomColor?: {
    hex: string;
    name: string;
  };
  floorColor?: {
    hex: string;
    name: string;
  };
  dimensionEstimate?: DimensionEstimate;
  furnitureWidthInches?: number;
  furnitureWidthFormatted?: string;
  sessionId?: string;
  visitorId?: string;
  customerPhone?: string;
  employeeCode?: string;
}

export interface VisualizerResponse {
  success: boolean;
  resultImageUrl: string;
  promptUsed: string;
  executionTimeMs?: number;
  error?: string;
  isMock?: boolean;
  storedInR2?: boolean;
  fallbackNotice?: string;
  dimensionEstimate?: DimensionEstimate;
}

export type VisualizerStage =
  | 'idle'
  | 'uploading'
  | 'analyzing_room'
  | 'positioning_sofa'
  | 'rendering_shadows'
  | 'finalizing'
  | 'success'
  | 'error';
