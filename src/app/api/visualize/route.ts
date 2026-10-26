import { NextRequest, NextResponse } from 'next/server';
import { getVisualizerService } from '@/services/ai';
import { VisualizerRequest } from '@/types/visualizer';

export async function POST(req: NextRequest) {
  try {
    const body: VisualizerRequest = await req.json();

    if (!body.roomImage) {
      return NextResponse.json(
        { success: false, error: 'A room image is required to run the visualizer.' },
        { status: 400 }
      );
    }

    if (!body.sofaItem) {
      return NextResponse.json(
        { success: false, error: 'A sofa selection is required to run the visualizer.' },
        { status: 400 }
      );
    }

    const service = getVisualizerService({
      apiKey: body.userApiKey,
      forceMock: body.forceMock
    });

    const result = await service.visualize(body);

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Visualizer failed';
    console.error('API /api/visualize error:', message);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
