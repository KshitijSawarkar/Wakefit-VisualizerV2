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

    // Strict Invariance Interior Design Prompt
    const enhancedPrompt = [
      `Photorealistic architectural interior compositing photograph.`,
      `CRITICAL CAMERA ANGLE LOCK: The camera viewpoint, framing, focal length, perspective lines, and field of view must remain 100% IDENTICAL to the customer room image. Do NOT zoom in, do NOT zoom out, and do NOT alter the room angle.`,
      `ROOM LAYOUT UNCHANGED: Keep the layout of the customer's room completely unchanged. Every wall, floorboard, door, window, ceiling, and surrounding architectural detail must remain untouched in its original position.`,
      `SOFA FIDELITY & PRESERVATION: Within this unchanged room, accurately adjust and composite the "${request.sofaItem.name}" (${request.sofaItem.style}).`,
      `Strictly preserve its original design silhouette, fabric texture (${request.sofaItem.fabric}), dimensions (${request.sofaItem.dimensions}), and authentic colorway (${request.sofaItem.colors?.join(', ') || 'exact reference color'}). Do NOT alter the sofa design or color.`,
      `SPATIAL ADJUSTMENT: The sofa is ${placement}. Render only the sofa with subtle, realistic contact ambient occlusion shadows beneath the sofa legs matching the room's existing light source direction.`,
      request.customPrompt ? `Client requirement: ${request.customPrompt}` : ''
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
