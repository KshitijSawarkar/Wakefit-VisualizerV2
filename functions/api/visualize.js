export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const env = context.env || {};
    // Check both context.env (Cloudflare Pages environment) and user-provided key
    const apiKey = body.userApiKey || env.OPENAI_API_KEY;
    const isBed = body.mode === 'bed';

    if (!body.roomImage) {
      return json({ success: false, error: 'A room image is required.' }, 400);
    }

    if (!body.sofaItem) {
      return json({ success: false, error: isBed ? 'A bed selection is required.' : 'A sofa selection is required.' }, 400);
    }

    // Simulation / Mock Mode
    if (body.forceMock) {
      const mockBedImages = [
        'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85',
        'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1200&q=85',
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=85'
      ];
      const mockSofaImages = [
        'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1200&q=85',
        'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
        'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85'
      ];
      const imgList = isBed ? mockBedImages : mockSofaImages;
      return json({
        success: true,
        resultImageUrl: imgList[Math.floor(Math.random() * imgList.length)],
        promptUsed: isBed ? 'Mock Bed Visualization' : 'Mock Sofa Visualization',
        executionTimeMs: 1500,
        isMock: true
      });
    }

    // Live OpenAI Mode: Ensure API key exists
    if (!apiKey || apiKey.trim() === '' || apiKey === 'your_openai_api_key_here') {
      return json({
        success: false,
        error: 'OpenAI API key was not detected in Cloudflare environment or request. Please ensure OPENAI_API_KEY is configured in Cloudflare Pages (under Settings -> Environment variables -> Production & Preview), or enter your key in the app Settings modal.'
      }, 400);
    }

    const startTime = Date.now();

    // Exact Master Prompt for Sofa Visualizer
    const sofaPrompt = `You are a professional interior furniture visualization and photorealistic image-editing AI.

Your task is to replace the existing sofa in the room shown in Image 1 with the exact sofa from Image 2. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa.

### INPUT IMAGES
- Image 1: The original room photograph. This is the base image and must remain unchanged except for the sofa and tasteful aesthetic decor additions.
- Image 2: The reference photograph of the new sofa. It replaces the existing sofa in Image 1.

### PRIMARY OBJECTIVE
Remove the existing sofa from Image 1 (including its cushions and throws) and put the sofa from Image 2 in the same spot, facing the same way. If Image 1 has no sofa, place the new sofa on the floor in the most natural spot. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa. The result must look like the actual sofa has been physically placed inside the original room and photographed there.

### RULE 1: PRESERVE THE ORIGINAL ROOM
Image 1 is the authoritative source for the entire room.
Preserve the original room photograph as faithfully as possible. Do not redesign, regenerate, reinterpret, or radically restyle the room.
Do not change:
- Wall colors, wall textures, wallpaper, or paint.
- Flooring, carpets, tiles, or wooden floors.
- Windows, doors, curtains, or blinds.
- Ceiling, lighting fixtures, or architectural details.
- Existing furniture other than the old sofa: tables, chairs, shelves, or cabinets.
- Paintings, wall art, photographs, mirrors, or decorative objects.
- Plants, lamps, rugs, or other accessories.
- Room layout, proportions, perspective, or camera angle.
- Brightness, exposure, white balance, saturation, or overall color grading of the original room.
- Any other existing element in the room.
Do not remove, move, replace, add, or modify any existing room element, except for removing the old sofa and the minimum necessary overlap where the inserted sofa naturally appears in front of an existing object. Where the old sofa was larger than the new one, fill the uncovered area with the wall and floor that continue around it.
Everything outside the area required to replace the sofa must remain visually identical to Image 1.

### RULE 2: PRESERVE THE EXACT SOFA
Image 2 is the authoritative reference for the sofa's identity and appearance.
Use the actual sofa shown in Image 2. Do not generate a similar sofa, substitute another model, or redesign the furniture.
Preserve the sofa's:
- Exact original color and color variations.
- Upholstery material and fabric texture.
- Leather grain, fabric weave, or other surface characteristics.
- Shape, silhouette, dimensions, and proportions.
- Armrests, backrests, seat cushions, and individual cushion shapes.
- Stitching, seams, piping, buttons, tufting, and decorative details.
- Legs, feet, base, frame, and visible structural components.
- Patterns, prints, and material finishes.
- Number of seats and all distinctive design features.
Do not recolor, beautify, stylize, smooth, redesign, or replace any part of the sofa.
Do not add or remove cushions, pillows, buttons, seams, or other sofa components.
The sofa must remain faithful to Image 2, even if its original color or texture differs from the room's existing color scheme.

### RULE 3: POSITION THE SOFA NATURALLY
Place the sofa where the old sofa stood, in the same orientation.
- Position it on the existing floor.
- Match the room's camera perspective and apparent scale.
- Ensure the sofa's feet or base make realistic contact with the floor.
- Preserve the sofa's original geometry and proportions.
- Do not stretch, squash, warp, or distort the sofa.
- Respect natural foreground-background relationships when the sofa overlaps existing furniture or objects.

### RULE 4: REALISTIC INTEGRATION
Adjust only the visual integration necessary to make the sofa appear physically present in the room.
Permitted adjustments are limited to:
- Resizing the sofa proportionally.
- Positioning and translating the sofa.
- Applying the perspective transformation necessary to align it with the room's viewpoint, provided its geometry and design are preserved.
- Creating realistic contact shadows beneath the sofa.
- Adding subtle, physically plausible shadows immediately around the sofa.
- Accounting for occlusion where the sofa naturally passes behind or in front of existing objects.
- Matching the room's light direction, color temperature, and shading on the sofa so it does not look pasted in, without changing its actual color or material.
Do not apply filters that change its original appearance.

### RULE 5: STRICT EDITING BOUNDARIES
The room image is the base layer. The sofa image is the source object.
Modify only the pixels necessary to remove the old sofa, place and integrate the new one, and enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa. Preserve all other original pixels wherever technically possible.
Do not generate a new room from scratch. Do not recreate the room using AI. Do not replace the original background with a visually similar background.
If a realistic result requires compromising between perfect integration and preserving the original sofa or room, prioritize preserving the original room and the sofa's defining visual characteristics.

### FINAL OUTPUT
Return one high-quality, photorealistic image showing the exact sofa from Image 2 in place of the old sofa in the original room from Image 1. Keep the exact framing of Image 1: no zoom, crop, or camera change. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa.
The final image must satisfy these conditions:
1. The room remains faithful to Image 1.
2. The sofa remains faithful to Image 2.
3. The sofa's original color, upholstery, texture, design, and distinctive features are preserved.
4. Only the sofa replacement, tasteful aesthetic styling elements, and the minimum necessary integration effects are introduced.
5. The image looks realistic rather than like an obvious cut-and-paste collage.
Return only the final edited image.`;

    // Master Prompt for Bed Visualizer (Copied from sofaPrompt with "sofa"/"Sofa" replaced with "Bed")
    const bedPrompt = `You are a professional interior furniture visualization and photorealistic image-editing AI.

Your task is to replace the existing Bed in the room shown in Image 1 with the exact Bed from Image 2. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed.

### INPUT IMAGES
- Image 1: The original room photograph. This is the base image and must remain unchanged except for the Bed and tasteful aesthetic decor additions.
- Image 2: The reference photograph of the new Bed. It replaces the existing Bed in Image 1.

### PRIMARY OBJECTIVE
Remove the existing Bed from Image 1 (including its cushions and throws) and put the Bed from Image 2 in the same spot, facing the same way. If Image 1 has no Bed, place the new Bed on the floor in the most natural spot. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed. The result must look like the actual Bed has been physically placed inside the original room and photographed there.

### RULE 1: PRESERVE THE ORIGINAL ROOM
Image 1 is the authoritative source for the entire room.
Preserve the original room photograph as faithfully as possible. Do not redesign, regenerate, reinterpret, or radically restyle the room.
Do not change:
- Wall colors, wall textures, wallpaper, or paint.
- Flooring, carpets, tiles, or wooden floors.
- Windows, doors, curtains, or blinds.
- Ceiling, lighting fixtures, or architectural details.
- Existing furniture other than the old Bed: tables, chairs, shelves, or cabinets.
- Paintings, wall art, photographs, mirrors, or decorative objects.
- Plants, lamps, rugs, or other accessories.
- Room layout, proportions, perspective, or camera angle.
- Brightness, exposure, white balance, saturation, or overall color grading of the original room.
- Any other existing element in the room.
Do not remove, move, replace, add, or modify any existing room element, except for removing the old Bed and the minimum necessary overlap where the inserted Bed naturally appears in front of an existing object. Where the old Bed was larger than the new one, fill the uncovered area with the wall and floor that continue around it.
Everything outside the area required to replace the Bed must remain visually identical to Image 1.

### RULE 2: PRESERVE THE EXACT BED
Image 2 is the authoritative reference for the Bed's identity and appearance.
Use the actual Bed shown in Image 2. Do not generate a similar Bed, substitute another model, or redesign the furniture.
Preserve the Bed's:
- Exact original color and color variations.
- Upholstery material and fabric texture.
- Leather grain, fabric weave, or other surface characteristics.
- Shape, silhouette, dimensions, and proportions.
- Armrests, backrests, seat cushions, and individual cushion shapes.
- Stitching, seams, piping, buttons, tufting, and decorative details.
- Legs, feet, base, frame, and visible structural components.
- Patterns, prints, and material finishes.
- Number of seats and all distinctive design features.
Do not recolor, beautify, stylize, smooth, redesign, or replace any part of the Bed.
Do not add or remove cushions, pillows, buttons, seams, or other Bed components.
The Bed must remain faithful to Image 2, even if its original color or texture differs from the room's existing color scheme.

### RULE 3: POSITION THE BED NATURALLY
Place the Bed where the old Bed stood, in the same orientation.
- Position it on the existing floor.
- Match the room's camera perspective and apparent scale.
- Ensure the Bed's feet or base make realistic contact with the floor.
- Preserve the Bed's original geometry and proportions.
- Do not stretch, squash, warp, or distort the Bed.
- Respect natural foreground-background relationships when the Bed overlaps existing furniture or objects.

### RULE 4: REALISTIC INTEGRATION
Adjust only the visual integration necessary to make the Bed appear physically present in the room.
Permitted adjustments are limited to:
- Resizing the Bed proportionally.
- Positioning and translating the Bed.
- Applying the perspective transformation necessary to align it with the room's viewpoint, provided its geometry and design are preserved.
- Creating realistic contact shadows beneath the Bed.
- Adding subtle, physically plausible shadows immediately around the Bed.
- Accounting for occlusion where the Bed naturally passes behind or in front of existing objects.
- Matching the room's light direction, color temperature, and shading on the Bed so it does not look pasted in, without changing its actual color or material.
Do not apply filters that change its original appearance.

### RULE 5: STRICT EDITING BOUNDARIES
The room image is the base layer. The Bed image is the source object.
Modify only the pixels necessary to remove the old Bed, place and integrate the new one, and enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed. Preserve all other original pixels wherever technically possible.
Do not generate a new room from scratch. Do not recreate the room using AI. Do not replace the original background with a visually similar background.
If a realistic result requires compromising between perfect integration and preserving the original Bed or room, prioritize preserving the original room and the Bed's defining visual characteristics.

### FINAL OUTPUT
Return one high-quality, photorealistic image showing the exact Bed from Image 2 in place of the old Bed in the original room from Image 1. Keep the exact framing of Image 1: no zoom, crop, or camera change. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed.
The final image must satisfy these conditions:
1. The room remains faithful to Image 1.
2. The Bed remains faithful to Image 2.
3. The Bed's original color, upholstery, texture, design, and distinctive features are preserved.
4. Only the Bed replacement, tasteful aesthetic styling elements, and the minimum necessary integration effects are introduced.
5. The image looks realistic rather than like an obvious cut-and-paste collage.
Return only the final edited image.`;

    const promptUsed = isBed ? bedPrompt : sofaPrompt;

    const [roomBlob, sofaBlob] = await Promise.all([
      toBlob(body.roomImage, 'room'),
      toBlob(body.customSofaImage || body.sofaItem.imageUrl, isBed ? 'bed' : 'sofa')
    ]);

    const model = env.OPENAI_IMAGE_MODEL || 'gpt-image-2.5-sunburst';
    const form = new FormData();
    form.append('model', model);
    form.append('prompt', promptUsed);
    form.append('image[]', roomBlob, 'room.jpg');
    form.append('image[]', sofaBlob, isBed ? 'bed.jpg' : 'sofa.jpg');
    form.append('size', matchSize(body.roomWidth, body.roomHeight));
    form.append('quality', env.OPENAI_IMAGE_QUALITY || 'high');
    // input_fidelity only exists on gpt-image-1.x; 2.x models are high-fidelity by default
    if (model.startsWith('gpt-image-1')) form.append('input_fidelity', 'high');

    const openaiRes = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey.trim()}` },
      body: form
    });
    const resJson = await openaiRes.json();

    if (!openaiRes.ok) {
      const errMsg = resJson.error?.message || `HTTP ${openaiRes.status}`;
      const errCode = resJson.error?.code || '';
      if (errCode === 'insufficient_quota' || errCode === 'billing_hard_limit_reached' || openaiRes.status === 429) {
        return json({ success: false, error: `OpenAI billing/rate limit: ${errMsg}. Add credits at https://platform.openai.com/settings/organization/billing` }, 402);
      }
      return json({ success: false, error: `OpenAI Error: ${errMsg}` }, 400);
    }

    const b64 = resJson.data?.[0]?.b64_json;
    const directUrl = resJson.data?.[0]?.url;
    const resultImageUrl = b64 ? `data:image/png;base64,${b64}` : directUrl;
    if (!resultImageUrl) {
      return json({ success: false, error: 'OpenAI returned no image.' }, 500);
    }
    return json({
      success: true,
      resultImageUrl,
      promptUsed,
      executionTimeMs: Date.now() - startTime,
      isMock: false
    });
  } catch (err) {
    return json({ success: false, error: err.message || 'Server error' }, 500);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  });
}

