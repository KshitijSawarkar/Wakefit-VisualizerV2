import { create } from 'zustand';
import {
  SofaItem,
  RoomImage,
  PlacementOption,
  AlignmentOption,
  VisualizerStage,
  VisualizerResponse,
  VisualizerRequest,
  VisualizerMode
} from '@/types/visualizer';
import { CatalogService, normalizeImageUrl } from '@/services/catalog/catalogService';
import { MockVisualizerService } from '@/services/ai/MockVisualizerService';
import {
  DimensionEstimate,
  estimateWallFromImageHeuristic,
  parseFurnitureDimensions,
  formatInchesToFeet
} from '@/utils/dimensionEstimator';

async function convertImageToJpegDataUrl(url: string): Promise<string | null> {
  if (!url || typeof window === 'undefined') return null;
  if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg')) {
    return url;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      resolve(null);
    }, 3500); // 3.5s timeout safeguard

    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 800;
        canvas.height = img.naturalHeight || 800;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        resolve(dataUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = normalizeImageUrl(url);
  });
}

interface VisualizerState {
  // Mode: Sofa Visualizer vs Bed Visualizer
  mode: VisualizerMode;
  setMode: (mode: VisualizerMode) => void;

  // Selections
  roomImage: RoomImage | null;
  selectedSofa: SofaItem | null;
  customSofaImage: string | null;
  placementHint: PlacementOption;
  alignment: AlignmentOption;
  customPrompt: string;

  // Processing state
  stage: VisualizerStage;
  statusMessage: string;
  result: VisualizerResponse | null;

  // Settings & Configuration
  userApiKey: string;
  isMockMode: boolean;
  isSettingsOpen: boolean;
  isHelpOpen: boolean;

  // Navigation & Step management
  activeStep: 1 | 2;
  viewResultDirectly: boolean;

  // Dimension Estimation
  dimensionEstimate: DimensionEstimate | null;
  isEstimatingDimensions: boolean;

