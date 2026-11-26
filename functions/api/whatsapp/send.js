// @ts-nocheck
// Cloudflare Pages Function: WhatsApp Message Dispatcher
// Endpoint: /api/whatsapp/send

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
    const { phone, imageUrl, modelName, category = 'sofa', price = '', customerName = '', buyUrl = '' } = body;

    if (!phone) {
      return json({ success: false, error: 'Phone number is required.' }, 400);
    }

    const cleanDigits = String(phone).replace(/\D/g, '');
    const cleanPhone = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;

    const itemType = category === 'bed' ? 'Bed' : 'Sofa';
    const greeting = customerName ? `Hello ${customerName}` : 'Hello';

    const caption = `${greeting}! 🛋️ Here is your personalized Wakefit AI Room Staging for the *${modelName}* ${itemType}.
💰 Price: ${price}
✨ True-to-scale fit calibrated for your room.
🛍️ Explore & Order: ${buyUrl || 'https://www.wakefit.co'}

Thank you for designing with Wakefit Studio!`;

    // 1. Check for Meta WhatsApp Cloud API credentials in environment
    const metaToken = env.WHATSAPP_ACCESS_TOKEN || env.META_WHATSAPP_TOKEN;
    const metaPhoneId = env.WHATSAPP_PHONE_NUMBER_ID;

    if (metaToken && metaPhoneId && imageUrl && !imageUrl.startsWith('data:')) {
      try {
        const metaRes = await fetch(`https://graph.facebook.com/v18.0/${metaPhoneId}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${metaToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: cleanPhone,
            type: 'image',
            image: {
              link: imageUrl,
              caption: caption
            }
          })
        });

        const metaData = await metaRes.json();
        if (metaRes.ok) {
          return json({
            success: true,
            provider: 'meta_cloud_api',
            messageId: metaData.messages?.[0]?.id,
            cleanPhone
          });
        }
      } catch (err) {
        console.warn('[WhatsApp API] Meta Cloud API error:', err);
      }
    }

    // 2. Check for Twilio WhatsApp credentials
    const twilioSid = env.TWILIO_ACCOUNT_SID;
    const twilioAuth = env.TWILIO_AUTH_TOKEN;
    const twilioFrom = env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

    if (twilioSid && twilioAuth) {
      try {
        const formData = new URLSearchParams();
        formData.append('From', twilioFrom);
        formData.append('To', `whatsapp:+${cleanPhone}`);
        formData.append('Body', caption);
        if (imageUrl && !imageUrl.startsWith('data:')) {
          formData.append('MediaUrl', imageUrl);
        }

        const twilioRes = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              'Authorization': 'Basic ' + btoa(`${twilioSid}:${twilioAuth}`),
              'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: formData.toString()
          }
        );

        if (twilioRes.ok) {
          const twilioData = await twilioRes.json();
          return json({
            success: true,
            provider: 'twilio_whatsapp',
            messageSid: twilioData.sid,
            cleanPhone
          });
        }
      } catch (err) {
        console.warn('[WhatsApp API] Twilio error:', err);
      }
    }

    // 3. Fallback: Return WhatsApp Web & Deep-Link for direct client-side transmission
    const directWhatsAppUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(caption)}`;

    return json({
      success: true,
      provider: 'client_deeplink',
      whatsappUrl: directWhatsAppUrl,
      cleanPhone,
      caption
    });
  } catch (error) {
    return json({ success: false, error: error?.message || 'Failed to dispatch WhatsApp message.' }, 500);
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
