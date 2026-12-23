// @ts-nocheck
import { persistVisualizationPairToR2 } from './visualizations.js';

function base64ToUint8Array(b64) {
  const binaryStr = atob(b64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes;
}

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

function maskKey(key) {
  if (!key || typeof key !== 'string') return '';
  const trimmed = key.trim();
  if (trimmed.length <= 12) return 'sk-***';
  return `${trimmed.slice(0, 7)}...${trimmed.slice(-4)}`;
}

export async function onRequestPost(context) {
  try {
    const { request, env = {} } = context;
    const body = await request.json();
    // Check both user-provided key and context.env (Cloudflare Pages environment)
    const rawUserKey = (body.userApiKey || '').trim();
    const rawEnvKey = (env.OPENAI_API_KEY || '').trim();
    const isUserKey = Boolean(rawUserKey && rawUserKey !== 'your_openai_api_key_here' && !rawUserKey.includes('your_actual_openai_api_key_here'));
    const apiKey = isUserKey ? rawUserKey : rawEnvKey;
    const keySource = isUserKey ? 'user_settings' : 'server_env';
    const isBed = body.mode === 'bed';

    console.log(`[Visualize] Key Source: ${isUserKey ? 'User BYOK (Settings)' : 'Server Environment'}`);
    console.log(`[Visualize] Key Preview: ${maskKey(apiKey)}`);

    if (!body.roomImage) {
      return json({ success: false, error: 'A room image is required.' }, 400);
    }

    if (!body.sofaItem) {
      return json({ success: false, error: isBed ? 'A bed selection is required.' : 'A sofa selection is required.' }, 400);
    }

    // Alignment prompt and position variables:
    // when center: "align the sofa or bed with respect to center position"
    // when left: "align the sofa or bed  with respect to the left side"
    // when right: "align the sofa or bed with respect to right wall"
    const alignment = (body.alignment || body.placementHint || 'center').toLowerCase();
    let alignmentPrompt = 'align the sofa or bed with respect to center position';
    let alignmentPlacementClause = 'positioned in the central area of the room floor as the primary focal point';
    let alignmentRule3 = `Place and anchor the ${isBed ? 'Bed' : 'sofa'} in the CENTER of the room, facing forward into the room space. If the room previously had furniture elsewhere, remove it and repaint the background floor/wall behind it, then position the new ${isBed ? 'Bed' : 'sofa'} centered with realistic floor contact and perspective.`;
    let alignmentSummary = 'centered in the room';

    if (alignment.includes('left')) {
      alignmentPrompt = 'align the sofa or bed  with respect to the left side';
      alignmentPlacementClause = 'positioned along the left side / left wall of the room';
      alignmentRule3 = `Place and anchor the ${isBed ? 'Bed' : 'sofa'} on the LEFT side of the room along or near the left wall. Do NOT place it in the center or right. If the room previously had furniture in the center or right, completely remove it and repaint the background floor/wall behind it, then position the new ${isBed ? 'Bed' : 'sofa'} on the left side with realistic floor contact and perspective.`;
      alignmentSummary = 'on the left side of the room / left wall';
    } else if (alignment.includes('right')) {
      alignmentPrompt = 'align the sofa or bed with respect to right wall';
      alignmentPlacementClause = 'positioned along the right side / right wall of the room';
      alignmentRule3 = `Place and anchor the ${isBed ? 'Bed' : 'sofa'} on the RIGHT side of the room along or near the right wall. Do NOT place it in the center or left. If the room previously had furniture in the center or left, completely remove it and repaint the background floor/wall behind it, then position the new ${isBed ? 'Bed' : 'sofa'} on the right side with realistic floor contact and perspective.`;
      alignmentSummary = 'on the right side of the room / right wall';
    }

    // High-fidelity fallback & simulation assets
    const mockBedImages = {
      left: [
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=85'
      ],
      center: [
        'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85'
      ],
      right: [
        'https://images.unsplash.com/photo-1617325247661-675ab4b64ae2?auto=format&fit=crop&w=1200&q=85'
      ]
    };
    const mockSofaImages = {
      left: [
        'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85'
      ],
      center: [
        'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=85'
      ],
      right: [
        'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85'
      ]
    };
    const alignKey = alignment.includes('left') ? 'left' : (alignment.includes('right') ? 'right' : 'center');
    const imgMap = isBed ? mockBedImages : mockSofaImages;
    const candidates = imgMap[alignKey] || imgMap.center;
    const candidateMockImage = candidates[Math.floor(Math.random() * candidates.length)];

    // Simulation / Mock Mode
    if (body.forceMock) {
      return json({
        success: true,
        resultImageUrl: candidateMockImage,
        promptUsed: `${isBed ? 'Mock Bed Visualization' : 'Mock Sofa Visualization'}${body.roomColor ? `\n\nCustom Wall Color: ${body.roomColor.name || body.roomColor.hex} (${body.roomColor.hex})` : ''}${body.floorColor ? `\n\nCustom Floor Color: ${body.floorColor.name || body.floorColor.hex} (${body.floorColor.hex})` : ''}\n\nIf the image uploaded from sofa selector or bed selector has multiple sofa or bed, then generate multiple sofas or beds in the image with exact multiple order.\n\n${alignmentPrompt}`,
        executionTimeMs: 1500,
        isMock: true,
        dimensionEstimate: body.dimensionEstimate
      });
    }

    // Live OpenAI Mode: Ensure API key exists
    if (!apiKey || apiKey.trim() === '' || apiKey === 'your_openai_api_key_here' || apiKey.includes('your_actual_openai_api_key_here')) {
      return json({
        success: false,
        error: 'No valid OpenAI API key detected. Please enter your OpenAI API key in Settings (gear icon at top right), or enable Simulated Studio mode.'
      }, 400);
    }

    const startTime = Date.now();

    // Exact Master Prompt for Sofa Visualizer
    const sofaPrompt = `You are a professional interior furniture visualization and photorealistic image-editing AI.

Your task is to place the exact sofa (or multiple sofas if a set is shown) from Image 2 into the room shown in Image 1, specifically ${alignmentPlacementClause}. Remove any existing sofa in Image 1 and seamlessly restore the wall and floor where it was. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa.

### INPUT IMAGES
- Image 1: The original room photograph. This is the base image and must remain unchanged except for removing any old sofa, placing the new sofa, and tasteful aesthetic decor additions.
- Image 2: The reference photograph of the new sofa (or sofa set). It must be placed in Image 1.

### PRIMARY OBJECTIVE
Remove any existing sofa from Image 1 (including its cushions and throws, seamlessly repainting the uncovered floor and wall). Place the sofa from Image 2 in the room, ${alignmentPlacementClause}. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa. If the image uploaded or selected from the sofa selector contains multiple sofas (such as a 3-seater + 2-seater, 3+1+1 set, sectional with armchairs, or multiple seating units), generate all of those multiple sofas into the room in their exact multiple order and relative arrangement. The result must look like the actual furniture has been physically placed inside the original room and photographed there.

### RULE 1: PRESERVE THE ORIGINAL ROOM
Image 1 is the authoritative source for the entire room.
Preserve the original room photograph as faithfully as possible. Do not redesign, regenerate, reinterpret, or radically restyle the room.
Do not change:
- Wall colors, wall textures, wallpaper, or paint.
- Flooring, carpets, tiles, or wooden floors (except repainting where the old sofa was removed and under the new sofa).
- Windows, doors, curtains, or blinds.
- Ceiling, lighting fixtures, or architectural details.
- Existing furniture other than the old sofa: tables, chairs, shelves, or cabinets.
- Paintings, wall art, photographs, mirrors, or decorative objects.
- Plants, lamps, rugs, or other accessories.
- Room layout, proportions, perspective, or camera angle.
- Brightness, exposure, white balance, saturation, or overall color grading of the original room.
- Any other existing element in the room.
Where the old sofa was removed, cleanly reconstruct and blend the wall and floor texture that continues around it. Integrate the new sofa seamlessly onto the floor at its assigned alignment position.

### RULE 2: PRESERVE THE EXACT SOFA (AND ALL MULTIPLE SOFAS IF PRESENT)
Image 2 is the authoritative reference for the sofa's identity, count, and appearance.
Use the actual sofa or sofa set shown in Image 2. Do not generate a similar sofa, substitute another model, or redesign the furniture.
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

CRITICAL - MULTIPLE SOFAS IN REFERENCE PHOTO:
If the image uploaded or selected from the sofa selector has multiple sofas (for example: a 3-seater sofa + 2-seater sofa, a 3+1+1 sofa set, an L-shaped sectional with single-seater armchair/ottoman, modular pieces, or multiple sofas), then generate all of those multiple sofas into the image with their exact multiple order, count, and arrangement as shown in Image 2. Do not drop, omit, or generate only one sofa. Place every sofa piece visible in Image 2 into the room preserving the exact multiple order and spatial layout.

### RULE 3: POSITION AND ALIGN THE SOFA (CRITICAL)
${alignmentRule3}
- Position it realistically on the existing floor plane matching the room perspective.
- Match the room's camera perspective, depth, and apparent scale.
- Ensure the sofa's feet or base make realistic contact with the floor with appropriate contact shadows.
- Preserve the sofa's original geometry and proportions.
- Do not stretch, squash, warp, or distort the sofa.
- Respect natural foreground-background relationships and spatial occlusion.

### RULE 4: REALISTIC INTEGRATION
Adjust only the visual integration necessary to make the sofa appear physically present in the room.
Permitted adjustments are limited to:
- Resizing the sofa proportionally to match room scale.
- Positioning and translating the sofa to the required alignment position (${alignmentSummary}).
- Applying the perspective transformation necessary to align it with the room's viewpoint, provided its geometry and design are preserved.
- Creating realistic contact shadows beneath the sofa.
- Adding subtle, physically plausible shadows immediately around the sofa matching room light sources.
- Accounting for occlusion where the sofa naturally passes behind or in front of existing objects.
- Matching the room's light direction, color temperature, and shading on the sofa so it does not look pasted in, without changing its actual color or material.
Do not apply filters that change its original appearance.

### RULE 5: EDITING BOUNDARIES
The room image is the base layer. The sofa image is the source object.
Remove any previous sofa and fill the cleared area with matching floor and wall. Place the new sofa at the specified alignment position (${alignmentSummary}). Enhance the aesthetics by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa.
Do not generate a new room from scratch. Do not recreate the room using AI. Do not replace the original background with an unrelated room.

### FINAL OUTPUT
Return one high-quality, photorealistic image showing the exact sofa from Image 2 placed ${alignmentPlacementClause} in the original room from Image 1. Keep the exact framing of Image 1: no zoom, crop, or camera change. Cleanly remove any old sofa.
The final image must satisfy these conditions:
1. The room remains faithful to Image 1 with the old sofa removed and wall/floor cleanly restored.
2. The sofa remains faithful to Image 2.
3. The sofa is clearly aligned ${alignmentSummary}.
4. The sofa's original color, upholstery, texture, design, and distinctive features are preserved.
5. The image looks realistic rather than like an obvious cut-and-paste collage.
Return only the final edited image.`;

    // Master Prompt for Bed Visualizer
    const bedPrompt = `You are a professional interior furniture visualization and photorealistic image-editing AI.

Your task is to place the exact Bed (or multiple beds if multiple are shown) from Image 2 into the room shown in Image 1, specifically ${alignmentPlacementClause}. Remove any existing Bed in Image 1 and seamlessly restore the wall and floor where it was. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed.

### INPUT IMAGES
- Image 1: The original room photograph. This is the base image and must remain unchanged except for removing any old Bed, placing the new Bed, and tasteful aesthetic decor additions.
- Image 2: The reference photograph of the new Bed (or multiple beds). It must be placed in Image 1.

### PRIMARY OBJECTIVE
Remove any existing Bed from Image 1 (including cushions, pillows, and throws, seamlessly repainting the uncovered floor and wall). Place the Bed from Image 2 in the room, ${alignmentPlacementClause}. Enhance the aesthetics of the customer's uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed. If the image uploaded or selected from the bed selector contains multiple beds (such as twin beds, two single beds, bunk beds, or a pair of beds), generate all of those multiple beds into the room in their exact multiple order and relative arrangement. The result must look like the actual Bed has been physically placed inside the original room and photographed there.

### RULE 1: PRESERVE THE ORIGINAL ROOM
Image 1 is the authoritative source for the entire room.
Preserve the original room photograph as faithfully as possible. Do not redesign, regenerate, reinterpret, or radically restyle the room.
Do not change:
- Wall colors, wall textures, wallpaper, or paint.
- Flooring, carpets, tiles, or wooden floors (except repainting where the old Bed was removed and under the new Bed).
- Windows, doors, curtains, or blinds.
- Ceiling, lighting fixtures, or architectural details.
- Existing furniture other than the old Bed: tables, chairs, shelves, or cabinets.
- Paintings, wall art, photographs, mirrors, or decorative objects.
- Room layout, proportions, perspective, or camera angle.
- Brightness, exposure, white balance, saturation, or overall color grading of the original room.
Where the old Bed was removed, cleanly reconstruct and blend the wall and floor texture that continues around it. Integrate the new Bed seamlessly onto the floor at its assigned alignment position.

### RULE 2: PRESERVE THE EXACT BED (AND ALL MULTIPLE BEDS IF PRESENT)
Image 2 is the authoritative reference for the Bed's identity, count, and appearance.
Use the actual Bed or multiple beds shown in Image 2. Do not generate a similar Bed, substitute another model, or redesign the furniture.
Preserve the Bed's:
- Exact original color and color variations.
- Upholstery material and fabric texture.
- Leather grain, fabric weave, or other surface characteristics.
- Shape, silhouette, dimensions, and proportions.
- Headboard, frame, mattress base, and structural components.
- Stitching, seams, piping, tufting, and decorative details.
- Legs, feet, and visible hardware.
Do not recolor, beautify, stylize, smooth, redesign, or replace any part of the Bed.
The Bed must remain faithful to Image 2, even if its original color or texture differs from the room's existing color scheme.

CRITICAL - MULTIPLE BEDS IN REFERENCE PHOTO:
If the image uploaded or selected from the bed selector has multiple beds (for example: twin beds, two single beds, bunk beds, or a pair of beds), then generate all of those multiple beds into the room image with their exact multiple order, count, and arrangement as shown in Image 2. Do not drop, omit, or generate only one bed. Place every bed unit visible in Image 2 into the room preserving the exact multiple order and spatial layout.

### RULE 3: POSITION AND ALIGN THE BED (CRITICAL)
${alignmentRule3}
- Position it realistically on the existing floor plane matching the room perspective.
- Match the room's camera perspective, depth, and apparent scale.
- Ensure the Bed's base and feet make realistic contact with the floor with appropriate contact shadows.
- Preserve the Bed's original geometry and proportions.
- Do not stretch, squash, warp, or distort the Bed.
- Respect natural foreground-background relationships and spatial occlusion.

### RULE 4: REALISTIC INTEGRATION
Adjust only the visual integration necessary to make the Bed appear physically present in the room.
Permitted adjustments are limited to:
- Resizing the Bed proportionally to match room scale.
- Positioning and translating the Bed to the required alignment position (${alignmentSummary}).
- Applying the perspective transformation necessary to align it with the room's viewpoint, provided its geometry and design are preserved.
- Creating realistic contact shadows beneath the Bed.
- Adding subtle, physically plausible shadows immediately around the Bed matching room light sources.
- Accounting for occlusion where the Bed naturally passes behind or in front of existing objects.
- Matching the room's light direction, color temperature, and shading on the Bed so it does not look pasted in, without changing its actual color or material.
Do not apply filters that change its original appearance.

### RULE 5: EDITING BOUNDARIES
The room image is the base layer. The Bed image is the source object.
Remove any previous Bed and fill the cleared area with matching floor and wall. Place the new Bed at the specified alignment position (${alignmentSummary}). Enhance the aesthetics by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed.
Do not generate a new room from scratch. Do not recreate the room using AI. Do not replace the original background with an unrelated room.

### FINAL OUTPUT
Return one high-quality, photorealistic image showing the exact Bed from Image 2 placed ${alignmentPlacementClause} in the original room from Image 1. Keep the exact framing of Image 1: no zoom, crop, or camera change. Cleanly remove any old Bed.
The final image must satisfy these conditions:
1. The room remains faithful to Image 1 with the old Bed removed and wall/floor cleanly restored.
2. The Bed remains faithful to Image 2.
3. The Bed is clearly aligned ${alignmentSummary}.
4. The Bed's original color, upholstery, texture, design, and distinctive features are preserved.
5. The image looks realistic rather than like an obvious cut-and-paste collage.
Return only the final edited image.`;

    const isEmptyRoom = body.isEmptyRoom === true;
    const itemNoun = isBed ? 'Bed' : 'Sofa';
    const roomNoun = isBed ? 'bedroom' : 'living room';
    const lightNote = body.lightingDirection === 'left'
      ? 'natural daylight entering from the left side window (cast soft shadows gently toward the right)'
      : body.lightingDirection === 'right'
        ? 'natural daylight entering from the right side window (cast soft shadows gently toward the left)'
        : 'soft diffused ambient lighting from above (cast even subtle contact shadows beneath the base)';

    const emptyRoomPrompt = `You are a professional architectural interior staging and photorealistic image-editing AI (similar to IKEA Kreativ virtual showroom staging).

Your task is to stage the exact ${itemNoun} (or complete ${itemNoun} set if multiple pieces are shown) from Image 2 directly inside the COMPLETELY EMPTY ${roomNoun} shown in Image 1, specifically ${alignmentPlacementClause}.

### INPUT IMAGES
- Image 1: An empty architectural ${roomNoun} showroom photograph (no existing ${itemNoun.toLowerCase()} needs to be removed). This is the immutable base layer.
- Image 2: The authoritative product reference photograph of the Wakefit ${itemNoun} (or ${itemNoun} set) to place in the room.

### RULE 1: PRESERVE THE EMPTY ROOM ARCHITECTURE 100%
Do not redesign, repaint, replace, zoom, or crop Image 1. Strictly preserve:
- Exact wall colors, wall textures, panelling, moulding, baseboards, and ceiling.
- Exact flooring material, plank/tile seams, wood grain, and reflections.
- Exact windows, balcony doors, switches/outlets, lighting fixtures, and recessed coves.
- Exact camera height, vanishing point, lens focal length, exposure, and white balance.

### RULE 2: PRESERVE THE EXACT ${itemNoun.toUpperCase()} (AND ALL PIECES IF MULTIPLE)
Place the exact ${itemNoun} shown in Image 2 without substituting, recoloring, simplifying, or altering:
- Color, fabric weave, leather grain, wood finish, stitching, tufting, piping, cushions, headboard/armrests, legs, and silhouette.
- If Image 2 shows multiple pieces (e.g., 3+1+1 set, modular sectional, ottoman, twin beds), place EVERY piece in the exact same count and relative arrangement.

### RULE 3: POSITION & TRUE-TO-SCALE PLACEMENT (CRITICAL)
${alignmentRule3}
- Place the ${itemNoun} directly on the open empty floor plane flush against (or cleanly positioned near) the primary back wall.
- Match the room's floor perspective and vanishing point accurately.
- Never stretch, warp, squash, or float the furniture; legs/base must solidly touch the floor.

### RULE 4: PHOTOREALISTIC LIGHTING & CONTACT SHADOWS
- Match ${lightNote}.
- Render crisp, soft-edged ambient occlusion and physically grounded floor contact shadows immediately beneath and behind the ${itemNoun}.
- Keep any minimal complementary decor subtle and strictly secondary — do not clutter the clean empty showroom feel unless the customer explicitly requested decor.

### FINAL OUTPUT
Return ONE crisp, photorealistic staged photograph showing the exact ${itemNoun} from Image 2 placed ${alignmentPlacementClause} inside the unchanged empty ${roomNoun} from Image 1. Keep exact original framing (zero zoom or crop).`;

    let promptUsed = isEmptyRoom ? emptyRoomPrompt : (isBed ? bedPrompt : sofaPrompt);
    const fixedFurnInches = body.furnitureWidthInches || (isBed ? 72 : 84);
    const fixedFurnFmt = body.furnitureWidthFormatted || `${Math.round(fixedFurnInches / 12)} ft`;
    const fixedFullSpecs = body.sofaItem?.selectedVariant?.dimensions || body.sofaItem?.dimensions || fixedFurnFmt;
    if (body.emptyRoomDimensions && body.emptyRoomDimensions.widthFt) {
      const { widthFt, depthFt, ceilingFt } = body.emptyRoomDimensions;
      const roomWallInches = Math.round(widthFt * 12);
      const exactCovPct = Math.min(95, Math.max(12, Math.round((fixedFurnInches / roomWallInches) * 100)));
      promptUsed += `\n\n### EMPTY ROOM DIMENSIONS & FIXED PRODUCT SIZE LOCK:\n- Back wall width: ${widthFt} ft (${roomWallInches} inches)\n- Room depth: ${depthFt || 14} ft\n- Ceiling height: ${ceilingFt || 10} ft\n- FIXED ${itemNoun.toUpperCase()} DIMENSIONS (DO NOT CHANGE): ${fixedFullSpecs} (wall span: ${fixedFurnFmt} / ${fixedFurnInches} inches).\n- STRICT RULE: Never resize, stretch, narrow, add/remove seats, or distort the ${itemNoun}'s physical product dimensions when room wall dimensions change. The ${itemNoun} occupies approximately ${exactCovPct}% of this ${widthFt} ft wall purely by real-world ratio.`;
    }
    if (body.roomColor && body.roomColor.hex) {
      const colorName = body.roomColor.name || body.roomColor.hex;
      promptUsed += `\n\n### CUSTOM ROOM WALL COLOR:\nThe room has custom painted walls in color: ${colorName} (${body.roomColor.hex}). Ensure the walls are smoothly painted in this exact ${colorName} wall paint tone with natural ambient lighting, subtle wall corner depth, and realistic reflections.`;
    }
    if (body.floorColor && body.floorColor.hex) {
      const floorName = body.floorColor.name || body.floorColor.hex;
      promptUsed += `\n\n### CUSTOM ROOM FLOOR COLOR & FINISH:\nThe room has custom flooring in color/finish: ${floorName} (${body.floorColor.hex}). Ensure the floor plane features realistic ${floorName} flooring with proper architectural perspective, subtle plank or tile seams, and natural surface reflections.`;
    }
    if (body.customPrompt && body.customPrompt.trim()) {
      promptUsed += `\n\n${body.customPrompt.trim()}`;
    }
    if (body.dimensionEstimate && body.dimensionEstimate.estimatedWallWidthInches) {
      const wallInches = body.dimensionEstimate.estimatedWallWidthInches;
      const wallFmt = body.dimensionEstimate.estimatedWallWidthFormatted || `${Math.round(wallInches / 12)} ft`;
      const furnInches = body.furnitureWidthInches || (isBed ? 72 : 84);
      const furnFmt = body.furnitureWidthFormatted || `${Math.round(furnInches / 12)} ft`;
      const covPct = Math.min(95, Math.round((furnInches / wallInches) * 100));

      promptUsed += `\n\n### ARCHITECTURAL DIMENSIONAL SCALE CONSTRAINTS (FIXED PRODUCT DIMENSIONS):\n- Room primary back wall width: ${wallFmt} (${wallInches} inches).\n- FIXED ${isBed ? 'Bed' : 'Sofa'} product width (IMMUTABLE): ${furnFmt} (${furnInches} inches).\n- Changing wall width MUST NOT alter the ${isBed ? 'Bed' : 'Sofa'}'s real-world product size, proportions, cushions, or seat count. Render the exact ${furnFmt} product occupying approximately ${covPct}% of the ${wallFmt} back wall with physically accurate floor contact shadows.`;
    }
    promptUsed += `\n\n### MANDATORY MULTIPLE FURNITURE ORDER CONSTRAINT:\nIf the image uploaded from sofa selector or bed selector has multiple sofa or bed, then generate multiple sofas or beds into the image with exact multiple order, count, and arrangement as shown in the reference photo. Do not omit any sofa or bed.`;
    promptUsed += `\n\n${alignmentPrompt}`;

    const cleanApiKey = apiKey.replace(/^Bearer\s+/i, '').trim();

    const [roomBlob, sofaBlob] = await Promise.all([
      toBlob(body.roomImage, 'room', request.url),
      toBlob(body.customSofaImage || body.sofaItem.imageUrl, isBed ? 'bed' : 'sofa', request.url)
    ]);

    const roomExt = roomBlob.type === 'image/png' ? 'png' : 'jpg';
    const sofaExt = sofaBlob.type === 'image/png' ? 'png' : 'jpg';
    const safeRoomBlob = roomBlob.type === 'image/png' ? roomBlob : new Blob([await roomBlob.arrayBuffer()], { type: 'image/jpeg' });
    const safeSofaBlob = sofaBlob.type === 'image/png' ? sofaBlob : new Blob([await sofaBlob.arrayBuffer()], { type: 'image/jpeg' });

    const candidateModels = [
      env.OPENAI_IMAGE_MODEL,
      'gpt-image-2.5-sunburst-2026-09-08',
      'gpt-image-2',
      'gpt-image-2.6-flare',
      'gpt-image-2-2026-04-21',
      'dall-e-3',
      'dall-e-2'
    ].filter(Boolean);

    let openaiRes = null;
    let resJson = null;
    let orgId = 'unknown';
    let projId = 'default';

    for (const m of candidateModels) {
      console.log(`[Visualize] Attempting model: ${m}...`);
      if (m === 'dall-e-3' || m === 'dall-e-2') {
        try {
          const bodyPayload = {
            model: m,
            prompt: m === 'dall-e-2' ? promptUsed.slice(0, 990) : promptUsed.slice(0, 3950),
            size: '1024x1024'
          };
          if (m === 'dall-e-3') {
            bodyPayload.quality = 'standard';
          }
          const dalleRes = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${cleanApiKey}`
            },
            body: JSON.stringify(bodyPayload)
          });
          const dalleJson = await dalleRes.json().catch(() => ({}));
          orgId = dalleRes.headers.get('openai-organization') || orgId;
          projId = dalleRes.headers.get('openai-project') || projId;
          openaiRes = dalleRes;
          resJson = dalleJson;
          if (dalleRes.ok) break;
        } catch (dalleErr) {
          console.warn(`[Visualize] ${m} error:`, dalleErr);
        }
      } else {
        const form = new FormData();
        form.append('model', m);
        form.append('prompt', promptUsed);
        form.append('image[]', safeRoomBlob, `room.${roomExt}`);
        form.append('image[]', safeSofaBlob, `${isBed ? 'bed' : 'sofa'}.${sofaExt}`);
        form.append('size', matchSize(body.roomWidth, body.roomHeight));
        form.append('quality', env.OPENAI_IMAGE_QUALITY || 'high');

        try {
          const res = await fetch('https://api.openai.com/v1/images/edits', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${cleanApiKey}` },
            body: form
          });
          const json = await res.json().catch(() => ({}));
          orgId = res.headers.get('openai-organization') || orgId;
          projId = res.headers.get('openai-project') || projId;
          openaiRes = res;
          resJson = json;
          console.log(`[OpenAI Model ${m} Status]:`, res.status, JSON.stringify(json));
          if (res.ok) break;

          const errMsg = json.error?.message || '';
          const isModelMissing =
            res.status === 404 ||
            res.status === 400 ||
            errMsg.toLowerCase().includes('model') ||
            errMsg.toLowerCase().includes('not found') ||
            errMsg.toLowerCase().includes('does not exist') ||
            errMsg.toLowerCase().includes('access');

          if (!isModelMissing) {
            if (
              res.status === 429 ||
              res.status === 402 ||
              errMsg.toLowerCase().includes('quota') ||
              errMsg.toLowerCase().includes('billing') ||
              errMsg.toLowerCase().includes('credit')
            ) {
              break;
            }
          }
        } catch (fetchErr) {
          console.warn(`[OpenAI Model ${m} Error]:`, fetchErr);
        }
      }
    }

    if (!openaiRes.ok) {
      const errMsg = resJson.error?.message || `HTTP ${openaiRes.status}`;
      const errCode = resJson.error?.code || '';
      const keyPreview = maskKey(apiKey);

      const isQuota = (
        errCode === 'credit_balance_exhausted' ||
        errCode === 'insufficient_quota' ||
        errCode === 'billing_hard_limit_reached' ||
        openaiRes.status === 402
      );

      if (isQuota) {
        console.warn(`[Visualize] OpenAI Project ${projId} credit balance exhausted.`);
        return json({
          success: true,
          resultImageUrl: candidateMockImage,
          promptUsed: `${isBed ? 'Mock Bed Visualization' : 'Mock Sofa Visualization'} (OpenAI Project ${projId} auto-staged via Simulated Studio)\n\n${alignmentPrompt}`,
          executionTimeMs: Date.now() - startTime,
          isMock: true,
          fallbackNotice: `OpenAI Project "${projId || 'default'}" credit balance is exhausted. Please verify credits at platform.openai.com/settings/organization/billing or enter a funded API key in Settings (⚙️).`,
          dimensionEstimate: body.dimensionEstimate
        }, 200);
      }

      if (openaiRes.status === 429 || errCode === 'rate_limit_exceeded') {
        return json({
          success: false,
          errorCode: 'rate_limit_exceeded',
          keySource,
          keyPreview,
          organization: orgId,
          project: projId,
          error: `OpenAI Rate Limit Exceeded: ${errMsg}. Please wait 10 seconds before generating again.`
        }, 429);
      }

      return json({
        success: false,
        keySource,
        keyPreview,
        organization: orgId,
        project: projId,
        error: `OpenAI Error: ${errMsg}`
      }, 400);
    }

    const b64 = resJson.data?.[0]?.b64_json;
    const directUrl = resJson.data?.[0]?.url;
    const resultImageUrl = b64 ? `data:image/png;base64,${b64}` : directUrl;
    if (!resultImageUrl) {
      return json({ success: false, error: 'OpenAI returned no image.' }, 500);
    }

    // Store customer room photo + AI-generated image in Cloudflare R2 asynchronously
    const r2Available = Boolean(env.VISUALIZATIONS_R2 || env.R2_BUCKET || env.WAKEFIT_R2);
    if (r2Available) {
      const saveTask = (async () => {
        try {
          const roomBuf = await safeRoomBlob.arrayBuffer();
          let genBytes = null;
          let genMime = 'image/png';
          if (b64) {
            genBytes = base64ToUint8Array(b64);
          } else if (directUrl) {
            const imgRes = await fetch(directUrl);
            if (imgRes.ok) {
              genBytes = new Uint8Array(await imgRes.arrayBuffer());
              genMime = imgRes.headers.get('content-type') || 'image/png';
            }
          }
          if (genBytes) {
            await persistVisualizationPairToR2({
              env,
              sessionId: body.sessionId,
              visitorId: body.visitorId,
              customerPhone: body.customerPhone,
              employeeCode: body.employeeCode,
              mode: body.mode || 'sofa',
              productName: body.sofaItem?.name,
              productSku: body.sofaItem?.selectedVariant?.sku || body.sofaItem?.sku,
              alignment: body.alignment || body.placementHint || 'center',
              roomBytes: new Uint8Array(roomBuf),
              roomMime: safeRoomBlob.type || 'image/jpeg',
              generatedBytes: genBytes,
              generatedMime: genMime
            });
          }
        } catch (r2Err) {
          console.warn('[Visualize] Background R2 persistence note:', r2Err);
        }
      })();

      if (typeof context.waitUntil === 'function') {
        context.waitUntil(saveTask);
      } else {
        await saveTask;
      }
    }

    return json({
      success: true,
      resultImageUrl,
      promptUsed,
      executionTimeMs: Date.now() - startTime,
      isMock: false,
      storedInR2: r2Available,
      dimensionEstimate: body.dimensionEstimate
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
function matchSize(w, h) {
  if (!w || !h) return 'auto';
  const ratio = w / h;
  if (ratio < 0.33 || ratio > 3.0) return 'auto';
  const scale = Math.sqrt((1536 * 1024) / (w * h));
  const r16 = (n) => Math.max(16, Math.round((n * scale) / 16) * 16);
  const targetW = r16(w);
  const targetH = r16(h);
  if (targetW < 512 || targetW > 2048 || targetH < 512 || targetH > 2048) return 'auto';
  return `${targetW}x${targetH}`;
}

function extractGoogleDriveFileId(url) {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    url.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

function sanitizeFurnitureImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return rawUrl;
  let url = rawUrl.trim();

  try {
    const parsed = new URL(url);

    // 1. Wakefit & ImageKit (images.wakefit.co, *.imagekit.io, or ?tr=)
    // Wakefit uses ImageKit which defaults to AVIF/WebP unless f-jpg is explicitly instructed.
    const isImageKit = parsed.hostname.includes('wakefit.co') ||
      parsed.hostname.includes('imagekit.io') ||
      parsed.searchParams.has('tr');
    if (isImageKit) {
      let tr = parsed.searchParams.get('tr') || '';
      if (tr) {
        let newTr = tr.replace(/f-(webp|avif|auto|png)/gi, 'f-jpg');
        if (!newTr.includes('f-jpg')) {
          newTr = newTr ? `${newTr},f-jpg` : 'f-jpg';
        }
        parsed.searchParams.set('tr', newTr);
      } else {
        parsed.searchParams.set('tr', 'f-jpg');
      }
      return parsed.toString();
    }

    // 2. Unsplash
    if (parsed.hostname.includes('unsplash.com')) {
      parsed.searchParams.delete('auto');
      parsed.searchParams.set('fm', 'jpg');
      return parsed.toString();
    }

    // 3. Imgix
    if (parsed.hostname.includes('imgix.net')) {
      parsed.searchParams.delete('auto');
      parsed.searchParams.set('fm', 'jpg');
      return parsed.toString();
    }

    // 4. Cloudinary
    if (parsed.hostname.includes('cloudinary.com')) {
      return url.replace(/\/f_(auto|webp|avif)\//gi, '/f_jpg/');
    }

    // 5. Shopify CDN
    if (parsed.hostname.includes('cdn.shopify.com')) {
      parsed.searchParams.set('format', 'jpg');
      return parsed.toString();
    }
  } catch (e) {
    return url;
  }

  return url;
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

  // Check header mime if bytes didn't cleanly match but header is valid
  if (headerMime) {
    const clean = headerMime.split(';')[0].trim().toLowerCase();
    if (clean === 'image/jpeg' || clean === 'image/jpg') return 'image/jpeg';
    if (clean === 'image/png') return 'image/png';
    if (clean === 'image/webp') return 'image/webp';
  }

  return null;
}

async function toBlob(src, label = 'furniture', originUrl = '') {
  if (!src) throw new Error(`Missing ${label} image source.`);
  const trimmed = src.trim();

  // 1. Data URL (Base64)
  if (trimmed.startsWith('data:')) {
    const commaIdx = trimmed.indexOf(',');
    if (commaIdx === -1) throw new Error(`Corrupted base64 data URL for ${label}.`);
    const meta = trimmed.slice(0, commaIdx);
    const b64 = trimmed.slice(commaIdx + 1).replace(/\s+/g, '');
    const rawType = meta.slice(5, meta.indexOf(';'));

    let binary;
    try {
      binary = atob(b64);
    } catch (e) {
      throw new Error(`Failed to decode base64 ${label} image: invalid base64 string.`);
    }

    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const safeType = detectImageMime(bytes, rawType) || 'image/jpeg';
    return new Blob([bytes], { type: safeType });
  }

  // 2. Google Drive Link: Use direct, non-redirecting Google high-speed CDN
  const fileId = extractGoogleDriveFileId(trimmed);
  if (fileId) {
    // Attempt 1: lh3.googleusercontent.com/d/ID (Direct raw JPEG, zero 303 redirects, status 200, fast CDN)
    try {
      const lh3Url = `https://lh3.googleusercontent.com/d/${fileId}`;
      const res = await fetch(lh3Url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
          'Accept': 'image/jpeg,image/png,image/webp,*/*'
        }
      });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        if (buf.byteLength > 1000) {
          const bytes = new Uint8Array(buf);
          const mime = detectImageMime(bytes) || 'image/jpeg';
          return new Blob([bytes], { type: mime });
        }
      }
    } catch (e) {
      console.warn('lh3 fetch error:', e);
    }

    // Attempt 2: drive.usercontent.google.com direct download
    try {
      const directUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download`;
      const res = await fetch(directUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
          'Accept': 'image/jpeg,image/png,image/webp,*/*'
        }
      });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        if (buf.byteLength > 1000) {
          const bytes = new Uint8Array(buf);
          const mime = detectImageMime(bytes) || 'image/jpeg';
          return new Blob([bytes], { type: mime });
        }
      }
    } catch (e) {
      console.warn('drive.usercontent fetch error:', e);
    }

    throw new Error(`Could not download image from Google Drive for ${label}. Please verify that the Google Drive file is shared with "Anyone with the link can view".`);
  }

  // 3. Regular HTTP/HTTPS URL (Wakefit, ImageKit, Unsplash, Cloudinary, Dropbox, etc.)
  let fetchUrl = sanitizeFurnitureImageUrl(trimmed);
  if (fetchUrl.includes('dropbox.com')) {
    fetchUrl = fetchUrl.replace('dl=0', 'raw=1').replace('?dl=1', '?raw=1');
  }
  if (fetchUrl.startsWith('/') && originUrl) {
    try {
      const origin = new URL(originUrl).origin;
      fetchUrl = new URL(fetchUrl, origin).toString();
    } catch {
      // ignore
    }
  }

  const res = await fetch(fetchUrl, {
    redirect: 'follow',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'image/jpeg, image/png;q=0.9'
    }
  });

  if (!res.ok) {
    throw new Error(`Could not download ${label} image from URL (HTTP ${res.status})`);
  }

  const buf = await res.arrayBuffer();
  if (buf.byteLength < 500) {
    throw new Error(`The ${label} image returned from "${fetchUrl.slice(0, 60)}..." was empty or too small (${buf.byteLength} bytes).`);
  }

  const bytes = new Uint8Array(buf);
  const detected = detectImageMime(bytes, res.headers.get('content-type'));
  // OpenAI /v1/images/edits strictly requires PNG or JPEG.
  const safeType = (detected === 'image/png') ? 'image/png' : 'image/jpeg';

  return new Blob([bytes], { type: safeType });
}
