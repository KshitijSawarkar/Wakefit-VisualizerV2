import { IVisualizerService } from './IVisualizerService';
import { MockVisualizerService } from './MockVisualizerService';
import { OpenAIVisualizerService } from './OpenAIVisualizerService';

export function getVisualizerService(options?: {
  apiKey?: string;
  forceMock?: boolean;
}): IVisualizerService {
  if (options?.forceMock) {
    return new MockVisualizerService();
  }

  const key = options?.apiKey || process.env.OPENAI_API_KEY;

  if (key && key.trim() !== '' && key !== 'your_openai_api_key_here') {
    return new OpenAIVisualizerService(key);
  }

  // Gracefully fallback to Mock mode if no valid API key is available
  return new MockVisualizerService();
}

export * from './IVisualizerService';
export * from './MockVisualizerService';
export * from './OpenAIVisualizerService';
