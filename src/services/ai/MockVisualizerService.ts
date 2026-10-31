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

  private mockBedResults: string[] = [
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=85'
  ];

  async visualize(request: VisualizerRequest): Promise<VisualizerResponse> {
    const startTime = Date.now();

    // Simulate realistic AI generation latency (1.5 - 2.5 seconds)
    await new Promise((resolve) => setTimeout(resolve, 1800));

    const isBed = request.mode === 'bed';
    let selectedImage: string;

    if (isBed) {
      selectedImage = this.mockBedResults[Math.floor(Math.random() * this.mockBedResults.length)];
    } else {
      const category = request.sofaItem.category || 'default';
      const candidates = this.mockResultsByStyle[category] || this.mockResultsByStyle['default'];
      selectedImage = candidates[Math.floor(Math.random() * candidates.length)];
    }

    const placementDescriptions: Record<string, string> = {
      center: 'positioned as the central anchor of the room facing the primary focal plane',
      left_wall: 'aligned neatly along the left wall with 6-inch architectural breathing room',
      right_wall: 'anchored against the right perimeter wall, balancing the room layout',
      near_window: 'positioned parallel to the natural window light source to capture soft morning shadows',
      under_light: 'situated directly beneath the ceiling fixture highlighting fabric textures'
    };

    const placementText = placementDescriptions[request.placementHint] || placementDescriptions.center;

    const promptUsed = isBed
      ? `Place this Bed image ("${request.sofaItem.name}", ${request.sofaItem.style}, color ${request.sofaItem.colors?.join(', ') || 'as shown'}) into the uploaded room image, ${placementText}. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed.${request.customPrompt ? ` ${request.customPrompt}` : ''}`
      : `Place this sofa image ("${request.sofaItem.name}", ${request.sofaItem.style}, color ${request.sofaItem.colors?.join(', ') || 'as shown'}) into the uploaded room image, ${placementText}. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa.${request.customPrompt ? ` ${request.customPrompt}` : ''}`;

    return {
      success: true,
      resultImageUrl: selectedImage,
      promptUsed,
      executionTimeMs: Date.now() - startTime,
      isMock: true
    };
  }
}
