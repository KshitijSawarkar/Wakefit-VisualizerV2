// @ts-nocheck
import { SOFA_CATALOG } from '../../src/services/catalog/sofaCatalogData';
import { BED_CATALOG } from '../../src/services/catalog/bedCatalogData';

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const mode = (url.searchParams.get('mode') || url.searchParams.get('type') || 'all').toLowerCase();

  const SAMPLE_ROOMS = [
    {
      id: 'sample-room-1',
      name: 'Sunlit Hardwood Living Room',
      dataUrl: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85',
      isSample: true
    },
    {
      id: 'sample-room-2',
      name: 'Modern Industrial Loft',
      dataUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
      isSample: true
    },
    {
      id: 'sample-room-3',
      name: 'Minimalist Bright Apartment',
      dataUrl: 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=85',
      isSample: true
    }
  ];

  let responseData;
  if (mode === 'sofa' || mode === 'sofas') {
    responseData = {
      mode: 'sofa',
      totalModels: SOFA_CATALOG.length,
      items: SOFA_CATALOG,
      sampleRooms: SAMPLE_ROOMS
    };
  } else if (mode === 'bed' || mode === 'beds') {
    responseData = {
      mode: 'bed',
      totalModels: BED_CATALOG.length,
      items: BED_CATALOG,
      sampleRooms: SAMPLE_ROOMS
    };
  } else {
    responseData = {
      mode: 'all',
      sofas: {
        totalModels: SOFA_CATALOG.length,
        items: SOFA_CATALOG
      },
      beds: {
        totalModels: BED_CATALOG.length,
        items: BED_CATALOG
      },
      sampleRooms: SAMPLE_ROOMS
    };
  }

  return new Response(JSON.stringify({ success: true, data: responseData }), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }
  });
}
