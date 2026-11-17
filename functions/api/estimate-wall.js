// @ts-nocheck
// Cloudflare Pages Function: Spatial Wall Length Estimator
// Endpoint: /api/estimate-wall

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
    const apiKey = body.userApiKey || env.OPENAI_API_KEY;

    const mode = body.mode === 'bed' ? 'bed' : 'sofa';
    const isBed = mode === 'bed';
    const referenceHeightInches = isBed ? 23.0 : 17.5;

    // Default fallback geometry in case of offline/no-key
    const fallbackEstimate = {
      detected: false,
      furnitureType: mode,
      referenceHeightInches,
      estimatedWallWidthInches: isBed ? 132 : 140, // ~11 ft for bed, ~11.8 ft for sofa
      estimatedWallWidthFormatted: isBed ? '11 ft 0 in' : '11 ft 8 in',
      wallXPctStart: 12,
      wallXPctEnd: 88,
      wallYPct: 22,
      furnitureXPctStart: isBed ? 24 : 20,
      furnitureXPctEnd: isBed ? 76 : 80,
      furnitureYPct: 82,
      confidence: 'estimated'
    };

    if (!body.imageDataUrl) {
      return json({ success: true, ...fallbackEstimate });
    }

    // If no OpenAI API key, return deterministic heuristic
    if (!apiKey || apiKey.trim() === '' || apiKey === 'your_openai_api_key_here') {
      return json({ success: true, ...fallbackEstimate });
    }

    // Call OpenAI Vision (gpt-4o-mini) with structured JSON
    const prompt = `You are a spatial computer vision engine for interior architectural measurement.
The user uploaded an interior room photograph.
The room contains an existing ${isBed ? 'bed' : 'sofa'}.
The physical reference height for this existing ${isBed ? 'bed' : 'sofa'} is:
- ${isBed ? 'Bed: 23.0 inches (standard floor-to-top-of-mattress height)' : 'Sofa: 17.5 inches (standard floor-to-front-seat-cushion height)'}.

YOUR TASK:
1. Locate the existing ${isBed ? 'bed' : 'sofa'} in this image.
2. Measure its visual vertical height in normalized coordinates (0 to 1000).
3. Locate the primary back wall behind or beside this furniture.
4. Measure the back wall's horizontal width in normalized coordinates (0 to 1000) from its left corner/junction to its right corner/junction.
5. Compute: wall_width_inches = (wall_pixel_width / furniture_pixel_height) * ${referenceHeightInches}.
6. Output a JSON object with:
{
  "detected": true,
  "estimated_wall_width_inches": number (rounded to 1 decimal place, typically between 96 and 240 inches),
  "wall_x1_pct": number (0 to 100),
  "wall_x2_pct": number (0 to 100),
  "wall_y_pct": number (0 to 100, vertical position of upper wall line),
  "furniture_x1_pct": number (0 to 100),
  "furniture_x2_pct": number (0 to 100),
  "furniture_y_pct": number (0 to 100, vertical position of furniture line),
  "confidence": "ai_detected"
}`;

    const openAiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You output only valid JSON with spatial measurements of the room and furniture.'
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: body.imageDataUrl,
                  detail: 'low'
                }
              }
            ]
          }
        ],
        response_format: { type: 'json_object' },
        max_tokens: 350,
        temperature: 0.1
      })
    });

    if (!openAiResponse.ok) {
      return json({ success: true, ...fallbackEstimate, fallbackReason: `OpenAI returned ${openAiResponse.status}` });
    }

    const aiData = await openAiResponse.json();
    const rawContent = aiData.choices?.[0]?.message?.content;
    if (!rawContent) {
      return json({ success: true, ...fallbackEstimate });
    }

    const parsed = JSON.parse(rawContent);
    const rawInches = parseFloat(parsed.estimated_wall_width_inches);
    const safeInches = !isNaN(rawInches) && rawInches >= 72 && rawInches <= 360
      ? Math.round(rawInches)
      : fallbackEstimate.estimatedWallWidthInches;

    const feet = Math.floor(safeInches / 12);
    const inches = safeInches % 12;
    const formatted = `${feet} ft ${inches} in`;

    return json({
      success: true,
      detected: parsed.detected ?? true,
      furnitureType: mode,
      referenceHeightInches,
      estimatedWallWidthInches: safeInches,
      estimatedWallWidthFormatted: formatted,
      wallXPctStart: clamp(parsed.wall_x1_pct, 5, 25, 12),
      wallXPctEnd: clamp(parsed.wall_x2_pct, 75, 95, 88),
      wallYPct: clamp(parsed.wall_y_pct, 10, 40, 22),
      furnitureXPctStart: clamp(parsed.furniture_x1_pct, 15, 35, 20),
      furnitureXPctEnd: clamp(parsed.furniture_x2_pct, 65, 85, 80),
      furnitureYPct: clamp(parsed.furniture_y_pct, 65, 90, 82),
      confidence: 'ai_detected'
    });

  } catch (err) {
    return json({
      success: true,
      detected: false,
      furnitureType: 'sofa',
      referenceHeightInches: 17.5,
      estimatedWallWidthInches: 140,
      estimatedWallWidthFormatted: '11 ft 8 in',
      wallXPctStart: 12,
      wallXPctEnd: 88,
      wallYPct: 22,
      furnitureXPctStart: 20,
      furnitureXPctEnd: 80,
      furnitureYPct: 82,
      confidence: 'estimated',
      error: err.message
    });
  }
}

function clamp(val, min, max, fallback) {
  const num = parseFloat(val);
  if (isNaN(num)) return fallback;
  return Math.max(min, Math.min(max, num));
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

