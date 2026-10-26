export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const env = context.env || {};
    // Check both context.env (Cloudflare Pages environment) and user-provided key
    const apiKey = body.userApiKey || env.OPENAI_API_KEY;

    if (!body.roomImage) {
      return new Response(
        JSON.stringify({ success: false, error: 'A room image is required.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!body.sofaItem) {
      return new Response(
        JSON.stringify({ success: false, error: 'A sofa selection is required.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Live OpenAI Mode: Ensure API key exists
    if (!apiKey || apiKey.trim() === '' || apiKey === 'your_openai_api_key_here') {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'OpenAI API key was not detected in Cloudflare environment or request. Please ensure OPENAI_API_KEY is configured in Cloudflare Pages (under Settings -> Environment variables -> Production & Preview), or enter your key in the app Settings modal.'
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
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
      const visionData = await visionRes.json();
      if (visionData.choices?.[0]?.message?.content) {
        roomAnalysis = visionData.choices[0].message.content.trim();
      }
    } catch (visionErr) {
      console.error('Vision analysis error (non-fatal):', visionErr);
    }

    // If custom sofa photo was provided, analyze its exact style, color, and fabric
    let customSofaAnalysis = '';
    if (body.customSofaImage) {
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
                    image_url: { url: body.customSofaImage }
                  }
                ]
              }
            ],
            max_tokens: 80
          })
        });
        const sofaData = await sofaVisionRes.json();
        if (sofaData.choices?.[0]?.message?.content) {
          customSofaAnalysis = sofaData.choices[0].message.content.trim();
        }
      } catch (sofaErr) {
        console.error('Sofa vision analysis error (non-fatal):', sofaErr);
      }
    }

    // Build the high-fidelity composite prompt
    const sofaDetails = customSofaAnalysis || `"${body.sofaItem.name}", ${body.sofaItem.style} style, in ${body.sofaItem.fabric || 'premium upholstery'}, color ${body.sofaItem.colors?.join(', ') || 'as shown'}`;

    // Exact Master Prompt requested by user
    const promptUsed = `You are a professional interior furniture visualization and photorealistic image-editing AI.

Your task is to place the exact sofa from Image 2 into the room shown in Image 1.

### INPUT IMAGES
- Image 1: The original room photograph${roomAnalysis ? ` (${roomAnalysis})` : ''}. This is the base image and must remain unchanged.
- Image 2: The reference photograph of the sofa (${sofaDetails}). This must be inserted into the room.

### PRIMARY OBJECTIVE
Create a photorealistic composite by placing the sofa from Image 2 into Image 1. The result must look like the actual sofa has been physically placed inside the original room and photographed there.

### RULE 1: PRESERVE THE ORIGINAL ROOM
Image 1 is the authoritative source for the entire room.
Preserve the original room photograph as faithfully as possible. Do not redesign, regenerate, reinterpret, enhance, or restyle the room.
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
- Any other existing element in the room.
Do not remove, move, replace, add, or modify any existing room element, except for the minimum necessary overlap where the inserted sofa naturally appears in front of an existing object.
Everything outside the area required to insert and integrate the sofa must remain visually identical to Image 1.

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
Do not recolor, recolor-correct, beautify, stylize, smooth, redesign, or replace any part of the sofa.
Do not add or remove cushions, pillows, buttons, seams, or other sofa components.
The sofa must remain faithful to Image 2, even if its original color or texture differs from the room's existing color scheme.

### RULE 3: POSITION THE SOFA NATURALLY
Place the sofa in a physically plausible position within the room.
- Position it on the existing floor.
- Match the room's camera perspective and apparent scale.
- Ensure the sofa's feet or base make realistic contact with the floor.
- Preserve the sofa's original geometry and proportions.
- Do not stretch, squash, warp, or distort the sofa.
- Keep the sofa's design and silhouette intact.
- Make the sofa face a plausible direction based on the room layout and the sofa reference image.
- Avoid covering important room features unnecessarily.
- Respect natural foreground-background relationships when the sofa overlaps existing furniture or objects.
If the room contains insufficient space, choose the most reasonable placement that fits the visible floor area without changing the room.

### RULE 4: REALISTIC INTEGRATION
Adjust only the visual integration necessary to make the sofa appear physically present in the room.
Permitted adjustments are limited to:
- Resizing the sofa proportionally.
- Positioning and translating the sofa.
- Applying the perspective transformation necessary to align it with the room's viewpoint, provided its geometry and design are preserved.
- Creating realistic contact shadows beneath the sofa.
- Adding subtle, physically plausible shadows immediately around the sofa.
- Accounting for occlusion where the sofa naturally passes behind or in front of existing objects.
- Making minimal edge adjustments to blend the sofa into the scene without changing its material, color, or texture.
Do not relight or recolor the entire sofa to match the room. Do not apply filters that change its original appearance.

### RULE 5: STRICT EDITING BOUNDARIES
The room image is the base layer. The sofa image is the source object.
Modify only the pixels necessary to place and integrate the sofa into the room. Preserve all other original pixels wherever technically possible.
Do not generate a new room from scratch. Do not recreate the room using AI. Do not replace the original background with a visually similar background.
Do not invent furniture or decorations. Do not introduce additional objects.
If a realistic result requires compromising between perfect integration and preserving the original sofa or room, prioritize preserving the original room and the sofa's defining visual characteristics.

### FINAL OUTPUT
Return one high-quality, photorealistic image showing the exact sofa from Image 2 placed inside the original room from Image 1.
The final image must satisfy these conditions:
1. The room remains faithful to Image 1.
2. The sofa remains faithful to Image 2.
3. The sofa's original color, upholstery, texture, design, and distinctive features are preserved.
4. Only the sofa placement and the minimum necessary integration effects are introduced.
5. The image looks realistic rather than like an obvious cut-and-paste collage.
Return only the final edited image. Do not return explanations, captions, text, multiple variations, or a redesigned room.`;

    // Candidate image generation models to try in order of priority:
    const candidateModels = ['gpt-image-1.5', 'gpt-image-1', 'dall-e-3', 'dall-e-2'];
    let lastError = null;
    let data = null;
    let successfulModel = null;

    // Compact fallback for models with strict <=4000 character limit (e.g. DALL-E 3)
    const compactPrompt = promptUsed.length > 3900 ? promptUsed.substring(0, 3900) : promptUsed;

    for (const model of candidateModels) {
      const payload = {
        model,
        prompt: (model === 'dall-e-3' && promptUsed.length > 3900) ? compactPrompt : promptUsed,
        n: 1,
        size: '1024x1024'
      };
      if (model === 'dall-e-3') {
        payload.quality = 'standard';
      }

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
          { status: 402, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // If model does not exist or invalid model, continue to next candidate
      if (errMsg.includes('does not exist') || errMsg.includes('invalid_value') || errMsg.includes('model_not_found')) {
        lastError = errMsg;
        continue;
      }

      // Any other distinct error (e.g. invalid prompt safety, etc.)
      return new Response(
        JSON.stringify({
          success: false,
          error: `OpenAI Error (${model}): ${errMsg || `HTTP ${openaiRes.status}`}`
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!data) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `OpenAI Error: None of the supported image models could be accessed (${lastError || 'check model permissions on platform.openai.com'}).`
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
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
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: 'OpenAI returned an unexpected format: ' + JSON.stringify(imageItem || data)
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message || 'Server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
