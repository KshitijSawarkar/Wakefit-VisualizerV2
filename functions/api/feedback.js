// @ts-nocheck
// Cloudflare Pages Function: Customer Visualization Feedback API (4 Core Questions + Ratings)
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

function normalizeHelpedDecision(val) {
  const v = String(val || '').toLowerCase().trim();
  if (v === 'yes' || v === 'somewhere' || v === 'somewhat' || v === 'no') return v;
  return null;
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

    const colorRating = normalizeRating(body.colorRating);
    const fitRating = normalizeRating(body.fitRating);
    const imageRating = normalizeRating(body.imageRating);
    const staffRating = normalizeRating(body.staffRating);
    const experienceRating = normalizeRating(body.experienceRating) ?? staffRating;

    const cleanTagArray = (arr, max = 12) =>
      Array.isArray(arr) ? arr.map((t) => String(t).trim()).filter(Boolean).slice(0, max) : [];

    const colorLikedTags = cleanTagArray(body.colorLikedTags);
    const colorDislikedTags = cleanTagArray(body.colorDislikedTags);
    const fitLikedTags = cleanTagArray(body.fitLikedTags);
    const fitDislikedTags = cleanTagArray(body.fitDislikedTags);
    const overallLikedTags = cleanTagArray(body.overallLikedTags);
    const overallDislikedTags = cleanTagArray(body.overallDislikedTags);
    const staffLikedTags = cleanTagArray(body.staffLikedTags);
    const staffDislikedTags = cleanTagArray(body.staffDislikedTags);

    const likedTags = Array.from(
      new Set([...cleanTagArray(body.likedTags), ...colorLikedTags, ...fitLikedTags, ...overallLikedTags, ...staffLikedTags])
    ).slice(0, 20);
    const issueTags = Array.from(
      new Set([...cleanTagArray(body.issueTags, 15), ...colorDislikedTags, ...fitDislikedTags, ...overallDislikedTags, ...staffDislikedTags])
    ).slice(0, 20);
    const problemDescription = body.problemDescription ? String(body.problemDescription).trim().slice(0, 1500) : null;
    const expectedFeatures = cleanTagArray(body.expectedFeatures, 10);
    const rawExpectation = body.featureRequestNote ?? body.expectationIssues;
    const featureRequestNote = rawExpectation ? String(rawExpectation).trim().slice(0, 1500) : null;
    const helpedDecision = normalizeHelpedDecision(body.helpedDecision);
    const staffAssisted =
      typeof body.staffAssisted === 'boolean'
        ? body.staffAssisted
        : staffRating !== null
          ? staffRating >= 4
          : null;
    const rawReview = body.reviewText ?? body.suggestions ?? rawExpectation;
    const reviewText = rawReview ? String(rawReview).trim().slice(0, 1500) : null;
    const satisfied =
      typeof body.satisfied === 'boolean'
        ? body.satisfied
        : imageRating !== null
          ? imageRating >= 4
          : null;

    if (
      colorRating === null &&
      fitRating === null &&
      imageRating === null &&
      staffRating === null &&
      experienceRating === null &&
      likedTags.length === 0 &&
      issueTags.length === 0 &&
      !problemDescription &&
      expectedFeatures.length === 0 &&
      !featureRequestNote &&
      !helpedDecision &&
      staffAssisted === null &&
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
      color_rating: colorRating,
      fit_rating: fitRating,
      image_rating: imageRating,
      staff_rating: staffRating,
      experience_rating: experienceRating,
      color_liked_tags: colorLikedTags,
      color_disliked_tags: colorDislikedTags,
      fit_liked_tags: fitLikedTags,
      fit_disliked_tags: fitDislikedTags,
      overall_liked_tags: overallLikedTags,
      overall_disliked_tags: overallDislikedTags,
      staff_liked_tags: staffLikedTags,
      staff_disliked_tags: staffDislikedTags,
      liked_tags: likedTags,
      issue_tags: issueTags,
      problem_description: problemDescription,
      expected_features: expectedFeatures,
      feature_request_note: featureRequestNote,
      helped_decision: helpedDecision,
      staff_assisted: staffAssisted,
      review_text: reviewText,
      is_mock: Boolean(body.isMock)
    };

    let storedInTable = false;
    let strippedColumns = false;
    try {
      let currentRow = { ...feedbackRow };
      for (let attempt = 0; attempt < 22; attempt++) {
        const insertRes = await fetch(`${supabaseUrl}/rest/v1/customer_feedback`, {
          method: 'POST',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify(currentRow)
        });

        if (insertRes.ok) {
          storedInTable = true;
          break;
        }

        if (insertRes.status === 400) {
          const errText = await insertRes.text().catch(() => '');
          const match = errText.match(/Could not find the '([^']+)' column/i);
          if (match && match[1] && (match[1] in currentRow)) {
            delete currentRow[match[1]];
            strippedColumns = true;
            continue;
          }
        }
        break;
      }
    } catch (err) {
      console.warn('[Feedback API] customer_feedback insert note:', err);
    }

    // Store event mirror if table doesn't exist yet OR if newer v2 columns weren't added to SQL yet
    if (!storedInTable || strippedColumns) {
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
      v2ColumnsMissing: strippedColumns,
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

    const query = sessionId
      ? `${supabaseUrl}/rest/v1/customer_feedback?session_id=eq.${encodeURIComponent(sessionId)}&order=created_at.desc&limit=${limit}`
      : `${supabaseUrl}/rest/v1/customer_feedback?order=created_at.desc&limit=${limit}`;

    const evQuery = sessionId
      ? `${supabaseUrl}/rest/v1/customer_events?event_name=eq.customer_review_submitted&session_id=eq.${encodeURIComponent(sessionId)}&order=created_at.desc&limit=${limit}`
      : `${supabaseUrl}/rest/v1/customer_events?event_name=eq.customer_review_submitted&order=created_at.desc&limit=${limit}`;

    const [res, evRes] = await Promise.all([
      fetch(query, {
        headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
      }).catch(() => null),
      fetch(evQuery, {
        headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
      }).catch(() => null)
    ]);

    if (res && res.ok) {
      tableReady = true;
      const rows = await res.json();
      if (Array.isArray(rows)) feedbackList = rows;
    }

    // Merge v2 metadata from customer_events in case older customer_feedback rows lacked v2 columns
    if (evRes && evRes.ok) {
      const evRows = await evRes.json();
      if (Array.isArray(evRows) && evRows.length > 0) {
        if (feedbackList.length === 0) {
          feedbackList = evRows.map((ev) => ({
            id: ev.id,
            created_at: ev.created_at,
            ...(ev.metadata || {}),
            session_id: ev.session_id,
            visitor_id: ev.visitor_id
          }));
        } else {
          // Enrich matching session feedback rows using best-matched customer_events metadata
          const evBySession = new Map();
          for (const ev of evRows) {
            if (!ev.session_id) continue;
            if (!evBySession.has(ev.session_id)) evBySession.set(ev.session_id, []);
            evBySession.get(ev.session_id).push(ev);
          }
          const usedEventIds = new Set();
          feedbackList = feedbackList.map((fb) => {
            const candidates = evBySession.get(fb.session_id) || [];
            if (candidates.length === 0) return fb;
            const fbTime = fb.created_at ? new Date(fb.created_at).getTime() : 0;
            let bestEv = null;
            let bestScore = -1;
            for (const ev of candidates) {
              if (ev.id && usedEventIds.has(ev.id)) continue;
              const m = ev.metadata || {};
              let score = 0;
              if ((m.review_text || null) === (fb.review_text || null)) score += 4;
              if ((m.problem_description || null) === (fb.problem_description || null)) score += 4;
              if ((m.image_rating ?? null) === (fb.image_rating ?? null)) score += 2;
              if ((m.experience_rating ?? null) === (fb.experience_rating ?? null)) score += 2;
              if ((m.product_name || null) === (fb.product_name || null)) score += 2;
              const evTime = ev.created_at ? new Date(ev.created_at).getTime() : 0;
              const diffSec = Math.abs(fbTime - evTime) / 1000;
              if (diffSec <= 120) score += 3;
              if (score > bestScore) {
                bestScore = score;
                bestEv = ev;
              }
            }
            if (!bestEv || bestScore < 4) return fb;
            if (bestEv.id) usedEventIds.add(bestEv.id);
            const m = bestEv.metadata || {};
            return {
              ...fb,
              color_rating: fb.color_rating ?? m.color_rating ?? null,
              fit_rating: fb.fit_rating ?? m.fit_rating ?? null,
              staff_rating: fb.staff_rating ?? m.staff_rating ?? null,
              color_liked_tags: (Array.isArray(fb.color_liked_tags) && fb.color_liked_tags.length > 0) ? fb.color_liked_tags : (m.color_liked_tags || []),
              color_disliked_tags: (Array.isArray(fb.color_disliked_tags) && fb.color_disliked_tags.length > 0) ? fb.color_disliked_tags : (m.color_disliked_tags || []),
              fit_liked_tags: (Array.isArray(fb.fit_liked_tags) && fb.fit_liked_tags.length > 0) ? fb.fit_liked_tags : (m.fit_liked_tags || []),
              fit_disliked_tags: (Array.isArray(fb.fit_disliked_tags) && fb.fit_disliked_tags.length > 0) ? fb.fit_disliked_tags : (m.fit_disliked_tags || []),
              overall_liked_tags: (Array.isArray(fb.overall_liked_tags) && fb.overall_liked_tags.length > 0) ? fb.overall_liked_tags : (m.overall_liked_tags || []),
              overall_disliked_tags: (Array.isArray(fb.overall_disliked_tags) && fb.overall_disliked_tags.length > 0) ? fb.overall_disliked_tags : (m.overall_disliked_tags || []),
              staff_liked_tags: (Array.isArray(fb.staff_liked_tags) && fb.staff_liked_tags.length > 0) ? fb.staff_liked_tags : (m.staff_liked_tags || []),
              staff_disliked_tags: (Array.isArray(fb.staff_disliked_tags) && fb.staff_disliked_tags.length > 0) ? fb.staff_disliked_tags : (m.staff_disliked_tags || []),
              liked_tags: (Array.isArray(fb.liked_tags) && fb.liked_tags.length > 0)
                ? fb.liked_tags
                : (m.liked_tags || []),
              staff_assisted: typeof fb.staff_assisted === 'boolean'
                ? fb.staff_assisted
                : (typeof m.staff_assisted === 'boolean' ? m.staff_assisted : null),
              expected_features: (Array.isArray(fb.expected_features) && fb.expected_features.length > 0)
                ? fb.expected_features
                : (m.expected_features || []),
              feature_request_note: fb.feature_request_note || m.feature_request_note || null,
              helped_decision: fb.helped_decision || m.helped_decision || null
            };
          });
        }
      }
    }

    // Compute aggregate summary across the 5 rating & feedback metrics
    let colorSum = 0;
    let colorCount = 0;
    let fitSum = 0;
    let fitCount = 0;
    let imgSum = 0;
    let imgCount = 0;
    let staffSum = 0;
    let staffCount = 0;
    let expSum = 0;
    let expCount = 0;
    let likedYes = 0;
    let likedNo = 0;
    let staffAssistedYes = 0;
    let staffAssistedNo = 0;
    let decisionYes = 0;
    let decisionSomewhat = 0;
    let decisionNo = 0;
    const likedFactorCounts = {};
    const issueCounts = {};
    const featureCounts = {};

    for (const f of feedbackList) {
      if (f.satisfied === true) likedYes++;
      else if (f.satisfied === false) likedNo++;

      if (f.staff_assisted === true) staffAssistedYes++;
      else if (f.staff_assisted === false) staffAssistedNo++;

      if (f.helped_decision === 'yes') decisionYes++;
      else if (f.helped_decision === 'somewhat' || f.helped_decision === 'somewhere') decisionSomewhat++;
      else if (f.helped_decision === 'no') decisionNo++;

      if (typeof f.color_rating === 'number' && f.color_rating >= 1) {
        colorSum += f.color_rating;
        colorCount++;
      }
      if (typeof f.fit_rating === 'number' && f.fit_rating >= 1) {
        fitSum += f.fit_rating;
        fitCount++;
      }
      if (typeof f.image_rating === 'number' && f.image_rating >= 1) {
        imgSum += f.image_rating;
        imgCount++;
      }
      if (typeof f.staff_rating === 'number' && f.staff_rating >= 1) {
        staffSum += f.staff_rating;
        staffCount++;
      }
      if (typeof f.experience_rating === 'number' && f.experience_rating >= 1) {
        expSum += f.experience_rating;
        expCount++;
      }
      if (Array.isArray(f.liked_tags)) {
        for (const tag of f.liked_tags) {
          const clean = String(tag).trim();
          if (clean) likedFactorCounts[clean] = (likedFactorCounts[clean] || 0) + 1;
        }
      }
      if (Array.isArray(f.issue_tags)) {
        for (const tag of f.issue_tags) {
          const clean = String(tag).trim();
          if (clean) issueCounts[clean] = (issueCounts[clean] || 0) + 1;
        }
      }
      if (Array.isArray(f.expected_features)) {
        for (const feat of f.expected_features) {
          const clean = String(feat).trim();
          if (clean) featureCounts[clean] = (featureCounts[clean] || 0) + 1;
        }
      }
    }

    const topLikedFactors = Object.entries(likedFactorCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);

    const topIssues = Object.entries(issueCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);

    const topExpectedFeatures = Object.entries(featureCounts)
      .map(([feature, count]) => ({ feature, count }))
      .sort((a, b) => b.count - a.count);

    return json({
      success: true,
      tableReady,
      feedback: feedbackList,
      summary: {
        totalReviews: feedbackList.length,
        avgColorRating: colorCount > 0 ? Number((colorSum / colorCount).toFixed(2)) : null,
        avgFitRating: fitCount > 0 ? Number((fitSum / fitCount).toFixed(2)) : null,
        avgImageRating: imgCount > 0 ? Number((imgSum / imgCount).toFixed(2)) : null,
        avgStaffRating: staffCount > 0 ? Number((staffSum / staffCount).toFixed(2)) : null,
        avgExperienceRating: expCount > 0 ? Number((expSum / expCount).toFixed(2)) : null,
        colorRatingsCount: colorCount,
        fitRatingsCount: fitCount,
        imageRatingsCount: imgCount,
        staffRatingsCount: staffCount,
        experienceRatingsCount: expCount,
        likedYes,
        likedNo,
        staffAssistedYes,
        staffAssistedNo,
        decisionYes,
        decisionSomewhat,
        decisionNo,
        topLikedFactors,
        topIssues,
        topExpectedFeatures
      }
    });
  } catch (err) {
    return json({ success: false, error: err.message || 'Failed to load feedback' }, 500);
  }
}
