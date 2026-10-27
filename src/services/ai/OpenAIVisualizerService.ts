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
      center: 'positioned as the central anchor of the room facing the primary focal plane',
      left_wall: 'aligned neatly along the left wall with proportionate floor spacing',
      right_wall: 'anchored against the right wall, keeping walkways clear',
      near_window: 'positioned next to the natural daylight window with realistic morning sunlight illumination',
      under_light: 'aligned underneath the ceiling lighting with warm illumination'
    };

    const placement = placementDescriptions[request.placementHint] || placementDescriptions.center;

    const isBed = request.mode === 'bed';
    const enhancedPrompt = isBed
      ? `Place this Bed image ("${request.sofaItem.name}", ${request.sofaItem.style}, color ${request.sofaItem.colors?.join(', ') || 'as shown'}) into the uploaded room image, ${placement}. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed.${request.customPrompt ? ` ${request.customPrompt}` : ''}`
      : `Place this sofa image ("${request.sofaItem.name}", ${request.sofaItem.style}, color ${request.sofaItem.colors?.join(', ') || 'as shown'}) into the uploaded room image, ${placement}. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa.${request.customPrompt ? ` ${request.customPrompt}` : ''}`;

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
