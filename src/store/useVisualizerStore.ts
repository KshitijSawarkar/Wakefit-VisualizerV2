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
import { OpenAIVisualizerService } from '@/services/ai/OpenAIVisualizerService';
import { analyticsTracker } from '@/services/analytics/analyticsTracker';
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

  // Customer Authentication (Mobile-First + Staff Code)
  customerPhone: string | null;
  customerName: string | null;
  employeeCode: string | null;
  employeeName: string | null;
  employeeLocation: string | null;
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;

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
  setCustomerAuth: (
    phone: string,
    name?: string,
    employee?: { code: string; name: string; location?: string }
  ) => void;
  logoutCustomer: () => void;
  setAuthModalOpen: (open: boolean) => void;
  setActiveStep: (step: 1 | 2) => void;
  setViewResultDirectly: (view: boolean) => void;
  setDimensionEstimate: (estimate: DimensionEstimate | null) => void;
  updateWallWidthInches: (inches: number) => void;
  updateFurnitureDimensionPosition: (updates: {
    furnitureXPctStart?: number;
    furnitureXPctEnd?: number;
    furnitureYPct?: number;
    wallYPct?: number;
  }) => void;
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

  customerPhone: null,
  customerName: null,
  employeeCode: null,
  employeeName: null,
  employeeLocation: null,
  isAuthenticated: false,
  isAuthModalOpen: false,

  dimensionEstimate: null,
  isEstimatingDimensions: false,

  activeStep: 1,
  viewResultDirectly: false,

  setRoomImage: (room) => {
    if (!get().isAuthenticated) {
      set({ isAuthModalOpen: true });
      return;
    }
    set({ roomImage: room, result: null, viewResultDirectly: false });
    if (room) {
      get().estimateDimensionsFromRoom(room);
    } else {
      set({ dimensionEstimate: null });
    }
  },
  setSelectedSofa: (sofa) => {
    if (!get().isAuthenticated) {
      set({ isAuthModalOpen: true });
      return;
    }
    set({ selectedSofa: sofa, customSofaImage: null, result: null });
  },
  setCustomSofaImage: (dataUrl) => {
    if (!get().isAuthenticated) {
      set({ isAuthModalOpen: true });
      return;
    }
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
    const isLocalhost = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (!isLocalhost) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('wakefit_user_api_key');
      }
      set({ userApiKey: '' });
      return;
    }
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
  setCustomerAuth: (
    phone: string,
    name?: string,
    employee?: { code: string; name: string; location?: string }
  ) => {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const cleanName = (name || '').trim();
    const empCode = employee?.code ? employee.code.trim() : null;
    const empName = employee?.name ? employee.name.trim() : null;
    const empLocation = employee?.location ? employee.location.trim() : null;

    analyticsTracker.identifyCustomer({
      phone: cleanPhone,
      name: cleanName || undefined,
      employee_code: empCode || undefined,
      employee_name: empName || undefined,
      employee_location: empLocation || undefined
    });

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('wakefit_auth_phone', cleanPhone);
        if (cleanName) {
          localStorage.setItem('wakefit_auth_name', cleanName);
        } else {
          localStorage.removeItem('wakefit_auth_name');
        }
        if (empCode) {
          localStorage.setItem('wakefit_auth_emp_code', empCode);
        }
        if (empName) {
          localStorage.setItem('wakefit_auth_emp_name', empName);
        }
        if (empLocation) {
          localStorage.setItem('wakefit_auth_emp_location', empLocation);
        }
      } catch { }
    }

    set({
      customerPhone: cleanPhone,
      customerName: cleanName || null,
      employeeCode: empCode,
      employeeName: empName,
      employeeLocation: empLocation,
      isAuthenticated: true,
      isAuthModalOpen: false
    });
  },
  logoutCustomer: () => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('wakefit_auth_phone');
        localStorage.removeItem('wakefit_auth_name');
        localStorage.removeItem('wakefit_auth_emp_code');
        localStorage.removeItem('wakefit_auth_emp_name');
        localStorage.removeItem('wakefit_auth_emp_location');
      } catch { }
    }
    analyticsTracker.clearCustomerAuth();
    set({
      customerPhone: null,
      customerName: null,
      employeeCode: null,
      employeeName: null,
      employeeLocation: null,
      isAuthenticated: false,
      isAuthModalOpen: false,
      result: null,
      viewResultDirectly: false,
      stage: 'idle',
      statusMessage: ''
    });
  },
  setAuthModalOpen: (open: boolean) => set({ isAuthModalOpen: open }),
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

  updateFurnitureDimensionPosition: (updates) => {
    const current = get().dimensionEstimate;
    if (!current) return;
    set({
      dimensionEstimate: {
        ...current,
        ...updates,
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
    const currentAlignment = get().alignment || 'center';
    const currentSofa = get().selectedSofa;

    // 1. Instant heuristic first for immediate UI responsiveness
    const instantHeuristic = estimateWallFromImageHeuristic(
      room.width || 1200,
      room.height || 800,
      mode,
      currentAlignment,
      currentSofa
    );

    // If this room has explicit configured architectural dimensions (e.g. 3D Room or Empty Room),
    // lock directly to its exact wall width even if 3D furniture pieces are already placed.
    if (room.emptyRoomDimensions?.widthFt) {
      const exactWallInches = Math.round(room.emptyRoomDimensions.widthFt * 12);
      set({
        dimensionEstimate: {
          ...instantHeuristic,
          estimatedWallWidthInches: exactWallInches,
          estimatedWallWidthFormatted: formatInchesToFeet(exactWallInches),
          confidence: 'user_calibrated'
        },
        isEstimatingDimensions: false
      });
      return;
    }

    set({ dimensionEstimate: instantHeuristic, isEstimatingDimensions: true });

    // 2. Query backend vision API (/api/estimate-wall)
    try {
      const candidateEndpoints = ['/api/estimate-wall'];
      if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '8788') {
        candidateEndpoints.push('http://127.0.0.1:8788/api/estimate-wall');
      }

      const effectiveVisionKey = (
        get().userApiKey ||
        (typeof window !== 'undefined' ? localStorage.getItem('wakefit_user_api_key') : '') ||
        ''
      ).trim();

      for (const endpoint of candidateEndpoints) {
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageDataUrl: room.dataUrl,
              mode,
              referenceHeightInches: refHeight,
              userApiKey: effectiveVisionKey || undefined
            })
          });

          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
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
          // Continue to next endpoint or fallback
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

      const isLocalhost = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
      if (!isLocalhost && typeof window !== 'undefined') {
        localStorage.removeItem('wakefit_user_api_key');
      }

      const storedKey = isLocalhost ? (localStorage.getItem('wakefit_user_api_key') || '').trim() : '';
      const storedMock = localStorage.getItem('wakefit_mock_mode');
      const storedPhone = (localStorage.getItem('wakefit_auth_phone') || '').trim();
      const storedName = (localStorage.getItem('wakefit_auth_name') || '').trim();
      const storedEmpCode = (localStorage.getItem('wakefit_auth_emp_code') || '').trim();
      const storedEmpName = (localStorage.getItem('wakefit_auth_emp_name') || '').trim();
      const storedEmpLocation = (localStorage.getItem('wakefit_auth_emp_location') || '').trim();

      const envKey = isLocalhost ? (process.env.NEXT_PUBLIC_OPENAI_API_KEY || process.env.OPENAI_API_KEY || '').trim() : '';
      const isPlaceholder = (k?: string | null) => !k || k === 'your_openai_api_key_here' || k.includes('your_actual_openai_api_key_here');
      const activeStoredKey = !isPlaceholder(storedKey) ? storedKey : '';
      const activeEnvKey = !isPlaceholder(envKey) ? envKey : '';
      const hasAnyKey = Boolean(activeStoredKey || activeEnvKey);

      const isAuthed = Boolean(storedPhone && storedPhone.length >= 10 && storedEmpCode);
      set({
        userApiKey: isLocalhost ? (activeStoredKey || activeEnvKey) : '',
        isMockMode: storedMock !== null ? storedMock === 'true' : false,
        customerPhone: isAuthed ? storedPhone : null,
        customerName: isAuthed ? storedName || null : null,
        employeeCode: isAuthed ? storedEmpCode || null : null,
        employeeName: isAuthed ? storedEmpName || null : null,
        employeeLocation: isAuthed ? storedEmpLocation || null : null,
        isAuthenticated: isAuthed,
        isAuthModalOpen: !isAuthed
      });

      if (isAuthed) {
        analyticsTracker.identifyCustomer({
          phone: storedPhone,
          name: storedName || undefined,
          employee_code: storedEmpCode || undefined,
          employee_name: storedEmpName || undefined,
          employee_location: storedEmpLocation || undefined
        });
      }
    } catch {
      // Ignore localStorage access restrictions
    }
  },

  runVisualizer: async () => {
    const { mode, roomImage, selectedSofa, customSofaImage, placementHint, alignment, customPrompt, userApiKey, isAuthenticated, customerPhone, employeeCode } = get();
    const itemLabel = mode === 'bed' ? 'bed' : 'sofa';

    if (!isAuthenticated) {
      set({ isAuthModalOpen: true });
      return;
    }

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

      const isLocalhost = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
      const envKey = isLocalhost ? (process.env.NEXT_PUBLIC_OPENAI_API_KEY || process.env.OPENAI_API_KEY || '').trim() : '';
      const isPlaceholder = (k?: string | null) => !k || k === 'your_openai_api_key_here' || k.includes('your_actual_openai_api_key_here');
      const storedKey = isLocalhost && typeof window !== 'undefined' ? localStorage.getItem('wakefit_user_api_key') || '' : '';

      const effectiveApiKey = isLocalhost
        ? (
          (!isPlaceholder(userApiKey) ? userApiKey : '') ||
          (!isPlaceholder(storedKey) ? storedKey : '') ||
          (!isPlaceholder(envKey) ? envKey : '') ||
          ''
        ).trim()
        : '';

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
        isEmptyRoom: roomImage.isEmptyRoom,
        emptyRoomStyle: roomImage.emptyRoomStyle,
        emptyRoomDimensions: roomImage.emptyRoomDimensions,
        lightingDirection: roomImage.lightingDirection,
        roomColor: roomImage.roomColor,
        floorColor: roomImage.floorColor,
        dimensionEstimate: currentEstimate || undefined,
        furnitureWidthInches: parsedFurn.widthInches,
        furnitureWidthFormatted: parsedFurn.formatted,
        sessionId: analyticsTracker.getSessionId(),
        visitorId: analyticsTracker.getVisitorId(),
        customerPhone: customerPhone || analyticsTracker.getCustomerPhone() || undefined,
        employeeCode: employeeCode || undefined
      };

      let data: VisualizerResponse | null = null;

      if (get().isMockMode) {
        const mockService = new MockVisualizerService();
        data = await mockService.visualize(requestPayload);
      } else {
        let backendErrorMsg = '';
        let fetchedData: VisualizerResponse | null = null;
        let isEndpointUnavailable = false;

        const isLocalhost =
          typeof window !== 'undefined' &&
          (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

        // 1. If running locally and customer applied an API key:
        // Run direct OpenAI client immediately so local testing is 100% self-contained
        if (isLocalhost && effectiveApiKey) {
          console.log('[Visualizer] Localhost with API key detected. Running direct OpenAI generation...');
          try {
            const directService = new OpenAIVisualizerService(effectiveApiKey);
            data = await directService.visualize(requestPayload);
          } catch (directErr: any) {
            backendErrorMsg = directErr?.message || '';
            console.warn('[Visualizer] Direct browser client error:', backendErrorMsg);

            // If the key is expired or invalid (401), automatically clear it from storage so it never blocks generation again!
            if (backendErrorMsg.toLowerCase().includes('expired') || backendErrorMsg.toLowerCase().includes('invalid')) {
              console.warn('[Visualizer] Stored API key is expired or invalid. Clearing from storage and connecting to Cloud Engine...');
              if (typeof window !== 'undefined') {
                localStorage.removeItem('wakefit_user_api_key');
              }
              set({ userApiKey: '' });
              requestPayload.userApiKey = undefined;
            }
          }
        }

        // 2. If not local or direct client hasn't produced data, try candidate backend endpoints
        if (!data) {
          const candidateEndpoints: string[] = ['/api/visualize'];
          if (isLocalhost) {
            if (window.location.port !== '8788') {
              candidateEndpoints.push('http://127.0.0.1:8788/api/visualize');
            }
            // Seamlessly connect local dev to the live Cloudflare Pages backend which holds the pre-funded $10 key!
            candidateEndpoints.push('https://wakefit-visualizer.pages.dev/api/visualize');
            candidateEndpoints.push('https://sofa-visualizer.pages.dev/api/visualize');
          }

          for (const endpoint of candidateEndpoints) {
            try {
              console.log(`[Visualizer] Attempting generation endpoint: ${endpoint}...`);
              const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestPayload)
              });

              const contentType = response.headers.get('content-type') || '';
              if (contentType.includes('application/json')) {
                fetchedData = await response.json();
                if (response.ok && fetchedData?.success) {
                  data = fetchedData;
                  break;
                } else {
                  backendErrorMsg = (fetchedData as any)?.detailedHelp || fetchedData?.error || `Server error (${response.status})`;
                  if (response.status === 404 || response.status >= 500) {
                    isEndpointUnavailable = true;
                  }
                }
              } else {
                // Non-JSON response (e.g. Next.js 404 HTML or 500 proxy ECONNREFUSED)
                isEndpointUnavailable = true;
                const text = await response.text();
                backendErrorMsg = `Server error (${response.status}): ${text.slice(0, 150)}`;
              }
            } catch (netErr: any) {
              isEndpointUnavailable = true;
              backendErrorMsg = netErr?.message || 'Local API proxy connection error';
            }
          }
        }

        // 3. Fallback: If backend was unavailable and user provided API key but direct client hasn't run:
        if (!data && effectiveApiKey && isEndpointUnavailable) {
          console.log('[Visualizer] Backend endpoint unavailable. Attempting direct browser OpenAI client...');
          try {
            const directService = new OpenAIVisualizerService(effectiveApiKey);
            data = await directService.visualize(requestPayload);
          } catch (directErr: any) {
            backendErrorMsg = directErr?.message || backendErrorMsg;
            console.warn('[Visualizer] Direct browser client fallback error:', backendErrorMsg);
          }
        }

        // Helper to format friendly fallback notice without raw stack traces
        const formatFallbackNotice = (raw: string): string => {
          const l = (raw || '').toLowerCase();
          if (l.includes('insufficient_quota') || l.includes('credit_balance_exhausted')) {
            return 'OpenAI reports credit balance exhausted on this project. Room was staged via Simulated Studio so your testing is never blocked.';
          }
          if (l.includes('rate_limit') || l.includes('429')) {
            return 'OpenAI rate limit reached. Room was staged via Simulated Studio. Please wait a few moments before retrying.';
          }
          if (l.includes('404') || l.includes('<!doctype') || l.includes('route was not found')) {
            return 'Local backend route was not found (404). Automatically staged via Simulated Studio so your testing is uninterrupted.';
          }
          return raw || 'Staged in Simulated Studio mode.';
        };

        // 4. Quota or budget limits error check
        const isQuotaOrBalanceError =
          backendErrorMsg.toLowerCase().includes('insufficient_quota') ||
          backendErrorMsg.toLowerCase().includes('credit_balance_exhausted');

        if (!data && isQuotaOrBalanceError) {
          console.warn('[Visualizer] OpenAI credit quota reached. Falling back to Simulated Studio mode.');
          const mockService = new MockVisualizerService();
          data = await mockService.visualize(requestPayload);
          data.isMock = true;
          data.fallbackNotice = formatFallbackNotice(backendErrorMsg);
        }

        // 5. Resilient safety net: if still no data
        if (!data) {
          if (!effectiveApiKey) {
            console.warn('[Visualizer] Auto-staging room with Simulated Studio to keep testing unblocked.');
            const mockService = new MockVisualizerService();
            data = await mockService.visualize(requestPayload);
            data.isMock = true;
            data.fallbackNotice = formatFallbackNotice(backendErrorMsg);
          } else {
            throw new Error(backendErrorMsg || 'Image generation failed. Please verify your OpenAI API key and try again.');
          }
        }
      }

      clearTimers();
      try {
        analyticsTracker.trackVisualizationGenerated(selectedSofa?.name);
      } catch { }

      // Fallback R2 upload if generation ran directly in browser (e.g. localhost BYOK) instead of /api/visualize
      if (!data.isMock && !data.storedInR2 && data.resultImageUrl && typeof fetch !== 'undefined') {
        fetch('/api/visualizations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: requestPayload.sessionId,
            visitorId: requestPayload.visitorId,
            customerPhone: requestPayload.customerPhone,
            employeeCode: requestPayload.employeeCode,
            mode,
            productName: selectedSofa?.name,
            productSku: selectedSofa?.selectedVariant?.sku || selectedSofa?.sku,
            alignment: alignment || placementHint || 'center',
            roomImage: roomImage.dataUrl,
            generatedImage: data.resultImageUrl
          })
        }).catch(() => { });
      }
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
