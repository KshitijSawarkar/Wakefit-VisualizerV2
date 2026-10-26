import { VisualizerRequest, VisualizerResponse } from '@/types/visualizer';

export interface IVisualizerService {
  name: string;
  visualize(request: VisualizerRequest): Promise<VisualizerResponse>;
}
