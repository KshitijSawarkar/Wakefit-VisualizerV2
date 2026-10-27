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

    // Simulated Test Mode Support
    if (body.forceMock) {
      const mockSofas = {
        sectional: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1200&q=85',
        minimalist: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
        leather: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85',
        boucle: 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1200&q=85',
        default: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85'
      };
      const cat = body.sofaItem?.category || 'default';
      const mockUrl = mockSofas[cat] || mockSofas.default;
      return new Response(
        JSON.stringify({
          success: true,
          resultImageUrl: mockUrl,
          modelUsed: 'Simulated DALL-E 3',
          promptUsed: `Simulated photorealistic composite: "${body.sofaItem.name}" placed in uploaded room (${placementText}).`,
          executionTimeMs: 1400,
          isMock: true
        }),
        { headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    // Live OpenAI Mode: Ensure API key exists
    if (!apiKey || apiKey.trim() === '' || apiKey === 'your_openai_api_key_here') {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'OpenAI API key was not detected in Cloudflare environment or request. Please enter your key in the app Settings modal, or configure OPENAI_API_KEY in Cloudflare Pages.'
        }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    const startTime = Date.now();

    // Option 1: GPT-4o Vision Architecture Analysis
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
                  text: 'You are an architectural visualizer. In 2 concise sentences, describe the exact room in this photo: 1. Exact wall color, finish, and wall features. 2. Flooring material, floor color, and area rug. 3. Window location, natural daylight direction, and ceiling. Strictly descriptive.'
                },
                {
                  type: 'image_url',
                  image_url: { url: body.roomImage }
                }
              ]
            }
          ],
          max_tokens: 100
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

    // Custom Sofa Vision Analysis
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
            max_tokens: 60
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

    const sofaDetails = customSofaAnalysis || `"${body.sofaItem.name}", ${body.sofaItem.style} style, in ${body.sofaItem.fabric || 'premium upholstery'}, color ${body.sofaItem.colors?.join(', ') || 'as shown'}`;

    // Master Photorealistic Specification Prompt
    const rawPrompt = `You are a professional interior furniture visualization and photorealistic image-editing AI.
Your task is to place the exact sofa from Image 2 into the room shown in Image 1.

### INPUT IMAGES
- Image 1: The original room photograph${roomAnalysis ? ` (${roomAnalysis})` : ''}. Base image, must remain unchanged.
- Image 2: Reference sofa (${sofaDetails}). Insert into room: ${placementText}.${customPromptText}

### PRIMARY OBJECTIVE
Create a photorealistic composite placing the sofa from Image 2 into Image 1. The result must look like the actual sofa was physically placed inside the original room and photographed there.

### RULE 1: PRESERVE THE ORIGINAL ROOM
Image 1 is the authoritative source for the entire room. Preserve the original room photo faithfully. Do not redesign, regenerate, or restyle. Do not change: wall colors, textures, flooring, carpets, tiles, windows, curtains, ceiling, lighting fixtures, existing furniture, paintings, wall art, plants, or camera perspective. Everything outside the sofa insertion area must remain identical to Image 1.

### RULE 2: PRESERVE THE EXACT SOFA
Image 2 is the authoritative reference for the sofa. Use the actual sofa shown. Do not generate a different model or redesign it. Preserve: exact original color/shade, upholstery material, fabric texture/weave, silhouette shape, dimensions/proportions, cushions, stitching, and legs/base. Do not recolor, beautify, or modify any part of the sofa.

### RULE 3: POSITION THE SOFA NATURALLY
Place the sofa on the existing floor: ${placementText}. Match room camera perspective, depth, and apparent scale. Sofa feet must make realistic contact with the floor. Maintain original geometry and proportions without stretching or warping. Natural foreground-background overlap with existing objects.

### RULE 4: REALISTIC INTEGRATION
Adjust only visual integration necessary to make the sofa appear physically present: proportional scaling, perspective alignment to room viewpoint, realistic floor contact shadows, subtle ambient occlusion, and natural edge blending. Do not relight or recolor the sofa; preserve its authentic material and color.

### RULE 5: STRICT EDITING BOUNDARIES
The room is the base layer. Modify only pixels necessary to place the sofa. Do not generate a new room from scratch, recreate the background, or invent extraneous objects. Prioritize preserving the original room and sofa characteristics.

### FINAL OUTPUT
Return one high-quality, photorealistic image showing the exact sofa from Image 2 placed inside the original room from Image 1, fully satisfying all rules. Return only the final edited image.`;

    // Ensure prompt never exceeds DALL-E 3's strict limit of 4000 characters
    const promptUsed = rawPrompt.length > 3800 ? rawPrompt.substring(0, 3800) : rawPrompt;

    // Direct DALL-E 3 generation call
    const payload = {
      model: 'dall-e-3',
      prompt: promptUsed,
      n: 1,
      size: '1024x1024',
      quality: 'standard'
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
      const imageItem = resJson.data[0];
      const resultImageUrl = imageItem.url || (imageItem.b64_json ? `data:image/png;base64,${imageItem.b64_json}` : null);

      if (resultImageUrl) {
        return new Response(
          JSON.stringify({
            success: true,
            resultImageUrl,
            modelUsed: 'dall-e-3',
            promptUsed,
            executionTimeMs: Date.now() - startTime,
            isMock: false
          }),
          { headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
        );
      }
    }

    const errMsg = resJson.error?.message || `HTTP ${openaiRes.status}`;
    const errCode = resJson.error?.code || '';

    // Insufficient credits / quota
    if (errCode === 'credit_balance_exhausted' || errCode === 'insufficient_quota' || errMsg.includes('credits remaining') || openaiRes.status === 429) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'OpenAI Account Billing Notice: Your API key is authenticated, but your OpenAI API credit balance is $0.00. ChatGPT Plus/Pro subscriptions do not cover API usage. Please add prepaid credits ($5 minimum) at https://platform.openai.com/settings/organization/billing to generate images.'
        }),
        { status: 402, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    // Model does not exist or user lacks access to DALL-E 3
    if (errCode === 'model_not_found' || errMsg.includes('does not exist') || errMsg.includes('access') || openaiRes.status === 404 || openaiRes.status === 403) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `OpenAI DALL-E 3 Access Notice: Your API key does not currently have permission to use the 'dall-e-3' model. In OpenAI, DALL-E 3 access requires: 1) An account at Usage Tier 1 (requires at least $5 of prepaid credits at https://platform.openai.com/settings/organization/billing). 2) If using a Project Key (sk-proj-...), ensure 'dall-e-3' is checked under Project Settings -> Model access. (OpenAI details: "${errMsg}").`
        }),
        { status: 403, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    }

    // Any other distinct OpenAI error
    return new Response(
      JSON.stringify({
        success: false,
        error: `OpenAI Error (dall-e-3): ${errMsg}`
      }),
      { status: 400, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message || 'Server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
    );
  }
}