// Output size with the room photo's exact aspect ratio (~1536x1024 worth of pixels, edges multiple of 16),
// so the result lines up 1:1 with the original. gpt-image-2.x accepts custom WIDTHxHEIGHT.
// ponytail: no 1:3..3:1 aspect clamp; ultra-wide panoramas will be rejected by the API
function matchSize(w, h) {
  if (!w || !h) return 'auto';
  const scale = Math.sqrt((1536 * 1024) / (w * h));
  const r16 = (n) => Math.max(16, Math.round((n * scale) / 16) * 16);
  return `${r16(w)}x${r16(h)}`;
}

function normalizeImageUrl(url) {
  if (!url || typeof url !== 'string') return url;
  const trimmed = url.trim();

  // 1. Google Drive: convert /file/d/ID/view or id=ID into direct download link
  const driveMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }

  // 2. Dropbox: convert dl=0 to raw=1
  if (trimmed.includes('dropbox.com')) {
    return trimmed.replace('dl=0', 'raw=1').replace('?dl=1', '?raw=1');
  }

  return trimmed;
}

function detectImageMime(bytes, headerMime) {
  if (bytes && bytes.length >= 12) {
    // JPEG magic bytes: FF D8 FF
    if (bytes[0] === 0xFF && bytes[1] === 0xD8) return 'image/jpeg';
    // PNG magic bytes: 89 50 4E 47
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return 'image/png';
    // WEBP magic bytes: RIFF .... WEBP
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  }

  // Sanitize header mime
  if (headerMime) {
    const clean = headerMime.split(';')[0].trim().toLowerCase();
    if (clean === 'image/jpeg' || clean === 'image/jpg') return 'image/jpeg';
    if (clean === 'image/png') return 'image/png';
    if (clean === 'image/webp') return 'image/webp';
  }

  // OpenAI strictly supports only image/jpeg, image/png, image/webp
  return 'image/jpeg';
}

