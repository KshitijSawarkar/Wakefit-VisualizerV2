const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS
  });
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const env = context.env || {};
    // Check user-provided key, Cloudflare Pages env, or process env
    const apiKey = body.userApiKey || env.OPENAI_API_KEY || (typeof process !== 'undefined' ? process.env?.OPENAI_API_KEY : '');

    if (!body.roomImage) {
      return new Response(
        JSON.stringify({ success: false, error: 'A room image is required.' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    if (!body.sofaItem) {
      return new Response(
        JSON.stringify({ success: false, error: 'A sofa selection is required.' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    // Live OpenAI Mode: Ensure API key exists
    if (!apiKey || apiKey.trim() === '' || apiKey === 'your_openai_api_key_here') {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'OpenAI API key was not detected in Cloudflare environment or request. Please ensure OPENAI_API_KEY is configured in Cloudflare Pages (under Settings -> Environment variables -> Production & Preview), or enter your key in the app Settings modal.'
        }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    const startTime = Date.now();

    // Option 1: GPT-4o Vision Architecture Analysis
    // Analyze the customer's actual room photo to extract exact wall colors, flooring, perspective, and lighting
    let roomAnalysis = '';
    try {
      const visionRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey.trim()}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: 'You are an architectural visualizer. In 2 concise sentences, describe the exact room in this photo: 1. Exact wall color, finish, and wall features. 2. Flooring material (e.g. wood plank, tile, carpet), floor color, and area rug. 3. Window location, natural daylight direction, and ceiling. Keep it strictly descriptive with no introductory words.'
                },
                {
                  type: 'image_url',
                  image_url: { url: body.roomImage }
                }
              ]
            }
          ],
          max_tokens: 120
        })
      });
      if (visionRes.ok) {
        const visionData = await visionRes.json();
        if (visionData.choices?.[0]?.message?.content) {
          roomAnalysis = visionData.choices[0].message.content.trim();
        }
      }
    } catch (visionErr) {
      console.error('Vision analysis error (non-fatal):', visionErr);
    }

    // If custom sofa photo was provided, analyze its exact style, color, and fabric
    let customSofaAnalysis = '';
    const sofaImgUrl = body.customSofaImage || (body.sofaItem?.category === 'custom' ? body.sofaItem?.imageUrl : null);
    if (sofaImgUrl) {
      try {
        const sofaVisionRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey.trim()}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'user',
                content: [
                  {
                    type: 'text',
                    text: 'In 1 concise sentence, describe this sofa: exact color shade, fabric material texture, silhouette shape, cushion styling, and legs.'
                  },
                  {
                    type: 'image_url',
                    image_url: { url: sofaImgUrl }
                  }
                ]
              }
            ],
            max_tokens: 80
          })
        });
        if (sofaVisionRes.ok) {
          const sofaData = await sofaVisionRes.json();
          if (sofaData.choices?.[0]?.message?.content) {
            customSofaAnalysis = sofaData.choices[0].message.content.trim();
          }
        }
      } catch (sofaErr) {
        console.error('Sofa vision analysis error (non-fatal):', sofaErr);
      }
    }

    // Build sofa details and placement description
    const sofaDetails = customSofaAnalysis || `"${body.sofaItem.name}", ${body.sofaItem.style} style, in ${body.sofaItem.fabric || 'premium upholstery'}, color ${body.sofaItem.colors?.join(', ') || 'as shown'}`;

    const placementDescriptions = {
      center: 'positioned as the central anchor of the room facing the primary focal plane',
      left_wall: 'aligned neatly along the left wall with proportionate floor spacing',
      right_wall: 'anchored against the right wall, keeping walkways clear',
      near_window: 'positioned next to the natural daylight window with realistic morning sunlight illumination',
      under_light: 'aligned underneath the ceiling lighting with warm illumination'
    };
    const placementHint = body.placementHint || 'center';
    const placementText = placementDescriptions[placementHint] || placementDescriptions.center;
    const customPromptText = body.customPrompt ? ` Additional client requirement: ${body.customPrompt}` : '';

    // Master Photorealistic Prompt: Complete 5-Rule Specification (optimally formatted under 3,800 chars for DALL-E 3)
    const promptUsed = `You are a professional interior furniture visualization and photorealistic image-editing AI.
Your task is to place the exact sofa from Image 2 into the room shown in Image 1.

### INPUT IMAGES
- Image 1: The original room photograph${roomAnalysis ? ` (${roomAnalysis})` : ''}. This is the base image and must remain unchanged.
- Image 2: The reference sofa (${sofaDetails}). This must be inserted into the room. ${placementText}.${customPromptText}

### PRIMARY OBJECTIVE
Create a photorealistic composite placing the sofa from Image 2 into Image 1. The result must look like the actual sofa has been physically placed inside the original room and photographed there.

### RULE 1: PRESERVE THE ORIGINAL ROOM
Image 1 is the authoritative source for the entire room. Preserve the original room photograph as faithfully as possible. Do not redesign, regenerate, or restyle the room.
Do not change:
- Wall colors, wall textures, wallpaper, or paint.
- Flooring, carpets, tiles, or wooden floors.
- Windows, doors, curtains, or blinds.
- Ceiling, lighting fixtures, or architectural details.
- Existing furniture, tables, chairs, shelves, or cabinets.
- Paintings, wall art, photographs, mirrors, or decorative objects.
- Plants, lamps, cushions, rugs, or other accessories.
- Room layout, proportions, perspective, or camera angle.
- Brightness, exposure, white balance, saturation, or overall color grading of the original room.
Everything outside the area required to insert and integrate the sofa must remain visually identical to Image 1.

### RULE 2: PRESERVE THE EXACT SOFA
Image 2 is the authoritative reference for the sofa's identity and appearance. Use the actual sofa shown in Image 2. Do not generate a similar sofa or substitute another model.
Preserve the sofa's:
- Exact original color, shade, and color variations.
- Upholstery material, fabric texture, weave, or leather grain.
- Shape, silhouette, dimensions, and proportions.
- Armrests, backrests, seat cushions, and individual cushion styling.
- Stitching, seams, piping, buttons, tufting, and decorative details.
- Legs, feet, base, frame, and visible structural components.
Do not recolor, beautify, stylize, smooth, redesign, or replace any part of the sofa.

### RULE 3: POSITION THE SOFA NATURALLY
Place the sofa in a physically plausible position on the existing floor: ${placementText}. Match the room's camera perspective, depth, and apparent scale. Ensure feet make realistic contact with the floor. Preserve original geometry and proportions without stretching or warping. Respect natural foreground-background relationships when overlapping existing objects.

### RULE 4: REALISTIC INTEGRATION
Adjust only visual integration necessary to make the sofa appear physically present: proportional resizing, perspective alignment to room viewpoint, realistic floor contact shadows, subtle ambient occlusion, and natural edge blending. Do not relight or recolor the sofa; preserve its authentic material, color, and texture.

### RULE 5: STRICT EDITING BOUNDARIES
The room image is the base layer. Modify only pixels necessary to place and integrate the sofa. Do not generate a new room from scratch, recreate the background, or introduce extraneous objects. Prioritize preserving the original room and sofa characteristics.

### FINAL OUTPUT
Return one high-quality, photorealistic image showing the exact sofa from Image 2 placed inside the original room from Image 1, fully satisfying all rules. Return only the final edited image.`;

    // Concise fallback prompt for models with strict <=1000 character limits (e.g. DALL-E 2)
    const dalle2Prompt = `Photorealistic interior photo: Place the sofa (${sofaDetails}) into the room (${roomAnalysis || 'original room photograph'}). Position: ${placementText}. Keep room walls, flooring, layout, and exact sofa color/design with natural floor contact shadows.${customPromptText}`.slice(0, 950);

    // Candidate models to try in order of priority:
    const candidateModels = ['dall-e-3', 'dall-e-2'];
    let lastError = null;
    let data = null;
    let successfulModel = null;

    for (const model of candidateModels) {
      const isDallE3 = model === 'dall-e-3';
      const prompt = isDallE3 ? promptUsed : dalle2Prompt;

      const payload = {
        model,
        prompt,
        n: 1,
        size: '1024x1024',
        ...(isDallE3 ? { quality: 'standard' } : {})
      };

      const openaiRes = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey.trim()}`
        },
        body: JSON.stringify(payload)
      });

      const resJson = await openaiRes.json();

      if (openaiRes.ok && resJson.data && resJson.data[0] && (resJson.data[0].url || resJson.data[0].b64_json)) {
        data = resJson;
        successfulModel = model;
        break;
      }

      const errMsg = resJson.error?.message || '';
      const errCode = resJson.error?.code || '';

      // If insufficient credits/quota, stop trying subsequent models because credits apply account-wide
      if (errCode === 'credit_balance_exhausted' || errCode === 'insufficient_quota' || errMsg.includes('credits remaining') || openaiRes.status === 429) {
        return new Response(
          JSON.stringify({
            success: false,
            error: `OpenAI Account Billing Notice: Your API key is verified and authenticated, but your OpenAI API credit balance is $0.00. Note that ChatGPT Plus/Pro subscriptions do not cover API usage. Please add prepaid credits ($5 minimum) at https://platform.openai.com/settings/organization/billing to generate images.`
          }),
          { status: 402, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
        );
      }

      // If model does not exist or user doesn't have access to DALL-E 3, try fallback model
      if (errMsg.includes('does not exist') || errMsg.includes('invalid_value') || errMsg.includes('model_not_found') || errMsg.includes('access') || openaiRes.status === 404) {
        lastError = errMsg;
        continue;
      }

      // Any other distinct error (e.g. invalid prompt safety, etc.)
      return new Response(
        JSON.stringify({
          success: false,
          error: `OpenAI Error (${model}): ${errMsg || `HTTP ${openaiRes.status}`}`
        }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    if (!data) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `OpenAI Error: None of the supported image models could be accessed (${lastError || 'check model permissions on platform.openai.com'}).`
        }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    const imageItem = data.data?.[0];
    let resultImageUrl = null;
    if (imageItem?.url) {
      resultImageUrl = imageItem.url;
    } else if (imageItem?.b64_json) {
      resultImageUrl = `data:image/png;base64,${imageItem.b64_json}`;
    }

    if (resultImageUrl) {
      return new Response(
        JSON.stringify({
          success: true,
          resultImageUrl,
          modelUsed: successfulModel,
          promptUsed,
          executionTimeMs: Date.now() - startTime,
          isMock: false
        }),
        { headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: 'OpenAI returned an unexpected format: ' + JSON.stringify(imageItem || data)
      }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message || 'Server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
    );
  }
}
