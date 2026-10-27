import { create } from 'zustand';
import { 
  SofaItem, 
  RoomImage, 
  PlacementOption, 
  VisualizerStage, 
  VisualizerResponse,
  VisualizerRequest 
} from '@/types/visualizer';
import { SOFA_CATALOG } from '@/services/catalog/catalogService';

interface VisualizerState {
  // Selections
  roomImage: RoomImage | null;
  selectedSofa: SofaItem | null;
  customSofaImage: string | null;
  placementHint: PlacementOption;
  customPrompt: string;

  // Processing state
  stage: VisualizerStage;
  statusMessage: string;
  result: VisualizerResponse | null;

  // Settings & Configuration
  userApiKey: string;
  isSettingsOpen: boolean;

  // Navigation & Step management
  activeStep: 1 | 2;
  viewResultDirectly: boolean;

  // Actions
  setRoomImage: (room: RoomImage | null) => void;
  setSelectedSofa: (sofa: SofaItem | null) => void;
  setCustomSofaImage: (dataUrl: string | null) => void;
  setPlacementHint: (hint: PlacementOption) => void;
  setCustomPrompt: (prompt: string) => void;
  setUserApiKey: (key: string) => void;
  setSettingsOpen: (open: boolean) => void;
  setActiveStep: (step: 1 | 2) => void;
  setViewResultDirectly: (view: boolean) => void;
  runVisualizer: () => Promise<void>;
  resetVisualizer: () => void;
}

export const useVisualizerStore = create<VisualizerState>((set, get) => ({
  // Clean initialization: user must upload room and choose sofa
  roomImage: null,
  selectedSofa: null,
  customSofaImage: null,
  placementHint: 'center',
  customPrompt: '',

  stage: 'idle',
  statusMessage: '',
  result: null,

  userApiKey: '',
  isSettingsOpen: false,

  activeStep: 1,
  viewResultDirectly: false,

  setRoomImage: (room) => set({ roomImage: room, result: null, viewResultDirectly: false }),
  setSelectedSofa: (sofa) => set({ selectedSofa: sofa, customSofaImage: null, result: null }),
  setCustomSofaImage: (dataUrl) => {
    if (!dataUrl) {
      set({ customSofaImage: null });
      return;
    }
    const customSofa: SofaItem = {
      id: 'custom-uploaded-sofa',
      name: 'Custom Reference Sofa',
      category: 'custom',
      style: 'Customer Selected',
      dimensions: 'Custom Proportions',
      fabric: 'Custom Material',
      colors: ['#888888'],
      price: 'Custom',
      imageUrl: dataUrl,
      description: 'Custom sofa image uploaded by customer for placement simulation.'
    };
    set({ customSofaImage: dataUrl, selectedSofa: customSofa, result: null });
  },
  setPlacementHint: (hint) => set({ placementHint: hint }),
  setCustomPrompt: (prompt) => set({ customPrompt: prompt }),
  setUserApiKey: (key) => set({ userApiKey: key }),
  setSettingsOpen: (open) => set({ isSettingsOpen: open }),
  setActiveStep: (step) => set({ activeStep: step }),
  setViewResultDirectly: (view) => set({ viewResultDirectly: view }),

  runVisualizer: async () => {
    const { roomImage, selectedSofa, customSofaImage, userApiKey } = get();

    if (!roomImage) {
      set({ stage: 'error', statusMessage: 'Please upload a room photo first.' });
      return;
    }

    if (!selectedSofa) {
      set({ stage: 'error', statusMessage: 'Please select or upload a sofa to visualize.' });
      return;
    }

    try {
      set({ stage: 'uploading', statusMessage: 'Rendering with OpenAI image model...', result: null });

      const requestPayload: VisualizerRequest = {
        roomImage: roomImage.dataUrl,
        roomWidth: roomImage.width,
        roomHeight: roomImage.height,
        sofaItem: selectedSofa,
        customSofaImage: customSofaImage || undefined,
        placementHint: 'center',
        userApiKey: userApiKey || undefined
      };

      const response = await fetch('/api/visualize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload)
      });

      const data: VisualizerResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to complete visualization');
      }

      set({
        stage: 'success',
        statusMessage: 'Visualization complete!',
        result: data,
        viewResultDirectly: true
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Visualizer failed';
      set({
        stage: 'error',
        statusMessage: msg
      });
    }
  },

  resetVisualizer: () => {
    set({
      stage: 'idle',
      statusMessage: '',
      result: null,
      viewResultDirectly: false
    });
  }
}));