async function toBlob(src, label = 'furniture') {
  if (!src) throw new Error(`Missing ${label} image source.`);
  const normalizedSrc = normalizeImageUrl(src);

  if (normalizedSrc.startsWith('data:')) {
    const [meta, b64] = normalizedSrc.split(',');
    const rawType = meta.slice(5, meta.indexOf(';'));
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const safeType = detectImageMime(bytes, rawType);
    return new Blob([bytes], { type: safeType });
  }

  const res = await fetch(normalizedSrc, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'image/jpeg,image/png,image/webp;q=0.9,*/*;q=0.8'
    }
  });

  if (!res.ok) throw new Error(`Could not download ${label} image from URL (HTTP ${res.status})`);

  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);

  // Check if server returned an HTML error page instead of image (e.g. private Google Drive link)
  const headerMime = res.headers.get('content-type') || '';
  if (headerMime.includes('text/html')) {
    if (normalizedSrc.includes('google.com')) {
      throw new Error(`Google Drive returned a webpage instead of the image. Please make sure your Google Drive file is set to: "Anyone with the link can view".`);
    }
    throw new Error(`The ${label} image URL returned an HTML page instead of raw image data.`);
  }

  const safeType = detectImageMime(bytes, headerMime);
  return new Blob([buf], { type: safeType });
}
