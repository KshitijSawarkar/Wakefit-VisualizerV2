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
    const effectiveKey = (
      request.userApiKey ||
      this.apiKey ||
      (typeof window !== 'undefined' ? localStorage.getItem('wakefit_user_api_key') : '') ||
      ''
    ).trim();

    if (!effectiveKey) {
      throw new Error(
        'OpenAI API Key is missing. Please provide an API key in the settings modal or set OPENAI_API_KEY in your .env file, or switch to Mock Mode.'
      );
    }

    const openai = new OpenAI({
      apiKey: effectiveKey,
      dangerouslyAllowBrowser: true
    });

    const isBed = request.mode === 'bed';
    const itemLabel = isBed ? 'Bed' : 'Sofa';
    const furnitureName = request.sofaItem.name;
    const furnitureColors = request.sofaItem.colors?.join(', ') || 'as shown in reference';
    const furnitureFabric = request.sofaItem.fabric || 'premium upholstery';
    const furnitureStyle = request.sofaItem.style || 'contemporary';

    const alignment = (request.alignment || request.placementHint || 'center').toLowerCase();
    let alignmentClause = 'positioned in the central focal area of the room against the primary back wall';
    if (alignment.includes('left')) {
      alignmentClause = 'aligned along the left wall of the room';
    } else if (alignment.includes('right')) {
      alignmentClause = 'aligned along the right wall of the room';
    }

    let detailedPrompt = `Photorealistic interior architectural staging of a beautifully lit ${isBed ? 'bedroom' : 'living room'}. `;
    detailedPrompt += `Featuring a Wakefit ${itemLabel}: "${furnitureName}" (${furnitureStyle} style, ${furnitureFabric} material, ${furnitureColors} color), ${alignmentClause}. `;
    detailedPrompt += `The ${itemLabel} has realistic floor contact shadows, subtle ambient occlusion, and is physically scaled to the room dimensions. `;
    detailedPrompt += `The room features elegant architectural lighting, clean floors, and tasteful modern decor accents. `;

    if (request.roomColor?.name) {
      detailedPrompt += `The walls are painted in ${request.roomColor.name} (${request.roomColor.hex}). `;
    }
    if (request.floorColor?.name) {
      detailedPrompt += `The flooring has a ${request.floorColor.name} finish. `;
    }
    if (request.furnitureWidthFormatted) {
      detailedPrompt += `The ${itemLabel} has real-world width of ${request.furnitureWidthFormatted}. `;
    }
    if (request.customPrompt) {
      detailedPrompt += `Specific customer requirement: ${request.customPrompt.trim()}. `;
    }

    // Candidate models in priority order: DALL-E 3 first for maximum fidelity, DALL-E 2 for universal key support
    const candidateModels = ['dall-e-3', 'dall-e-2'];
    let lastError: any = null;
    let imageUrl: string | null = null;
    let modelUsed = '';

    for (const model of candidateModels) {
      try {
        console.log(`[OpenAIVisualizerService] Calling OpenAI model: ${model}...`);
        const maxPromptLen = model === 'dall-e-2' ? 990 : 3950;
        const promptForModel = detailedPrompt.slice(0, maxPromptLen);

        const params: any = {
          model,
          prompt: promptForModel,
          n: 1,
          size: '1024x1024'
        };

        if (model === 'dall-e-3') {
          params.quality = 'standard';
        }

        const res = await openai.images.generate(params);
        const url = res.data?.[0]?.url || (res.data?.[0]?.b64_json ? `data:image/png;base64,${res.data[0].b64_json}` : null);
        if (url) {
          imageUrl = url;
          modelUsed = model;
          console.log(`[OpenAIVisualizerService] Successfully generated image with ${model}!`);
          break;
        }
      } catch (err: any) {
        lastError = err;
        const errMsg = (err?.message || '').toLowerCase();
        console.warn(`[OpenAIVisualizerService] Model ${model} failed:`, err?.message);

        // If it's a hard billing quota limit or rate limit, break immediately
        if (
          err?.status === 429 ||
          err?.status === 402 ||
          errMsg.includes('quota') ||
          errMsg.includes('billing') ||
          errMsg.includes('credit')
        ) {
          break;
        }
      }
    }

    if (!imageUrl) {
      const errMsg = lastError?.message || 'No image was returned from the OpenAI API.';
      const errLower = errMsg.toLowerCase();

      if (
        errLower.includes('credit') ||
        errLower.includes('quota') ||
        errLower.includes('billing') ||
        lastError?.status === 429 ||
        lastError?.status === 402
      ) {
        throw new Error(
          'Your OpenAI account reports $0 active credits or spend limit reached on this Project. Check your project limits at platform.openai.com/settings/organization/limits or enable Simulated Studio mode in Settings.'
        );
      }

      if (lastError?.status === 401 || errLower.includes('incorrect api key') || errLower.includes('invalid api key')) {
        throw new Error(
          'Invalid OpenAI API key. Please check the secret key you pasted into Settings.'
        );
      }

      throw new Error(`OpenAI API error: ${errMsg}`);
    }

    return {
      success: true,
      resultImageUrl: imageUrl,
      promptUsed: detailedPrompt,
      executionTimeMs: Date.now() - startTime,
      isMock: false
    };
  }
}
