// @ts-nocheck
// Cloudflare Pages Function: OpenAI API Key & Quota Validator
// Endpoint: /api/check-key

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
    const body = await context.request.json();
    const env = context.env || {};
    const rawKey = body.apiKey || env.OPENAI_API_KEY || '';
    const apiKey = rawKey.trim();

    if (!apiKey || apiKey === 'your_openai_api_key_here' || apiKey.includes('your_actual_openai_api_key_here')) {
      return json({
        success: false,
        valid: false,
        message: 'No API key provided. Please enter an active OpenAI key (sk-proj-... or sk-...).'
      }, 400);
    }

    // Step 1: Test authentication against OpenAI Models API
    const modelsRes = await fetch('https://api.openai.com/v1/models', {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });

    const orgId = modelsRes.headers.get('openai-organization') || 'unknown';
    const projId = modelsRes.headers.get('openai-project') || 'default';
    const keyPreview = maskKey(apiKey);

    if (modelsRes.status === 401) {
      const errData = await modelsRes.json().catch(() => ({}));
      const errMsg = errData.error?.message || 'Unauthorized / Invalid API key';
      return json({
        success: false,
        valid: false,
        keyPreview,
        message: `Authentication Failed: ${errMsg}. Please ensure you copied the complete secret key from platform.openai.com/api-keys.`
      }, 401);
    }

    // Step 2: Test real credit balance availability with a minimal chat test call
    let quotaAvailable = true;
    let quotaExhausted = false;
    let quotaMessage = '';

    try {
      const testRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 1
        })
      });

      if (!testRes.ok) {
        const testData = await testRes.json().catch(() => ({}));
        const errCode = testData.error?.code || '';
        const errMsg = testData.error?.message || `HTTP ${testRes.status}`;

        if (testRes.status === 429 || errCode === 'insufficient_quota' || errCode === 'credit_balance_exhausted') {
          quotaAvailable = false;
          quotaExhausted = true;
          quotaMessage = errMsg;
        } else {
          quotaMessage = errMsg;
        }
      }
    } catch (testErr) {
      console.warn('[Check-Key] Quota probe error:', testErr.message);
    }

    if (quotaExhausted) {
      return json({
        success: true,
        valid: true,
        authenticated: true,
        quotaExhausted: true,
        quotaAvailable: false,
        keyPreview,
        organization: orgId,
        project: projId,
        message: `API Key authenticated successfully, but OpenAI reports: "${quotaMessage}". Project "${projId}" currently has a $0 spend limit or credit allocation pending.`,
        detailedHelp: `Your key (${keyPreview}) is locked to Project "${projId}" under Organization "${orgId}". Even if your main OpenAI billing account has balance, OpenAI Projects have their own independent "Monthly Spend Limit". Please visit https://platform.openai.com/settings/organization/limits (or Project Settings -> Limits) to allocate budget to "${projId}".`
      }, 200);
    }

    return json({
      success: true,
      valid: true,
      quotaAvailable: true,
      keyPreview,
      organization: orgId,
      project: projId,
      message: `Active and funded! Successfully authenticated with OpenAI Project "${projId}" (Org: ${orgId}).`
    });

  } catch (err) {
    return json({ success: false, message: err.message || 'Verification failed' }, 500);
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
