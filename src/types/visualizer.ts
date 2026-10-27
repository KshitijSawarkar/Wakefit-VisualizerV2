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
}

export interface RoomImage {
  id: string;
  name: string;
  dataUrl: string;
  width?: number;
  height?: number;
  isSample?: boolean;
}

export type PlacementOption = 'center' | 'left_wall' | 'right_wall' | 'near_window' | 'under_light';

export interface VisualizerRequest {
  roomImage: string; // Base64 or URL
  roomWidth?: number;
  roomHeight?: number;
  sofaItem: SofaItem;
  customSofaImage?: string; // Optional custom reference image
  placementHint: PlacementOption;
  customPrompt?: string;
  userApiKey?: string;
  forceMock?: boolean;
  lockCamera?: boolean; // Ensure zero zoom-in, zoom-out, or angle change
  preserveRoomLayout?: boolean; // Keep room structure 100% unaltered
  preserveSofaDesign?: boolean; // Keep exact sofa color, fabric, and silhouette
  sofaScale?: number; // Relative scale multiplier (e.g. 1.0)
  mode?: VisualizerMode;
}

export interface VisualizerResponse {
  success: boolean;
  resultImageUrl: string;
  promptUsed: string;
  executionTimeMs: number;
  isMock: boolean;
  modelUsed?: string;
  error?: string;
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

export interface VisualizerSession {
  id: string;
  originalRoomUrl: string;
  sofaItem: SofaItem;
  resultImageUrl: string;
  placementHint: PlacementOption;
  promptUsed: string;
  createdAt: string;
  isMock: boolean;
  mode?: VisualizerMode;
}
