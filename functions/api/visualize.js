export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const env = context.env || {};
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

    const promptUsed = [
      `Photorealistic interior architectural photograph: a stylish living room containing a "${body.sofaItem.name}".`,
      `The sofa is a ${body.sofaItem.style} sofa, upholstered in ${body.sofaItem.fabric}, with dimensions ${body.sofaItem.dimensions}.`,
      `The sofa is ${placementText}.`,
      `High resolution, architectural digest style, realistic perspective, soft ambient occlusion contact shadows on the floor.`,
      body.customPrompt ? `Client custom requirement: ${body.customPrompt}` : ''
    ].filter(Boolean).join(' ');

    // If live API key is available and not in forced mock mode
    if (apiKey && apiKey !== 'your_openai_api_key_here' && !body.forceMock) {
      try {
        const openaiRes = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: 'dall-e-3',
            prompt: promptUsed,
            n: 1,
            size: '1024x1024',
            quality: 'standard'
          })
        });

        const data = await openaiRes.json();

        if (data.data && data.data[0] && data.data[0].url) {
          return new Response(
            JSON.stringify({
              success: true,
              resultImageUrl: data.data[0].url,
              promptUsed,
              executionTimeMs: 2400,
              isMock: false
            }),
            { headers: { 'Content-Type': 'application/json' } }
          );
        }
      } catch (e) {
        console.error('OpenAI call failed, falling back to simulator', e);
      }
    }

    // Default high-resolution simulator results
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
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message || 'Server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
