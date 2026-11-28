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
      id: 'sample-sofa-1',
      name: 'Sofa 1',
      category: 'living',
      dataUrl: '/rooms/Sofa1image.jpg',
      url: '/rooms/Sofa1image.jpg',
      isSample: true
    },
    {
      id: 'sample-sofa-2',
      name: 'Sofa 2',
      category: 'living',
      dataUrl: '/rooms/Sofa2Image.jpg',
      url: '/rooms/Sofa2Image.jpg',
      isSample: true
    },
    {
      id: 'sample-sofa-3',
      name: 'Sofa 3',
      category: 'living',
      dataUrl: '/rooms/Sofa3Images.jpg',
      url: '/rooms/Sofa3Images.jpg',
      isSample: true
    },
    {
      id: 'sample-sofa-4',
      name: 'Sofa 4',
      category: 'living',
      dataUrl: '/rooms/Sofa4Image.jpg',
      url: '/rooms/Sofa4Image.jpg',
      isSample: true
    },
    {
      id: 'sample-sofa-5',
      name: 'Sofa 5',
      category: 'living',
      dataUrl: '/rooms/sofa5Image.jpg',
      url: '/rooms/sofa5Image.jpg',
      isSample: true
    },
    {
      id: 'sample-bed-1',
      name: 'Bed 1',
      category: 'bedroom',
      dataUrl: '/rooms/Bed1Image.jpg',
      url: '/rooms/Bed1Image.jpg',
      isSample: true
    },
    {
      id: 'sample-bed-2',
      name: 'Bed 2',
      category: 'bedroom',
      dataUrl: '/rooms/Bed2Image.jpg',
      url: '/rooms/Bed2Image.jpg',
      isSample: true
    },
    {
      id: 'sample-bed-3',
      name: 'Bed 3',
      category: 'bedroom',
      dataUrl: '/rooms/Bed3image.jpg',
      url: '/rooms/Bed3image.jpg',
      isSample: true
    },
    {
      id: 'sample-bed-4',
      name: 'Bed 4',
      category: 'bedroom',
      dataUrl: '/rooms/Bed4Image.jpg',
      url: '/rooms/Bed4Image.jpg',
      isSample: true
    }
  ];

  const relevantRooms = SAMPLE_ROOMS.filter(r => (mode === 'bed' || mode === 'beds') ? r.category === 'bedroom' : r.category === 'living');

  let responseData;
  if (mode === 'sofa' || mode === 'sofas') {
    responseData = {
      mode: 'sofa',
      totalModels: SOFA_CATALOG.length,
      items: SOFA_CATALOG,
      sampleRooms: relevantRooms
    };
  } else if (mode === 'bed' || mode === 'beds') {
    responseData = {
      mode: 'bed',
      totalModels: BED_CATALOG.length,
      items: BED_CATALOG,
      sampleRooms: relevantRooms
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
