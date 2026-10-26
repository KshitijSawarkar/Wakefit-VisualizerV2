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
    const sofaDetails = customSofaAnalysis || `"${body.sofaItem.name}", ${body.sofaItem.style} style, in ${body.sofaItem.fabric || 'premium fabric'}, color ${body.sofaItem.colors?.join(', ') || 'as shown'}`;

    const promptUsed = roomAnalysis
      ? `A photorealistic interior photo of this exact room: ${roomAnalysis}. Centered naturally on the floor is the sofa: ${sofaDetails}. The room wall color, flooring material, and room architecture remain identical to the room description, with the sofa resting naturally on the floor with soft ambient contact shadows.`
      : `Keep the room unchanged and add the sofa image that is provided by the customer (${sofaDetails}), where color and design of the sofa must be unchanged.`;

    // Candidate image generation models to try in order of priority:
    // Modern OpenAI platforms provide 'gpt-image-1' / 'gpt-image-1.5' or legacy 'dall-e-3'
    const candidateModels = ['gpt-image-1', 'dall-e-3', 'gpt-image-1.5', 'dall-e-2'];
    let lastError = null;
    let data = null;
    let successfulModel = null;

    for (const model of candidateModels) {
      const payload = {
        model,
        prompt: promptUsed,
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
