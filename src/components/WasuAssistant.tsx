'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import {
  Sparkles,
  X,
  Send,
  MessageCircle,
  HelpCircle,
  Camera,
  Palette,
  Layers,
  Ruler,
  Maximize2,
  Minimize2,
  RotateCcw,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Armchair,
  Bed,
  Settings,
  SlidersHorizontal,
  Bot,
  Smartphone
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'wasu' | 'user';
  text: string;
  timestamp: string;
  actionButtons?: Array<{
    label: string;
    action: () => void;
    icon?: React.ReactNode;
  }>;
}

interface WasuResponse {
  text: string;
  actionButtons?: ChatMessage['actionButtons'];
  onTrigger?: () => void;
}

export const WasuAssistant: React.FC = () => {
  const {
    isWasuOpen,
    setWasuOpen,
    mode,
    setMode,
    activeStep,
    setActiveStep,
    roomImage,
    selectedSofa,
    result,
    stage,
    statusMessage,
    isAuthenticated,
    setHelpOpen,
    setSettingsOpen,
    setAuthModalOpen,
    dimensionEstimate,
    runVisualizer,
    setCustomPrompt
  } = useVisualizerStore();

  const isBed = mode === 'bed';
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [showTooltip, setShowTooltip] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Show a welcome tooltip on first load after 2 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!hasInteracted && !isWasuOpen) {
        setShowTooltip(true);
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [hasInteracted, isWasuOpen]);

  // Hide tooltip once opened
  useEffect(() => {
    if (isWasuOpen) {
      setShowTooltip(false);
      setHasInteracted(true);
    }
  }, [isWasuOpen]);

  // Handle Escape key to close assistant
  useEffect(() => {
    if (!isWasuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWasuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isWasuOpen, setWasuOpen]);

  // Handle click outside dialog to close
  useEffect(() => {
    if (!isWasuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dialogRef.current && !dialogRef.current.contains(e.target as Node)) {
        const launcher = document.getElementById('wasu-launcher-button');
        if (launcher && launcher.contains(e.target as Node)) return;
        setWasuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isWasuOpen, setWasuOpen]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (isWasuOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isWasuOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isWasuOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 200);
    }
  }, [isWasuOpen]);

  // Initialize Wasu greeting when opened or mode changes
  useEffect(() => {
    if (messages.length === 0) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setMessages([
        {
          id: 'welcome-1',
          sender: 'wasu',
          text: `Namaste! 👋 I'm **Wasu**, your interactive spatial co-pilot at Wakefit Studio.\n\nI can help you capture your room in full-screen, customize studio wall & floor colors, choose the best furniture, calibrate room dimensions, and generate realistic AI room visualizations!`,
          timestamp: timeStr,
          actionButtons: [
            {
              label: 'Step 1: Setup Room',
              action: () => handleScrollToSection('panel-step-1', 1),
              icon: <Camera className="w-3 h-3 text-[#0070f3]" />
            },
            {
              label: `Step 2: Pick ${isBed ? 'Bed' : 'Sofa'}`,
              action: () => handleScrollToSection('panel-step-2', 2),
              icon: isBed ? <Bed className="w-3 h-3 text-purple-600" /> : <Armchair className="w-3 h-3 text-amber-600" />
            }
          ]
        }
      ]);
    }
  }, [isBed]);

  // Scroll helpers
  const handleScrollToSection = (elementId: string, step?: 1 | 2) => {
    if (step) {
      setActiveStep(step);
    }
    setWasuOpen(false);
    setTimeout(() => {
      const el = document.getElementById(elementId) || document.getElementById('studio');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);
  };

  // Helper to detect if user has chosen both or is requesting image generation / staging
  const isGenerationOrReadyIntent = (q: string): boolean => {
    // Purely educational questions about how AI generation functions
    const isPureExplanationQuery =
      (q.includes('how does') || q.includes('how do') || q.includes('what is') || q.includes('explain') || q.includes('tell me about')) &&
      (q.includes('work') || q.includes('technology') || q.includes('algorithm') || q.includes('mechanism'));

    if (
      isPureExplanationQuery &&
      !q.includes('both') &&
      !q.includes('chosen') &&
      !q.includes('choosen') &&
      !q.includes('selected') &&
      !q.includes('picked') &&
      !q.includes('ready') &&
      !q.includes('now') &&
      !q.includes('directly') &&
      !q.includes('my room')
    ) {
      return false;
    }

    // Common phrases for choosing both room and furniture
    const mentionsBoth =
      q.includes('both') ||
      q.includes('two') ||
      (q.includes('room') && (q.includes('sofa') || q.includes('bed')));

    const hasSelectionWord =
      q.includes('chosen') ||
      q.includes('choosen') ||
      q.includes('selected') ||
      q.includes('picked') ||
      q.includes('done') ||
      q.includes('ready') ||
      q.includes('set') ||
      q.includes('decided') ||
      q.includes('uploaded');

    const hasGenerateWord =
      q.includes('generate') ||
      q.includes('generating') ||
      q.includes('render') ||
      q.includes('rendering') ||
      q.includes('stage') ||
      q.includes('staging') ||
      q.includes('create image') ||
      q.includes('make image') ||
      q.includes('visualize') ||
      q.includes('visualise') ||
      q.includes('synthesize') ||
      q.includes('run visualizer') ||
      q.includes('start visualizer');

    const hasDirectMoveWord =
      q.includes('move to') ||
      q.includes('go to') ||
      q.includes('directly') ||
      q.includes('proceed') ||
      q.includes('start');

    // "we someone says they have chosen both room and sofa, generate image"
    if (mentionsBoth && (hasSelectionWord || hasGenerateWord || hasDirectMoveWord)) {
      return true;
    }

    // "generate image", "please generate image", "generate", "render image", "stage room"
    if (
      hasGenerateWord &&
      (q.includes('image') ||
        q.includes('photo') ||
        q.includes('room') ||
        q.includes('sofa') ||
        q.includes('bed') ||
        q.includes('now') ||
        q.includes('directly') ||
        q.includes('please') ||
        q.trim() === 'generate' ||
        q.trim() === 'render' ||
        q.length < 32)
    ) {
      return true;
    }

    // "ready to generate", "ready for generation"
    if (q.includes('ready') && (q.includes('generate') || q.includes('image') || q.includes('render') || q.includes('staging'))) {
      return true;
    }

    return false;
  };

  // Generate intelligent response based on user question
  const generateWasuResponse = (query: string): WasuResponse => {
    const q = query.toLowerCase().trim();
    const furnitureType = isBed ? 'Bed' : 'Sofa';
    const furnitureLabel = isBed ? 'bed' : 'sofa';
    const hasRoom = Boolean(roomImage);
    const hasFurniture = Boolean(selectedSofa);
    const roomName = roomImage
      ? roomImage.isDummyRoom
        ? `Custom Studio Room (${roomImage.roomColor?.name || 'Alabaster'} / ${roomImage.floorColor?.name || 'Wood'})`
        : roomImage.name || 'Room Photo'
      : '';
    const isProcessing =
      stage === 'uploading' ||
      stage === 'analyzing_room' ||
      stage === 'positioning_sofa' ||
      stage === 'rendering_shadows' ||
      stage === 'finalizing';

    // 0. INTELLIGENT GENERATION & "CHOSEN BOTH" HANDLER
    // Directly moves to generate image when both room and furniture are ready!
    if (isGenerationOrReadyIntent(q)) {
      // Case A: Generation is already in progress
      if (isProcessing) {
        return {
          text: `⚡ **Visualization is in progress!**\n\nI am already generating your 3D spatial staging.\n\n📍 **Current Stage**: ${statusMessage || 'Synthesizing realistic lighting, shadows, and alignment...'}\n\nDirecting you to the studio staging canvas right now...`,
          actionButtons: [
            {
              label: 'Viewing Live Canvas...',
              action: () => handleScrollToSection('studio'),
              icon: <Sparkles className="w-3 h-3 text-amber-500 animate-spin" />
            }
          ],
          onTrigger: () => {
            const studioEl = document.getElementById('studio');
            if (studioEl) {
              studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            setTimeout(() => setWasuOpen(false), 500);
          }
        };
      }

      // Case B: Both Room and Furniture are chosen!
      if (hasRoom && hasFurniture) {
        // Customer mobile authentication check
        if (!isAuthenticated) {
          return {
            text: `🔒 **Mobile Verification Required**\n\nBoth your room (**${roomName}**) and ${furnitureLabel} (**${selectedSofa?.name}**) are selected and ready! ✨\n\nTo personalize your room visualizer, save custom designs, and unlock 3D AI spatial generation, please verify your 10-digit mobile number.`,
            actionButtons: [
              {
                label: 'Verify Mobile Number',
                action: () => {
                  setWasuOpen(false);
                  setAuthModalOpen(true);
                },
                icon: <Smartphone className="w-3 h-3 text-amber-500" />
              }
            ]
          };
        }

        // Authenticated & Both Selected -> DIRECTLY MOVE TO GENERATE IMAGE!
        return {
          text: `🚀 **Directly Moving to Image Generation!**\n\n✓ **Room**: ${roomName}\n✓ **${furnitureType}**: ${selectedSofa?.name}\n\nI have initiated the 3D visualizer synthesis for you! Directing you straight to the studio staging canvas with perspective alignment and contact shadows...`,
          actionButtons: [
            {
              label: '⚡ Generating Visualization...',
              action: () => handleScrollToSection('studio'),
              icon: <Sparkles className="w-3 h-3 text-amber-500" />
            }
          ],
          onTrigger: () => {
            // Scroll to the studio canvas
            const studioEl = document.getElementById('studio');
            if (studioEl) {
              studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            // Trigger generation
            runVisualizer();
            // Close Wasu drawer smoothly so user sees the loading progress screen immediately
            setTimeout(() => {
              setWasuOpen(false);
            }, 700);
          }
        };
      }

      // Case C: Furniture chosen, but Room is missing
      if (!hasRoom && hasFurniture) {
        return {
          text: `You're halfway there! 🛋️ I can see you have selected the **${selectedSofa?.name}**, but **no room has been chosen yet**.\n\nTo generate your image, please complete **Step 1: Room**:\n- 📸 **Take Live Photo**: Click to open our full-screen camera viewfinder.\n- 🖼️ **Upload Photo**: Upload an existing photo of your room.\n- 🎨 **Custom Color Studio Room**: Customize dual wall paints & hardwood/tile floor finishes!\n\nAs soon as you pick your room, tell me or tap Generate and I'll jump straight to generation!`,
          actionButtons: [
            {
              label: 'Step 1: Choose Room',
              action: () => handleScrollToSection('panel-step-1', 1),
              icon: <Camera className="w-3 h-3 text-[#0070f3]" />
            }
          ]
        };
      }

      // Case D: Room chosen, but Furniture is missing
      if (hasRoom && !hasFurniture) {
        return {
          text: `You're halfway there! 📐 Your room is set (**${roomName}**), but **you haven't chosen a ${furnitureLabel} yet**.\n\nTo generate your image, please complete **Step 2: ${furnitureType}**:\n- 🛋️ Browse verified **Wakefit Catalog Models**.\n- 🧵 Filter by configuration, dimensions, and fabrics.\n- 📸 Or upload a reference photo of your own piece.\n\nOnce chosen, tell me and I will immediately move to generate your image!`,
          actionButtons: [
            {
              label: `Step 2: Pick ${furnitureType}`,
              action: () => handleScrollToSection('panel-step-2', 2),
              icon: isBed ? <Bed className="w-3 h-3 text-purple-600" /> : <Armchair className="w-3 h-3 text-amber-600" />
            }
          ]
        };
      }

      // Case E: Neither Room nor Furniture chosen yet
      return {
        text: `I checked your studio setup, but **neither a room nor a ${furnitureLabel} has been selected yet**!\n\nTo generate your photorealistic 3D room staging:\n1. **Step 1**: Choose, upload, or take a photo of your room.\n2. **Step 2**: Pick your favorite ${furnitureLabel} from our catalog.\n\nAs soon as both are selected, tell me *"I have chosen both, generate image"* and I will immediately move to generate!`,
        actionButtons: [
          {
            label: 'Step 1: Setup Room',
            action: () => handleScrollToSection('panel-step-1', 1),
            icon: <Camera className="w-3 h-3 text-[#0070f3]" />
          },
          {
            label: `Step 2: Pick ${furnitureType}`,
            action: () => handleScrollToSection('panel-step-2', 2),
            icon: isBed ? <Bed className="w-3 h-3 text-purple-600" /> : <Armchair className="w-3 h-3 text-amber-600" />
          }
        ]
      };
    }

    // 0.5. Customer Satisfaction Feedback & Requirement-Based Regeneration
    if (
      q.includes('satisfied') ||
      q.includes('satisfaction') ||
      q.includes('feedback') ||
      ((q.includes('yes') || q.includes('no')) && (q.includes('image') || q.includes('result') || q.includes('visualization') || result?.success))
    ) {
      const isNegative =
        q.includes('not') ||
        q.includes("n't") ||
        q.includes('no') ||
        q.includes('dislike') ||
        q.includes('bad') ||
        q.includes('improve') ||
        q.includes('adjust') ||
        q.includes('change') ||
        q.includes('regenerate');

      if (!isNegative) {
        // Customer is satisfied -> "Yes"
        return {
          text: `Thank you for your feedback! 😊\n\nWe're thrilled you loved the visualization! You can now download the high-resolution render, share it directly to WhatsApp, or save your design with a custom quote.`,
          actionButtons: [
            {
              label: 'View Staged Result',
              action: () => handleScrollToSection('studio'),
              icon: <Sparkles className="w-3 h-3 text-amber-500" />
            }
          ]
        };
      } else {
        // Customer is NOT satisfied -> "No" -> Ask requirement & regenerate
        return {
          text: `I'm sorry the visualization wasn't 100% to your liking!\n\nWhat requirements would you like to adjust? (e.g. *Shift furniture position, make lighting warmer, soften contact shadows, or choose another fabric*).\n\nYou can tell me your requirements here or use the **"Are you satisfied?"** card on the result viewer to regenerate!`,
          actionButtons: [
            {
              label: 'Open Requirements Form',
              action: () => handleScrollToSection('studio'),
              icon: <RotateCcw className="w-3 h-3 text-amber-500" />
            }
          ]
        };
      }
    }

    // Direct Customer Requirement Regeneration
    if (
      result?.success &&
      (q.includes('regenerate') ||
        q.includes('requirement') ||
        q.includes('make it') ||
        q.includes('shift') ||
        q.includes('change lighting') ||
        q.includes('warmer') ||
        q.includes('softer shadow'))
    ) {
      const requirementText = query.trim();
      return {
        text: `🔄 **Regenerating Image with your requirement:**\n\n*"${requirementText}"*\n\nDirecting you to the studio canvas while the AI re-synthesizes the scene...`,
        actionButtons: [
          {
            label: 'Viewing Live Canvas...',
            action: () => handleScrollToSection('studio'),
            icon: <Sparkles className="w-3 h-3 text-amber-500 animate-spin" />
          }
        ],
        onTrigger: () => {
          setCustomPrompt(`Customer Regeneration Requirement: ${requirementText}`);
          const studioEl = document.getElementById('studio');
          if (studioEl) {
            studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          runVisualizer();
          setTimeout(() => setWasuOpen(false), 700);
        }
      };
    }

    // 1. General How to Use / Getting Started
    if (q.includes('how to use') || q.includes('how do i') || q.includes('start') || q.includes('guide') || q.includes('workflow')) {
      return {
        text: `Here is the simple 3-step workflow to visualize your room:\n\n1. **Step 1: Choose Your Room** — Upload a photo of your living room or bedroom, take a live photo with our full-screen camera, or click **"Custom Color Studio Room"** to pick wall & floor colors.\n2. **Step 2: Choose Furniture** — Browse Wakefit sofas or beds, filter by dimensions or fabrics, or upload your own reference.\n3. **Step 3: AI Transformation** — Align placement (center/left/right) and click **"Generate Studio Visualization"** to see your staged room with realistic lighting and Before/After slider!`,
        actionButtons: [
          {
            label: 'Start at Step 1',
            action: () => handleScrollToSection('panel-step-1', 1),
            icon: <Camera className="w-3 h-3" />
          },
          {
            label: `Go to ${isBed ? 'Bed' : 'Sofa'} Catalog`,
            action: () => handleScrollToSection('panel-step-2', 2),
            icon: isBed ? <Bed className="w-3 h-3" /> : <Armchair className="w-3 h-3" />
          }
        ]
      };
    }

    // 2. Wall & Floor Colors
    if (q.includes('wall') || q.includes('floor') || q.includes('paint') || q.includes('color') || q.includes('palette') || q.includes('wheel')) {
      return {
        text: `🎨 **Custom Studio Wall & Floor Customization**:\n\n- In Step 1, select **"Custom Color Studio Room"**.\n- You will see our **Dual Customizer**:\n  - **🎨 Wall Paint**: Choose from designer presets (*Warm Alabaster*, *Sage Green*, *Earthy Terracotta*) or open the **360° Color Wheel**.\n  - **🪵 Floor Finish**: Choose from hardwood oak, smoked walnut, marble, travertine, or dark slate tile!\n- The 3D architectural canvas recalculates perspective gradients and ambient wall-bounce in real-time!`,
        actionButtons: [
          {
            label: 'Customize Studio Room',
            action: () => handleScrollToSection('panel-step-1', 1),
            icon: <Palette className="w-3 h-3 text-amber-500" />
          }
        ]
      };
    }

    // 3. Camera Mode & Room Photos
    if (q.includes('camera') || q.includes('photo') || q.includes('fullscreen') || q.includes('live photo') || q.includes('picture')) {
      return {
        text: `📸 **Pro Camera Tips for Best Staging Results**:\n\n- Click **"Take Live Room Photo"** to open our **Full-Screen Viewfinder**.\n- Keep your phone level using the **"ALIGN ROOM FLOOR & WALL"** horizon line guide.\n- Ensure good daylight or ceiling lighting so room edges are sharp.\n- Both portrait and widescreen landscape orientations are automatically detected and sensor-calibrated!`,
        actionButtons: [
          {
            label: 'Open Room Camera',
            action: () => handleScrollToSection('panel-step-1', 1),
            icon: <Camera className="w-3 h-3 text-[#0070f3]" />
          }
        ]
      };
    }

    // 4. Sofa & Bed Selection / Fabrics / Sizes
    if (q.includes('sofa') || q.includes('bed') || q.includes('fabric') || q.includes('size') || q.includes('model') || q.includes('leather') || q.includes('boucle')) {
      return {
        text: `🛋️ **Choosing & Customizing Furniture**:\n\n- In Step 2, you can browse verified Wakefit catalog models.\n- **Filters**: Quickly filter by Seater configuration (1-Seater, 2-Seater, 3-Seater, Sectional, L-Shape) or Bed Size (King, Queen, Single, Storage).\n- **Fabrics & Colors**: Pick from Bouclé, Velvet, Linen, Nappa Leather, and Premium Textures.\n- **Custom Upload**: Have a specific piece? Click **"Upload Reference Photo"** or capture it live!`,
        actionButtons: [
          {
            label: `Open ${isBed ? 'Bed' : 'Sofa'} Catalog`,
            action: () => handleScrollToSection('panel-step-2', 2),
            icon: isBed ? <Bed className="w-3 h-3" /> : <Armchair className="w-3 h-3" />
          }
        ]
      };
    }

    // 5. Dimensions & Spatial Calibration
    if (q.includes('dimension') || q.includes('scale') || q.includes('size') || q.includes('width') || q.includes('measure') || q.includes('ruler')) {
      return {
        text: `📏 **Smart Spatial Dimension Estimation**:\n\n- Wakefit Visualizer automatically estimates your primary wall width using standard reference heights:\n  - **Sofa Reference**: 17.5″ seat height\n  - **Bed Reference**: 23.0″ mattress platform height\n- Need to fine-tune? Click **"Calibrate Wall"** on the dimension card to adjust the slider between 6 ft (72″) and 22 ft (264″).\n- The AI uses this dimensional coverage ratio to place furniture at 100% physically accurate real-world scale!`,
        actionButtons: [
          {
            label: 'View Dimensions',
            action: () => handleScrollToSection('panel-step-1', 1),
            icon: <Ruler className="w-3 h-3 text-blue-500" />
          }
        ]
      };
    }

    // 6. Mode Switch: Sofa vs Bed
    if (q.includes('switch') || q.includes('mode') || q.includes('bedroom') || q.includes('living')) {
      const targetMode = isBed ? 'sofa' : 'bed';
      return {
        text: `🔄 You are currently in **${isBed ? 'Bed Visualizer (Bedroom)' : 'Sofa Visualizer (Living Room)'}** mode.\n\nYou can switch to **${isBed ? 'Sofa Visualizer' : 'Bed Visualizer'}** anytime from the top navigation bar or using the button below!`,
        actionButtons: [
          {
            label: `Switch to ${isBed ? 'Sofa Visualizer' : 'Bed Visualizer'}`,
            action: () => {
              setMode(targetMode);
              setActiveStep(1);
            },
            icon: isBed ? <Armchair className="w-3 h-3" /> : <Bed className="w-3 h-3" />
          }
        ]
      };
    }

    // 7. AI Generation & DALL-E / Simulated Studio
    if (q.includes('generate') || q.includes('ai') || q.includes('dall') || q.includes('render') || q.includes('result') || q.includes('before after')) {
      return {
        text: `✨ **AI Room Generation & Results**:\n\n- Click **"Generate Studio Visualization"** once both room and furniture are ready.\n- Our backend compositing places your selected furniture into the room reference with true lighting, contact shadows, and decor enhancement.\n- **Interactive Slider**: Drag the Before/After slider to compare your original room with the staged room.\n- **Download**: Click "Download Staged Room" to save a high-resolution JPEG!`,
        actionButtons: [
          {
            label: 'Go to Visualizer Studio',
            action: () => handleScrollToSection('studio'),
            icon: <Sparkles className="w-3 h-3 text-amber-500" />
          }
        ]
      };
    }

    // 8. Multiple Furniture Support
    if (q.includes('multiple') || q.includes('order') || q.includes('two') || q.includes('pair')) {
      return {
        text: `🛋️🛋️ **Multiple Furniture Staging**:\n\nYes! If your uploaded reference photo has multiple sofas or beds (e.g. a 3-seater + 2-seater set or matching twin beds), our prompt system explicitly instructs the AI engine to generate multiple pieces adhering strictly to the exact multiple order and arrangement!`,
        actionButtons: [
          {
            label: 'Try Step 2 Reference Upload',
            action: () => handleScrollToSection('panel-step-2', 2),
            icon: <SlidersHorizontal className="w-3 h-3" />
          }
        ]
      };
    }

    // 9. API Keys & Settings
    if (q.includes('api') || q.includes('key') || q.includes('openai') || q.includes('settings') || q.includes('token') || q.includes('credit')) {
      return {
        text: `⚙️ **OpenAI API & Settings Configuration**:\n\n- The visualizer can run with the server-side Cloudflare API key or your custom OpenAI key.\n- To enter or change your personal OpenAI API Key, click the **Settings** gear icon in the top header.\n- In Settings, you can also toggle between Live OpenAI API mode and Simulated Studio Mode.`,
        actionButtons: [
          {
            label: 'Open Settings',
            action: () => setSettingsOpen(true),
            icon: <Settings className="w-3 h-3" />
          }
        ]
      };
    }

    // 10. Help & Support
    if (q.includes('help') || q.includes('support') || q.includes('issue') || q.includes('bug') || q.includes('contact') || q.includes('email')) {
      return {
        text: `📩 Need direct human support or want to report an issue? You can submit an issue ticket with diagnostic images attached directly through our Help & Support modal!`,
        actionButtons: [
          {
            label: 'Open Help & Support',
            action: () => setHelpOpen(true),
            icon: <HelpCircle className="w-3 h-3 text-[#0070f3]" />
          }
        ]
      };
    }

    // Fallback: Helpful general menu
    return {
      text: `I'd love to help with that! Here are the key things I can assist you with:\n\n- **Room Photo**: Taking full-screen live photos or selecting custom color studio rooms.\n- **Wall & Floor**: Customizing 3D wall paints and hardwood/tile finishes.\n- **Furniture**: Choosing sofas or beds and matching fabrics/colors.\n- **Dimensions**: Calibrating room wall width from 6ft to 22ft.\n- **AI Visualization**: Generating photorealistic staged rooms with Before/After sliders.`,
      actionButtons: [
        {
          label: 'How to use the Visualizer',
          action: () => handleSendPreset('How do I use the Visualizer?'),
          icon: <ChevronRight className="w-3 h-3" />
        },
        {
          label: 'Customizing Wall & Floor',
          action: () => handleSendPreset('How do I change Wall & Floor colors?'),
          icon: <Palette className="w-3 h-3" />
        }
      ]
    };
  };

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    const userText = inputValue.trim();
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Add user message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: timeStr
    };

    const botResponseData = generateWasuResponse(userText);
    const botMsg: ChatMessage = {
      id: `wasu-${Date.now() + 1}`,
      sender: 'wasu',
      text: botResponseData.text,
      timestamp: timeStr,
      actionButtons: botResponseData.actionButtons
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInputValue('');

    if (botResponseData.onTrigger) {
      botResponseData.onTrigger();
    }
  };

  const handleSendPreset = (promptText: string) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: promptText,
      timestamp: timeStr
    };

    const botResponseData = generateWasuResponse(promptText);
    const botMsg: ChatMessage = {
      id: `wasu-${Date.now() + 1}`,
      sender: 'wasu',
      text: botResponseData.text,
      timestamp: timeStr,
      actionButtons: botResponseData.actionButtons
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);

    if (botResponseData.onTrigger) {
      botResponseData.onTrigger();
    }
  };

  const handleResetChat = () => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'wasu',
        text: `Chat reset! 👋 How can I assist you in your ${isBed ? 'Bed' : 'Sofa'} visualization today?`,
        timestamp: timeStr,
        actionButtons: [
          {
            label: 'Step 1: Setup Room',
            action: () => handleScrollToSection('panel-step-1', 1),
            icon: <Camera className="w-3 h-3" />
          },
          {
            label: `Step 2: Pick ${isBed ? 'Bed' : 'Sofa'}`,
            action: () => handleScrollToSection('panel-step-2', 2),
            icon: isBed ? <Bed className="w-3 h-3" /> : <Armchair className="w-3 h-3" />
          }
        ]
      }
    ]);
  };

  // Current session step progress status
  const hasRoom = !!roomImage;
  const hasFurniture = !!selectedSofa;
  const isResultReady = !!result?.success;

  // Dynamic Quick Suggested Prompts based on active category
  const quickPrompts = [
    `🚀 I have chosen both room and ${isBed ? 'bed' : 'sofa'}, generate image`,
    '💡 How do I use the Visualizer?',
    '🎨 How do I change Wall & Floor colors?',
    '📸 Tips for Room Camera & Photos',
    `🛋️ How to choose the right ${isBed ? 'Bed' : 'Sofa'}?`,
    '📏 How do Wall Dimensions work?',
    '⚡ How does AI generation work?'
  ];

  return (
    <>
      {/* 1. FLOATING LAUNCHER BUTTON & WELCOME BUBBLE */}
      <aside
        aria-label="Wasu Interactive Assistant"
        className="fixed left-3 sm:left-5 bottom-4 sm:bottom-5 z-40 flex flex-col items-start gap-2 select-none"
      >
        {/* Welcome Speech Bubble Tooltip */}
        {showTooltip && !isWasuOpen && (
          <div className="relative bg-white text-[#171717] px-3.5 py-2.5 rounded-2xl border border-[#ebebeb] shadow-xl text-xs max-w-xs animate-in fade-in slide-in-from-bottom-2 duration-300 flex items-start gap-2">
            <span className="text-base leading-none">👋</span>
            <div className="flex-1">
              <p className="font-semibold text-xs text-[#171717]">Hi! I&apos;m Wasu</p>
              <p className="text-[11px] text-[#4d4d4d] mt-0.5">
                Need help visualizing your {isBed ? 'bedroom' : 'living room'}? Click to chat with me!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTooltip(false)}
              className="text-[#8f8f8f] hover:text-[#171717] p-0.5 -mr-1 -mt-1 cursor-pointer"
              aria-label="Dismiss greeting"
            >
              <X className="w-3 h-3" />
            </button>
            {/* Triangle pointer */}
            <div className="absolute -bottom-1.5 left-5 w-3 h-3 bg-white border-b border-r border-[#ebebeb] rotate-45" />
          </div>
        )}

        {/* Floating Trigger Button */}
        <button
          id="wasu-launcher-button"
          type="button"
          onClick={() => setWasuOpen(!isWasuOpen)}
          aria-expanded={isWasuOpen}
          aria-label={isWasuOpen ? "Close Wasu Assistant" : "Open Wasu Interactive Assistant"}
          className={`flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer touch-manipulation group active:scale-95 border ${
            isWasuOpen
              ? 'bg-[#171717] text-white border-[#171717]'
              : 'bg-white hover:bg-[#fafafa] text-[#171717] border-[#ebebeb] hover:border-[#171717]'
          }`}
        >
          {/* Animated Mascot Bot Badge */}
          <div className="relative flex items-center justify-center">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white transition-colors shadow-xs ${
              isBed ? 'bg-indigo-600' : 'bg-[#ea580c]'
            }`}>
              {isWasuOpen ? (
                <X className="w-3.5 h-3.5 text-white" />
              ) : (
                <Bot className="w-3.5 h-3.5 text-white" />
              )}
            </div>
            {/* Pulsing Online Ping */}
            {!isWasuOpen && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-white animate-pulse" />
            )}
          </div>

          <div className="flex flex-col text-left">
            <span className="font-bold text-xs leading-none tracking-tight flex items-center gap-1">
              <span>{isWasuOpen ? 'Close Wasu' : 'Wasu'}</span>
              {!isWasuOpen && <Sparkles className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />}
            </span>
            <span className="text-[10px] text-[#8f8f8f] leading-none mt-0.5 font-medium hidden xs:inline">
              {isWasuOpen ? 'Click to close' : 'Studio Co-pilot'}
            </span>
          </div>

          <span className="sr-only">Toggle Wasu Interactive Assistant</span>
        </button>
      </aside>

      {/* Backdrop overlay for tap-outside-to-dismiss */}
      {isWasuOpen && (
        <div
          className="fixed inset-0 z-45 bg-black/20 backdrop-blur-2xs transition-opacity duration-200"
          onClick={() => setWasuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 2. INTERACTIVE ASSISTANT DRAWER / DIALOG */}
      {isWasuOpen && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-labelledby="wasu-assistant-title"
          aria-modal="true"
          className="fixed inset-x-2 bottom-16 top-16 xs:top-auto xs:bottom-20 xs:left-5 xs:right-auto xs:w-[390px] sm:w-[410px] h-auto xs:h-[500px] max-h-[calc(100dvh-5rem)] sm:max-h-[min(520px,calc(100dvh-6.5rem))] bg-white rounded-2xl border border-[#ebebeb] shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-200 text-[#171717] z-50"
        >
          {/* Sticky Header Bar - Always pinned and fully in-context */}
          <div className="sticky top-0 z-20 px-3.5 sm:px-4 py-2.5 sm:py-3 bg-white/95 backdrop-blur-md border-b border-[#ebebeb] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0 ${
                isBed ? 'bg-indigo-600' : 'bg-[#ea580c]'
              }`}>
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 id="wasu-assistant-title" className="font-bold text-xs sm:text-sm text-[#171717] truncate">
                    Wasu
                  </h3>
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[9px] font-mono font-semibold px-1.5 py-0.2 rounded-full flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Online
                  </span>
                </div>
                <p className="text-[10px] text-[#8f8f8f] truncate">
                  Wakefit Studio Assistant • {isBed ? 'Bedroom' : 'Living'} Mode
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Reset Chat */}
              <button
                type="button"
                onClick={handleResetChat}
                title="Reset conversation"
                className="p-1.5 text-[#8f8f8f] hover:text-[#171717] hover:bg-[#ebebeb] rounded-lg transition-colors cursor-pointer"
                aria-label="Reset Chat"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              {/* Prominent High-Visibility Close Button */}
              <button
                type="button"
                onClick={() => setWasuOpen(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#171717] hover:text-black bg-[#f2f2f2] hover:bg-[#e5e5e5] active:bg-[#d4d4d4] rounded-full border border-[#d4d4d4] transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
                title="Close Wasu Assistant (Esc)"
                aria-label="Close Wasu Assistant"
              >
                <X className="w-3.5 h-3.5 text-[#171717]" />
                <span className="text-[11px] font-medium">Close</span>
              </button>
            </div>
          </div>

          {/* Real-time Visualizer Progress Bar Card */}
          <div className="px-3.5 py-2 bg-[#fcfcfc] border-b border-[#f0f0f0] flex items-center justify-between gap-2 text-[11px] shrink-0">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {/* Step 1 Badge */}
              <button
                type="button"
                onClick={() => handleScrollToSection('panel-step-1', 1)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] transition-colors cursor-pointer ${
                  hasRoom
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold'
                    : 'bg-white text-[#8f8f8f] border-[#ebebeb]'
                }`}
                title="Go to Step 1: Room"
              >
                <CheckCircle2 className={`w-2.5 h-2.5 ${hasRoom ? 'text-emerald-600' : 'text-[#a3a3a3]'}`} />
                <span>1. Room</span>
              </button>

              <ChevronRight className="w-2.5 h-2.5 text-[#d4d4d4] shrink-0" />

              {/* Step 2 Badge */}
              <button
                type="button"
                onClick={() => handleScrollToSection('panel-step-2', 2)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] transition-colors cursor-pointer ${
                  hasFurniture
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold'
                    : 'bg-white text-[#8f8f8f] border-[#ebebeb]'
                }`}
                title="Go to Step 2: Furniture"
              >
                <CheckCircle2 className={`w-2.5 h-2.5 ${hasFurniture ? 'text-emerald-600' : 'text-[#a3a3a3]'}`} />
                <span>2. {isBed ? 'Bed' : 'Sofa'}</span>
              </button>

              <ChevronRight className="w-2.5 h-2.5 text-[#d4d4d4] shrink-0" />

              {/* Step 3 Badge */}
              <button
                type="button"
                onClick={() => handleScrollToSection('studio')}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] transition-colors cursor-pointer ${
                  isResultReady
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold'
                    : 'bg-white text-[#8f8f8f] border-[#ebebeb]'
                }`}
                title="Go to Step 3: Render Result"
              >
                <CheckCircle2 className={`w-2.5 h-2.5 ${isResultReady ? 'text-emerald-600' : 'text-[#a3a3a3]'}`} />
                <span>3. AI Staging</span>
              </button>
            </div>
          </div>

          {/* Chat Message Scroll Area */}
          <div className="flex-1 p-3.5 space-y-3.5 overflow-y-auto overscroll-contain bg-[#ffffff]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs ${
                    msg.sender === 'user'
                      ? 'bg-[#171717] text-white rounded-br-xs'
                      : 'bg-[#f7f7f7] text-[#171717] border border-[#ebebeb] rounded-bl-xs leading-relaxed'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>

                  {/* Contextual Action Buttons */}
                  {msg.actionButtons && msg.actionButtons.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-black/10 flex flex-wrap gap-1.5">
                      {msg.actionButtons.map((btn, bIdx) => (
                        <button
                          key={bIdx}
                          type="button"
                          onClick={btn.action}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-neutral-100 text-[#171717] rounded-lg border border-[#d4d4d4] text-[11px] font-semibold transition-all shadow-2xs hover:shadow-xs cursor-pointer active:scale-95"
                        >
                          {btn.icon}
                          <span>{btn.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-[#a3a3a3] mt-1 px-1 font-mono">
                  {msg.timestamp}
                </span>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggested Prompt Pills */}
          <div className="px-3 py-2 bg-[#fafafa] border-t border-[#f0f0f0] overflow-x-auto no-scrollbar shrink-0">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              {quickPrompts.map((prompt, pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => handleSendPreset(prompt)}
                  className="px-2.5 py-1 bg-white hover:bg-[#f0f0f0] text-[#4d4d4d] hover:text-[#171717] text-[11px] font-medium rounded-full border border-[#ebebeb] transition-all cursor-pointer shadow-2xs"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-2.5 bg-white border-t border-[#ebebeb] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask Wasu anything about the visualizer..."
              className="flex-1 px-3 py-2 bg-[#f5f5f5] hover:bg-[#f0f0f0] focus:bg-white border border-transparent focus:border-[#171717] rounded-xl text-xs text-[#171717] placeholder:text-[#8f8f8f] focus:outline-none transition-all"
            />
            <button
              type="submit"
              disabled={!inputValue.trim()}
              className="p-2 rounded-xl bg-[#171717] hover:bg-black disabled:opacity-30 disabled:hover:bg-[#171717] text-white transition-all cursor-pointer disabled:cursor-not-allowed shadow-xs shrink-0"
              aria-label="Send message to Wasu"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setWasuOpen(false)}
              className="p-2 rounded-xl text-[#8f8f8f] hover:text-[#171717] hover:bg-[#f2f2f2] transition-colors cursor-pointer shrink-0"
              title="Close Wasu (Esc)"
              aria-label="Close Wasu"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