  // Actions
  setRoomImage: (room: RoomImage | null) => void;
  setSelectedSofa: (sofa: SofaItem | null) => void;
  setCustomSofaImage: (dataUrl: string | null) => void;
  setPlacementHint: (hint: PlacementOption) => void;
  setAlignment: (alignment: AlignmentOption) => void;
  setCustomPrompt: (prompt: string) => void;
  setUserApiKey: (key: string) => void;
  setMockMode: (mock: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setHelpOpen: (open: boolean) => void;
  setActiveStep: (step: 1 | 2) => void;
  setViewResultDirectly: (view: boolean) => void;
  setDimensionEstimate: (estimate: DimensionEstimate | null) => void;
  updateWallWidthInches: (inches: number) => void;
  estimateDimensionsFromRoom: (room: RoomImage | null, customMode?: VisualizerMode) => Promise<void>;
  initializeFromStorage: () => void;
  runVisualizer: () => Promise<void>;
  resetVisualizer: () => void;
}

export const useVisualizerStore = create<VisualizerState>((set, get) => ({
  mode: 'sofa',
  setMode: (mode) => {
    const currentMode = get().mode;
    if (currentMode === mode) return;

    // Switch default catalog selection to the new mode using immediate cache (no delay or mismatch)
    const cachedCatalog = CatalogService.getCachedCatalog(mode);
    const defaultItem = cachedCatalog[0] || null;
    set({
      mode,
      selectedSofa: defaultItem,
      customSofaImage: null,
      result: null,
      viewResultDirectly: false,
      stage: 'idle',
      statusMessage: ''
    });

    // Re-estimate dimensions for the new mode with updated reference height (23" for bed, 17.5" for sofa)
    const currentRoom = get().roomImage;
    if (currentRoom) {
      get().estimateDimensionsFromRoom(currentRoom, mode);
    }
  },

  // Clean initialization: user must upload room and choose sofa
  roomImage: null,
  selectedSofa: null,
  customSofaImage: null,
  placementHint: 'center',
  alignment: 'center',
  customPrompt: '',

  stage: 'idle',
  statusMessage: '',
  result: null,

  userApiKey: '',
  isMockMode: false,
  isSettingsOpen: false,
  isHelpOpen: false,

  dimensionEstimate: null,
  isEstimatingDimensions: false,

  activeStep: 1,
  viewResultDirectly: false,

  setRoomImage: (room) => {
    set({ roomImage: room, result: null, viewResultDirectly: false });
    if (room) {
      get().estimateDimensionsFromRoom(room);
    } else {
      set({ dimensionEstimate: null });
    }
  },
  setSelectedSofa: (sofa) => set({ selectedSofa: sofa, customSofaImage: null, result: null }),
  setCustomSofaImage: (dataUrl) => {
    if (!dataUrl) {
      set({ customSofaImage: null });
      return;
    }
    const isBed = get().mode === 'bed';
    const customItem: SofaItem = {
      id: isBed ? 'custom-uploaded-bed' : 'custom-uploaded-sofa',
      name: isBed ? 'Custom Reference Bed' : 'Custom Reference Sofa',
      category: 'custom',
      style: 'Customer Selected',
      dimensions: 'Custom Proportions',
      fabric: 'Custom Material',
      colors: ['#888888'],
      price: 'Custom',
      imageUrl: dataUrl,
      description: isBed
        ? 'Custom bed image uploaded by customer for placement simulation.'
        : 'Custom sofa image uploaded by customer for placement simulation.'
    };
    set({ customSofaImage: dataUrl, selectedSofa: customItem, result: null });
  },
  setPlacementHint: (hint) => {
    const alignmentMap: Record<string, AlignmentOption> = {
      left_wall: 'left',
      center: 'center',
      right_wall: 'right'
    };
    set({ placementHint: hint, alignment: alignmentMap[hint] || get().alignment });
  },
  setAlignment: (alignment) => {
    const hintMap: Record<AlignmentOption, PlacementOption> = {
      left: 'left_wall',
      center: 'center',
      right: 'right_wall'
    };
    set({ alignment, placementHint: hintMap[alignment] || 'center' });
  },
  setCustomPrompt: (prompt) => set({ customPrompt: prompt }),
  setUserApiKey: (key) => {
    const cleanKey = (key || '').trim();
    if (typeof window !== 'undefined') {
      if (cleanKey) {
        localStorage.setItem('wakefit_user_api_key', cleanKey);
        // Automatically switch to live OpenAI API mode when key is entered
        localStorage.setItem('wakefit_mock_mode', 'false');
      } else {
        localStorage.removeItem('wakefit_user_api_key');
      }
    }
    set({
      userApiKey: cleanKey,
      isMockMode: cleanKey ? false : get().isMockMode
    });
  },
  setMockMode: (mock) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('wakefit_mock_mode', String(mock));
    }
    set({ isMockMode: mock });
  },
  setSettingsOpen: (open) => set({ isSettingsOpen: open }),
  setHelpOpen: (open) => set({ isHelpOpen: open }),
  setActiveStep: (step) => set({ activeStep: step }),
  setViewResultDirectly: (view) => set({ viewResultDirectly: view }),

  setDimensionEstimate: (estimate) => set({ dimensionEstimate: estimate }),

  updateWallWidthInches: (inches) => {
    const current = get().dimensionEstimate;
    if (!current) return;
    const safeInches = Math.max(48, Math.min(360, Math.round(inches)));
    set({
      dimensionEstimate: {
        ...current,
        estimatedWallWidthInches: safeInches,
        estimatedWallWidthFormatted: formatInchesToFeet(safeInches),
        confidence: 'user_calibrated'
      }
    });
  },

  estimateDimensionsFromRoom: async (room, customMode) => {
    if (!room) {
      set({ dimensionEstimate: null });
      return;
    }
    const mode = customMode || get().mode;
    const isBed = mode === 'bed';
    const refHeight = isBed ? 23.0 : 17.5;

    // 1. Instant heuristic first for immediate UI responsiveness
    const instantHeuristic = estimateWallFromImageHeuristic(room.width || 1200, room.height || 800, mode);
    set({ dimensionEstimate: instantHeuristic, isEstimatingDimensions: true });

    // 2. Query backend vision API (/api/estimate-wall)
    try {
      const apiEndpoint = (typeof window !== 'undefined' && window.location.port === '3000')
        ? 'http://127.0.0.1:8788/api/estimate-wall'
        : '/api/estimate-wall';

      const effectiveVisionKey = (
        get().userApiKey ||
        (typeof window !== 'undefined' ? localStorage.getItem('wakefit_user_api_key') : '') ||
        ''
      ).trim();

      const res = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: room.dataUrl,
          mode,
          referenceHeightInches: refHeight,
          userApiKey: effectiveVisionKey || undefined
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.estimatedWallWidthInches) {
          set({
            dimensionEstimate: {
              furnitureType: mode,
              referenceHeightInches: refHeight,
              estimatedWallWidthInches: data.estimatedWallWidthInches,
              estimatedWallWidthFormatted: data.estimatedWallWidthFormatted || formatInchesToFeet(data.estimatedWallWidthInches),
              wallXPctStart: data.wallXPctStart ?? instantHeuristic.wallXPctStart,
              wallXPctEnd: data.wallXPctEnd ?? instantHeuristic.wallXPctEnd,
              wallYPct: data.wallYPct ?? instantHeuristic.wallYPct,
              furnitureXPctStart: data.furnitureXPctStart ?? instantHeuristic.furnitureXPctStart,
              furnitureXPctEnd: data.furnitureXPctEnd ?? instantHeuristic.furnitureXPctEnd,
              furnitureYPct: data.furnitureYPct ?? instantHeuristic.furnitureYPct,
              confidence: data.confidence || 'ai_detected'
            },
            isEstimatingDimensions: false
          });
          return;
        }
      }
    } catch {
      // Keep instant heuristic active
    } finally {
      set({ isEstimatingDimensions: false });
    }
  },

  initializeFromStorage: () => {
    if (typeof window === 'undefined') return;
    try {
      // Warm up both sofa and bed catalogs in background immediately
      CatalogService.preloadCatalogs();

      const initialMode = get().mode;
      const cached = CatalogService.getCachedCatalog(initialMode);
      if (!get().selectedSofa && cached.length > 0) {
        set({ selectedSofa: cached[0] });
      }

      const storedKey = (localStorage.getItem('wakefit_user_api_key') || '').trim();
      const storedMock = localStorage.getItem('wakefit_mock_mode');
      set({
        userApiKey: storedKey,
        isMockMode: storedMock === 'true'
      });
    } catch {
      // Ignore localStorage access restrictions
    }
  },

  runVisualizer: async () => {
    const { mode, roomImage, selectedSofa, customSofaImage, placementHint, alignment, customPrompt, userApiKey } = get();
    const itemLabel = mode === 'bed' ? 'bed' : 'sofa';

    if (!roomImage) {
      set({ stage: 'error', statusMessage: 'Please upload a room photo first.' });
      return;
    }

    if (!selectedSofa) {
      set({ stage: 'error', statusMessage: `Please select or upload a ${itemLabel} to visualize.` });
      return;
    }

    // Set up progressive stage updates for responsive UX during OpenAI generation
    const timer1 = setTimeout(() => {
      if (get().stage === 'uploading') {
        set({ stage: 'analyzing_room', statusMessage: 'Analyzing room perspective, lighting, and floor plane...' });
      }
    }, 2500);

    const timer2 = setTimeout(() => {
      const current = get().stage;
      if (current === 'uploading' || current === 'analyzing_room') {
        set({ stage: 'positioning_sofa', statusMessage: `Aligning ${selectedSofa.name} to room perspective (${alignment})...` });
      }
    }, 6000);

    const timer3 = setTimeout(() => {
      const current = get().stage;
      if (current === 'uploading' || current === 'analyzing_room' || current === 'positioning_sofa') {
        set({ stage: 'rendering_shadows', statusMessage: 'Rendering ambient occlusion & realistic floor contact shadows...' });
      }
    }, 11000);

    const timer4 = setTimeout(() => {
      const current = get().stage;
      if (current === 'uploading' || current === 'analyzing_room' || current === 'positioning_sofa' || current === 'rendering_shadows') {
        set({ stage: 'finalizing', statusMessage: 'Synthesizing final high-resolution photorealistic composite...' });
      }
    }, 18000);

    const clearTimers = () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };

    try {
      set({ stage: 'uploading', statusMessage: `Preparing room photo and ${itemLabel} reference...`, result: null });

      // If no custom uploaded image, ensure external catalog/sheet image (e.g. Wakefit, ImageKit)
      // is pre-converted to a clean, compliant image/jpeg data URL before sending
      let effectiveCustomSofa = customSofaImage;
      if (!effectiveCustomSofa && (selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl)) {
        const targetUrl = selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl;
        try {
          const preconverted = await convertImageToJpegDataUrl(targetUrl);
          if (preconverted) {
            effectiveCustomSofa = preconverted;
          }
        } catch {
          // If browser canvas cannot convert due to CORS, backend will fetch and sanitize via sanitizeFurnitureImageUrl
        }
      }

      const effectiveApiKey = (
        userApiKey ||
        (typeof window !== 'undefined' ? localStorage.getItem('wakefit_user_api_key') : '') ||
        ''
      ).trim();

      const parsedFurn = parseFurnitureDimensions(selectedSofa, mode === 'bed');
      const currentEstimate = get().dimensionEstimate;

      const requestPayload: VisualizerRequest = {
        roomImage: roomImage.dataUrl,
        roomWidth: roomImage.width,
        roomHeight: roomImage.height,
        sofaItem: selectedSofa,
        customSofaImage: effectiveCustomSofa || undefined,
        placementHint: placementHint || 'center',
        alignment: alignment || 'center',
        customPrompt: customPrompt ? customPrompt.trim() : undefined,
        userApiKey: effectiveApiKey || undefined,
        forceMock: get().isMockMode,
        mode,
        roomColor: roomImage.roomColor,
        dimensionEstimate: currentEstimate || undefined,
        furnitureWidthInches: parsedFurn.widthInches,
        furnitureWidthFormatted: parsedFurn.formatted
      };

      let data: VisualizerResponse;

      if (get().isMockMode) {
        const mockService = new MockVisualizerService();
        data = await mockService.visualize(requestPayload);
      } else {
        const apiEndpoint = (typeof window !== 'undefined' && window.location.port === '3000')
          ? 'http://127.0.0.1:8788/api/visualize'
          : '/api/visualize';

        const response = await fetch(apiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestPayload)
        });

        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const text = await response.text();
          if (response.status === 404) {
            throw new Error(
              `Server returned 404 from /api/visualize. The full-stack app runs with Cloudflare Functions at http://localhost:8788 (npm run local). Or enable 'Mock Mode' in Settings (gear icon) for instant local testing.`
            );
          }
          if (response.status === 500 && (text.includes('Internal Server Error') || text.includes('ECONNRESET'))) {
            throw new Error(
              `The dev proxy timed out while waiting for OpenAI. Please open the app directly at http://localhost:8788 (where requests do not time out), or enable 'Mock Mode' in Settings.`
            );
          }
          throw new Error(`Server returned error (${response.status}): ${text.slice(0, 250) || response.statusText}`);
        }

        if (!response.ok || !data.success) {
          const detail = (data as any)?.detailedHelp || data.error || `Failed to complete visualization (HTTP ${response.status})`;
          throw new Error(detail);
        }
      }

      clearTimers();
      set({
        stage: 'success',
        statusMessage: 'Visualization complete!',
        result: data,
        dimensionEstimate: data.dimensionEstimate || get().dimensionEstimate,
        viewResultDirectly: true
      });
    } catch (err: unknown) {
      clearTimers();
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
