import { NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { phone, imageUrl, modelName, category = 'sofa', price = '', customerName = '', buyUrl = '' } = body;

    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'Phone number is required.' },
        { status: 400 }
      );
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

    // 1. Check for Meta WhatsApp Cloud API credentials
    const metaToken = process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_WHATSAPP_TOKEN;
    const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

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
          return NextResponse.json({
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
    const twilioSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioAuth = process.env.TWILIO_AUTH_TOKEN;
    const twilioFrom = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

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
              'Authorization': 'Basic ' + Buffer.from(`${twilioSid}:${twilioAuth}`).toString('base64'),
              'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: formData.toString()
          }
        );

        if (twilioRes.ok) {
          const twilioData = await twilioRes.json();
          return NextResponse.json({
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

    // 3. Log event in Supabase customer_events if configured
    if (isSupabaseConfigured && supabase) {
      supabase.from('customer_events').insert([
        {
          session_id: `wa_dispatch_${Date.now()}`,
          visitor_id: `phone_${cleanPhone}`,
          event_name: 'whatsapp_image_dispatched',
          segment_type: 'whatsapp',
          segment_name: modelName,
          metadata: {
            phone: cleanPhone,
            model: modelName,
            price,
            timestamp: new Date().toISOString()
          }
        }
      ]).then(() => {});
    }

    // 4. Return WhatsApp Web & Deep-Link for direct client-side transmission
    const directWhatsAppUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(caption)}`;

    return NextResponse.json({
      success: true,
      provider: 'client_deeplink',
      whatsappUrl: directWhatsAppUrl,
      cleanPhone,
      caption
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to dispatch WhatsApp message.' },
      { status: 500 }
    );
  }
}
