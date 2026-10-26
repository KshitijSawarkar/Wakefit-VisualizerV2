import OpenAI from 'openai';
import { IVisualizerService } from './IVisualizerService';
import { VisualizerRequest, VisualizerResponse } from '@/types/visualizer';

export class OpenAIVisualizerService implements IVisualizerService {
  name = 'OpenAI Visualizer Service';
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.OPENAI_API_KEY || '';
  }

  async visualize(request: VisualizerRequest): Promise<VisualizerResponse> {
    const startTime = Date.now();
    const effectiveKey = request.userApiKey || this.apiKey;

    if (!effectiveKey) {
      throw new Error(
        'OpenAI API Key is missing. Please provide an API key in the settings modal or set OPENAI_API_KEY in your .env file, or switch to Mock Mode.'
      );
    }

    const openai = new OpenAI({ apiKey: effectiveKey });

    const placementDescriptions: Record<string, string> = {
      center: 'centered prominently in the living room space as the focal point',
      left_wall: 'placed elegantly along the left wall with proportionate floor spacing',
      right_wall: 'anchored against the right wall, keeping walkways clear',
      near_window: 'positioned next to the natural daylight window with realistic morning sunlight illumination',
      under_light: 'aligned underneath the ceiling lighting with warm illumination'
    };

    const placement = placementDescriptions[request.placementHint] || placementDescriptions.center;

    // Interior design visualization prompt
    const enhancedPrompt = [
      `Photorealistic architectural interior photograph: a high-end living room containing a "${request.sofaItem.name}".`,
      `The sofa is a ${request.sofaItem.style} sofa, upholstered in premium ${request.sofaItem.fabric}, with dimensions ${request.sofaItem.dimensions}.`,
      `The sofa is ${placement}.`,
      `Extremely realistic, 8k resolution, architectural digest style, natural ambient illumination,`,
      `accurate perspective, subtle ambient occlusion shadows under sofa feet on the flooring,`,
      `cohesive room color harmony, perfectly staged interior design.`,
      request.customPrompt ? `Client custom requirement: ${request.customPrompt}` : ''
    ].filter(Boolean).join(' ');

    try {
      const response = await openai.images.generate({
        model: 'dall-e-3',
        prompt: enhancedPrompt,
        n: 1,
        size: '1024x1024',
        quality: 'standard',
        response_format: 'url'
      });

      const imageUrl = response.data?.[0]?.url;

      if (!imageUrl) {
        throw new Error('No image was returned from the OpenAI API.');
      }

      return {
        success: true,
        resultImageUrl: imageUrl,
        promptUsed: enhancedPrompt,
        executionTimeMs: Date.now() - startTime,
        isMock: false
      };
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown OpenAI API error';
      console.error('[OpenAIVisualizerService Error]:', errorMessage);
      throw new Error(`OpenAI Visualizer Error: ${errorMessage}`);
    }
  }
}
