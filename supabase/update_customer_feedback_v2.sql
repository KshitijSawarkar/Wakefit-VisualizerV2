-- =========================================================================
-- ADD EXPECTED FEATURES & DECISION HELP COLUMNS TO EXISTING customer_feedback
-- Run once in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
-- =========================================================================

ALTER TABLE customer_feedback
  ADD COLUMN IF NOT EXISTS expected_features JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS feature_request_note TEXT,
  ADD COLUMN IF NOT EXISTS helped_decision VARCHAR(30),
  ADD COLUMN IF NOT EXISTS liked_tags JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS staff_assisted BOOLEAN,
  ADD COLUMN IF NOT EXISTS color_rating INTEGER,
  ADD COLUMN IF NOT EXISTS fit_rating INTEGER,
  ADD COLUMN IF NOT EXISTS staff_rating INTEGER,
  ADD COLUMN IF NOT EXISTS color_liked_tags JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS color_disliked_tags JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS fit_liked_tags JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS fit_disliked_tags JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS overall_liked_tags JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS overall_disliked_tags JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS staff_liked_tags JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS staff_disliked_tags JSONB DEFAULT '[]'::jsonb;
