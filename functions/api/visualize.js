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

    // Call OpenAI DALL-E 3 API (with automatic fallback to dall-e-2 if model permissions require it)
    let openaiRes = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: promptUsed,
        n: 1,
        size: '1024x1024',
        quality: 'standard'
      })
    });

    let data = await openaiRes.json();

    // If DALL-E 3 is not enabled on this OpenAI project/tier, try dall-e-2
    if (!openaiRes.ok && data.error?.message?.includes('does not exist')) {
      openaiRes = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey.trim()}`
        },
        body: JSON.stringify({
          model: 'dall-e-2',
          prompt: promptUsed,
          n: 1,
          size: '1024x1024'
        })
      });
      data = await openaiRes.json();
    }

    if (!openaiRes.ok || data.error) {
      const errorMessage = data.error?.message || `OpenAI API returned HTTP ${openaiRes.status}`;
      return new Response(
        JSON.stringify({
          success: false,
          error: `OpenAI Error: ${errorMessage}`
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (data.data && data.data[0] && data.data[0].url) {
      return new Response(
        JSON.stringify({
          success: true,
          resultImageUrl: data.data[0].url,
          promptUsed,
          executionTimeMs: Date.now() - startTime,
          isMock: false
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: 'OpenAI did not return an image URL.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message || 'Server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
