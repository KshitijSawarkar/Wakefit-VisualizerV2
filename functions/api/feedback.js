// @ts-nocheck
// Cloudflare Pages Function: Customer Visualization Ratings, Problems & Reviews API
// Endpoint: /api/feedback (GET, POST, OPTIONS)

const DEFAULT_SUPABASE_URL = 'https://azdbeijixoihiswcjozq.supabase.co';
const DEFAULT_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6ZGJlaWppeG9paGlzd2Nqb3pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MTk2NzEsImV4cCI6MjEwODk5NTY3MX0.NAKCFUaH_0VMz0VD1TiNfZyl11CD-GMq8ycysW0bs-8';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders()
    }
  });
}

function normalizeRating(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 1 || n > 5) return null;
  return Math.round(n);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const env = context.env || {};
    const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;

    const sessionId = String(body.sessionId || '').trim();
    const visitorId = String(body.visitorId || 'unknown').trim();
    if (!sessionId) {
      return json({ success: false, error: 'sessionId is required' }, 400);
    }

    const imageRating = normalizeRating(body.imageRating);
    const experienceRating = normalizeRating(body.experienceRating);
    const issueTags = Array.isArray(body.issueTags)
      ? body.issueTags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
      : [];
    const problemDescription = body.problemDescription ? String(body.problemDescription).trim().slice(0, 1500) : null;
    const reviewText = body.reviewText ? String(body.reviewText).trim().slice(0, 1500) : null;
    const satisfied = typeof body.satisfied === 'boolean' ? body.satisfied : null;

    if (
      imageRating === null &&
      experienceRating === null &&
      issueTags.length === 0 &&
      !problemDescription &&
      !reviewText &&
      satisfied === null
    ) {
      return json({ success: false, error: 'At least one rating or feedback field is required.' }, 400);
    }

    const feedbackRow = {
      session_id: sessionId,
      visitor_id: visitorId,
      customer_phone: body.customerPhone ? String(body.customerPhone).replace(/\D/g, '').slice(-10) : null,
      customer_name: body.customerName ? String(body.customerName).trim().slice(0, 150) : null,
      employee_code: body.employeeCode ? String(body.employeeCode).trim().slice(0, 50) : null,
      mode: body.mode || 'sofa',
      product_name: body.productName ? String(body.productName).trim().slice(0, 150) : null,
      product_sku: body.productSku ? String(body.productSku).trim().slice(0, 100) : null,
      satisfied,
      image_rating: imageRating,
      experience_rating: experienceRating,
      issue_tags: issueTags,
      problem_description: problemDescription,
      review_text: reviewText,
      is_mock: Boolean(body.isMock)
    };

    let storedInTable = false;
    try {
      const insertRes = await fetch(`${supabaseUrl}/rest/v1/customer_feedback`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(feedbackRow)
      });

      if (insertRes.ok) {
        storedInTable = true;
      }
    } catch (err) {
      console.warn('[Feedback API] customer_feedback insert note:', err);
    }

    // Fallback: if customer_feedback table isn't created yet, persist in customer_events so zero feedback is lost
    if (!storedInTable) {
      try {
        await fetch(`${supabaseUrl}/rest/v1/customer_events`, {
          method: 'POST',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            session_id: sessionId,
            visitor_id: visitorId,
            event_name: 'customer_review_submitted',
            segment_type: 'feedback',
            segment_name: feedbackRow.product_name || feedbackRow.mode,
            metadata: feedbackRow
          })
        });
      } catch (evErr) {
        console.warn('[Feedback API] Fallback event insert note:', evErr);
      }
    }

    return json({
      success: true,
      storedInTable,
      feedback: feedbackRow
    });
  } catch (err) {
    return json({ success: false, error: err.message || 'Feedback API error' }, 500);
  }
}

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const env = context.env || {};
    const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;
    const sessionId = url.searchParams.get('session_id');
    const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 200));

    let feedbackList = [];
    let tableReady = false;

    try {
      const query = sessionId
        ? `${supabaseUrl}/rest/v1/customer_feedback?session_id=eq.${encodeURIComponent(sessionId)}&order=created_at.desc&limit=${limit}`
        : `${supabaseUrl}/rest/v1/customer_feedback?order=created_at.desc&limit=${limit}`;

      const res = await fetch(query, {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      });

      if (res.ok) {
        tableReady = true;
        const rows = await res.json();
        if (Array.isArray(rows)) feedbackList = rows;
      }
    } catch {}

    // Also pull fallback review events if table doesn't exist yet or to catch early submissions
    if (!tableReady || feedbackList.length === 0) {
      try {
        const evQuery = sessionId
          ? `${supabaseUrl}/rest/v1/customer_events?event_name=eq.customer_review_submitted&session_id=eq.${encodeURIComponent(sessionId)}&order=created_at.desc&limit=${limit}`
          : `${supabaseUrl}/rest/v1/customer_events?event_name=eq.customer_review_submitted&order=created_at.desc&limit=${limit}`;

        const evRes = await fetch(evQuery, {
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`
          }
        });

        if (evRes.ok) {
          const evRows = await evRes.json();
          if (Array.isArray(evRows) && evRows.length > 0 && feedbackList.length === 0) {
            feedbackList = evRows.map((ev) => ({
              id: ev.id,
              created_at: ev.created_at,
              ...(ev.metadata || {}),
              session_id: ev.session_id,
              visitor_id: ev.visitor_id
            }));
          }
        }
      } catch {}
    }

    // Compute aggregate summary
    let imgSum = 0;
    let imgCount = 0;
    let expSum = 0;
    let expCount = 0;
    const issueCounts = {};

    for (const f of feedbackList) {
      if (typeof f.image_rating === 'number' && f.image_rating >= 1) {
        imgSum += f.image_rating;
        imgCount++;
      }
      if (typeof f.experience_rating === 'number' && f.experience_rating >= 1) {
        expSum += f.experience_rating;
        expCount++;
      }
      if (Array.isArray(f.issue_tags)) {
        for (const tag of f.issue_tags) {
          const clean = String(tag).trim();
          if (clean) issueCounts[clean] = (issueCounts[clean] || 0) + 1;
        }
      }
    }

    const topIssues = Object.entries(issueCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);

    return json({
      success: true,
      tableReady,
      feedback: feedbackList,
      summary: {
        totalReviews: feedbackList.length,
        avgImageRating: imgCount > 0 ? Number((imgSum / imgCount).toFixed(2)) : null,
        avgExperienceRating: expCount > 0 ? Number((expSum / expCount).toFixed(2)) : null,
        imageRatingsCount: imgCount,
        experienceRatingsCount: expCount,
        topIssues
      }
    });
  } catch (err) {
    return json({ success: false, error: err.message || 'Failed to load feedback' }, 500);
  }
}
