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

    const alignment = (request.alignment || request.placementHint || 'center').toLowerCase();
    let alignmentPrompt = 'align the sofa or bed with respect to center position';
    let alignmentClause = 'positioned in the center area of the room as the primary focal point';

    if (alignment.includes('left')) {
      alignmentPrompt = 'align the sofa or bed  with respect to the left side';
      alignmentClause = 'aligned along or against the left side / left wall of the room';
    } else if (alignment.includes('right')) {
      alignmentPrompt = 'align the sofa or bed with respect to right wall';
      alignmentClause = 'aligned along or against the right side / right wall of the room';
    }

    const isBed = request.mode === 'bed';
    let enhancedPrompt = isBed
      ? `Place this Bed image ("${request.sofaItem.name}", ${request.sofaItem.style}, color ${request.sofaItem.colors?.join(', ') || 'as shown'}) into the uploaded room image, ${alignmentClause}. Remove any previous bed, seamlessly restoring the area behind it. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed.${request.customPrompt ? ` ${request.customPrompt}` : ''}`
      : `Place this sofa image ("${request.sofaItem.name}", ${request.sofaItem.style}, color ${request.sofaItem.colors?.join(', ') || 'as shown'}) into the uploaded room image, ${alignmentClause}. Remove any previous sofa, seamlessly restoring the area behind it. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa.${request.customPrompt ? ` ${request.customPrompt}` : ''}`;

    enhancedPrompt += `\n\n${alignmentPrompt}`;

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
