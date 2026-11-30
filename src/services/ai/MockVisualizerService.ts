import { IVisualizerService } from './IVisualizerService';
import { VisualizerRequest, VisualizerResponse } from '@/types/visualizer';

export class MockVisualizerService implements IVisualizerService {
  name = 'Mock AI Visualizer (Simulator)';

  // Curated high-resolution visualized rooms mapped to alignment
  private mockSofaByAlignment: Record<string, string[]> = {
    left: [
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1200&q=85'
    ],
    center: [
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1200&q=85'
    ],
    right: [
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1200&q=85'
    ]
  };

  private mockBedByAlignment: Record<string, string[]> = {
    left: [
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=85'
    ],
    center: [
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85'
    ],
    right: [
      'https://images.unsplash.com/photo-1617325247661-675ab4b64ae2?auto=format&fit=crop&w=1200&q=85'
    ]
  };

  async visualize(request: VisualizerRequest): Promise<VisualizerResponse> {
    const startTime = Date.now();

    // Simulate realistic AI generation latency (1.5 - 2.5 seconds)
    await new Promise((resolve) => setTimeout(resolve, 1800));

    const isBed = request.mode === 'bed';
    const alignment = (request.alignment || request.placementHint || 'center').toLowerCase();
    const alignKey = alignment.includes('left') ? 'left' : (alignment.includes('right') ? 'right' : 'center');

    let selectedImage: string;
    if (isBed) {
      const candidates = this.mockBedByAlignment[alignKey] || this.mockBedByAlignment.center;
      selectedImage = candidates[Math.floor(Math.random() * candidates.length)];
    } else {
      const candidates = this.mockSofaByAlignment[alignKey] || this.mockSofaByAlignment.center;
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

    let alignmentPrompt = 'align the sofa or bed with respect to center position';
    if (alignment.includes('left')) {
      alignmentPrompt = 'align the sofa or bed  with respect to the left side';
    } else if (alignment.includes('right')) {
      alignmentPrompt = 'align the sofa or bed with respect to right wall';
    }

    const colorClause = request.roomColor ? ` Custom Wall Color: ${request.roomColor.name || request.roomColor.hex} (${request.roomColor.hex}).` : '';
    const floorClause = request.floorColor ? ` Custom Floor Color: ${request.floorColor.name || request.floorColor.hex} (${request.floorColor.hex}).` : '';

    const multipleClause = ' If the image uploaded from sofa selector or bed selector has multiple sofa or bed, generate multiple sofas or beds into the image with exact multiple order.';

    const promptUsed = isBed
      ? `Place this Bed image ("${request.sofaItem.name}", ${request.sofaItem.style}, color ${request.sofaItem.colors?.join(', ') || 'as shown'}) into the uploaded room image, ${placementText}.${colorClause}${floorClause} Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed.${multipleClause}${request.customPrompt ? ` ${request.customPrompt}` : ''}\n\n${alignmentPrompt}`
      : `Place this sofa image ("${request.sofaItem.name}", ${request.sofaItem.style}, color ${request.sofaItem.colors?.join(', ') || 'as shown'}) into the uploaded room image, ${placementText}.${colorClause}${floorClause} Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa.${multipleClause}${request.customPrompt ? ` ${request.customPrompt}` : ''}\n\n${alignmentPrompt}`;

    return {
      success: true,
      resultImageUrl: selectedImage,
      promptUsed,
      executionTimeMs: Date.now() - startTime,
      isMock: true
    };
  }
}
