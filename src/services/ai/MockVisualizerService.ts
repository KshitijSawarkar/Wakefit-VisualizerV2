import { IVisualizerService } from './IVisualizerService';
import { VisualizerRequest, VisualizerResponse } from '@/types/visualizer';

export class MockVisualizerService implements IVisualizerService {
  name = 'Mock AI Visualizer (Simulator)';

  // Curated high-resolution visualized rooms with corresponding sofa styles
  private mockResultsByStyle: Record<string, string[]> = {
    sectional: [
      'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1200&q=85'
    ],
    minimalist: [
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=85'
    ],
    leather: [
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1200&q=85'
    ],
    boucle: [
      'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?auto=format&fit=crop&w=1200&q=85'
    ],
    default: [
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85'
    ]
  };

  async visualize(request: VisualizerRequest): Promise<VisualizerResponse> {
    const startTime = Date.now();

    // Simulate realistic AI generation latency (1.5 - 2.5 seconds)
    await new Promise((resolve) => setTimeout(resolve, 1800));

    const category = request.sofaItem.category || 'default';
    const candidates = this.mockResultsByStyle[category] || this.mockResultsByStyle['default'];
    const selectedImage = candidates[Math.floor(Math.random() * candidates.length)];

    const placementDescriptions: Record<string, string> = {
      center: 'positioned as the central anchor of the room facing the primary focal plane',
      left_wall: 'aligned neatly along the left wall with 6-inch architectural breathing room',
      right_wall: 'anchored against the right perimeter wall, balancing the room layout',
      near_window: 'positioned parallel to the natural window light source to capture soft morning shadows',
      under_light: 'situated directly beneath the ceiling fixture highlighting fabric textures'
    };

    const placementText = placementDescriptions[request.placementHint] || placementDescriptions.center;

    // Structured prompt engineering from our interior-design-visualization skill
    const promptUsed = [
      `Photorealistic interior architectural rendering: composite the "${request.sofaItem.name}"`,
      `(${request.sofaItem.style}, upholstered in ${request.sofaItem.fabric}, dimensions ${request.sofaItem.dimensions})`,
      `into the customer room photo, ${placementText}.`,
      `Maintain exact room lighting angles, floor reflections, and ceiling height.`,
      `Render soft contact ambient occlusion shadows where the sofa legs touch the floor.`,
      `Preserve existing walls, windows, wood flooring grain, and background geometry unaltered.`,
      request.customPrompt ? `Additional instructions: ${request.customPrompt}` : ''
    ].filter(Boolean).join(' ');

    return {
      success: true,
      resultImageUrl: selectedImage,
      promptUsed,
      executionTimeMs: Date.now() - startTime,
      isMock: true
    };
  }
}
