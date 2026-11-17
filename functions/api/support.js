// @ts-nocheck
// Cloudflare Pages Function: Support Issue Submission
// Endpoint: /api/support

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const env = context.env || {};

    const {
      recipient = 'ext_kshitij.s@ext.wakefit.co',
      subject,
      customerName,
      customerEmail,
      description,
      mode,
      alignment,
      selectedItem,
      hasRoomImage,
      hasResultImage,
      diagnostics
    } = body;

    if (!subject || !description) {
      return new Response(JSON.stringify({ success: false, error: 'Subject and issue description are required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }

    const logEntry = {
      timestamp: new Date().toISOString(),
      recipient,
      subject,
      customerName: customerName || 'Anonymous Customer',
      customerEmail: customerEmail || 'Not provided',
      description,
      mode,
      alignment,
      selectedItem: selectedItem ? {
        name: selectedItem.name,
        variant: selectedItem.selectedVariant?.dimensions || selectedItem.dimensions,
        fabric: selectedItem.selectedVariant?.attributes?.fabric || selectedItem.fabric,
        color: selectedItem.selectedVariant?.attributes?.color || selectedItem.colors?.[0],
        sku: selectedItem.selectedVariant?.sku || selectedItem.sku,
        product_url: selectedItem.selectedVariant?.product_url || selectedItem.selectedVariant?.product_link || selectedItem.product_url || selectedItem.product_link,
      } : null,
      hasRoomImage: !!hasRoomImage,
      hasResultImage: !!hasResultImage,
      ip: context.request.headers.get('cf-connecting-ip') || 'Unknown',
      userAgent: context.request.headers.get('user-agent') || 'Unknown',
      diagnostics
    };

    console.log('[SUPPORT_ISSUE_RECEIVED]:', JSON.stringify(logEntry, null, 2));

    return new Response(JSON.stringify({
      success: true,
      message: `Support issue logged for ${recipient}`,
      ticketId: `WF-${Date.now().toString(36).toUpperCase()}`,
      logEntry
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message || 'Server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    });
  }
}
