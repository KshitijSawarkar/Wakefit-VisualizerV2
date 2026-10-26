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

    const placementDescriptions = {
      center: 'positioned as the central anchor of the room facing the primary focal plane',
      left_wall: 'aligned neatly along the left wall with proportionate floor spacing',
      right_wall: 'anchored against the right wall, keeping walkways clear',
      near_window: 'positioned parallel to natural daylight window with soft directional illumination',
      under_light: 'situated directly beneath the ceiling fixture highlighting fabric textures'
    };

    const placementText = placementDescriptions[body.placementHint] || placementDescriptions.center;

    // Simple and direct prompt requested by user
    const promptUsed = `Place this sofa image ("${body.sofaItem.name}", ${body.sofaItem.style}, color ${body.sofaItem.colors?.join(', ') || 'as shown'}) into the uploaded room image, ${placementText}. Keep the room image, room layout, and camera angle completely unchanged, and place the sofa naturally on the floor preserving its exact color and design.${body.customPrompt ? ` ${body.customPrompt}` : ''}`;

    // If the user explicitly requested Simulator Mode
    if (body.forceMock) {
      const mockImagesByStyle = {
        sectional: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1200&q=85',
        minimalist: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
        leather: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85',
        boucle: 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1200&q=85',
        default: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=85'
      };
      const category = body.sofaItem.category || 'default';
      const resultImageUrl = mockImagesByStyle[category] || mockImagesByStyle['default'];

      return new Response(
        JSON.stringify({
          success: true,
          resultImageUrl,
          promptUsed,
          executionTimeMs: 1650,
          isMock: true
        }),
        { headers: { 'Content-Type': 'application/json' } }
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
