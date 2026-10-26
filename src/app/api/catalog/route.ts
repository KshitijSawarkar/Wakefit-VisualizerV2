import { NextRequest, NextResponse } from 'next/server';
import { CatalogService } from '@/services/catalog/catalogService';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category') || 'all';

    const sofas = CatalogService.getSofaCatalog(category);
    const sampleRooms = CatalogService.getSampleRooms();

    return NextResponse.json({
      success: true,
      data: {
        sofas,
        sampleRooms
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch catalog';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
