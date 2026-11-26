-- =========================================================================
-- WAKEFIT EMPLOYEE CREDENTIALS & ATTENDING STAFF SCHEMA
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new
-- =========================================================================

-- Enable pgcrypto for UUID generation if not already active
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =========================================================================
-- 1. EMPLOYEES TABLE
-- Stores authorized store staff credentials and locations
-- =========================================================================
CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    emp_code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(100) NOT NULL DEFAULT 'Marathahalli',
    contact_detail VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employees_code ON employees(emp_code);
CREATE INDEX IF NOT EXISTS idx_employees_location ON employees(location);
CREATE INDEX IF NOT EXISTS idx_employees_active ON employees(is_active);

-- =========================================================================
-- 2. SEED AUTHORIZED EMPLOYEES
-- Preload the store staff roster
-- =========================================================================
INSERT INTO employees (emp_code, name, location, contact_detail, is_active)
VALUES
    ('2540', 'Chethan Shivappa', 'Marathahalli', '', true),
    ('2747', 'Mohammed Rahmath', 'Marathahalli', '', true),
    ('4791', 'Akhil S Kumar', 'Marathahalli', '', true),
    ('3201', 'Martin Mac Milan', 'Marathahalli', '', true),
    ('5229', 'Jeevan Sangma', 'Marathahalli', '', true),
    ('5788', 'Avula Venkatesh', 'Marathahalli', '', true),
    ('2211', 'Anmol Bharadwaj', 'Marathahalli', '', true),
    ('4710', 'Ankit Agrawal', 'Marathahalli', '', true),
    ('9999', 'Master', 'Master', '', true)
ON CONFLICT (emp_code) DO UPDATE
SET name = EXCLUDED.name,
    location = EXCLUDED.location,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- =========================================================================
-- 3. LINK ATTENDING EMPLOYEE TO CUSTOMER SESSIONS
-- Tracks which employee code attended each customer in analytics
-- =========================================================================
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_code VARCHAR(20);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_name VARCHAR(150);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_location VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_customer_sessions_emp_code ON customer_sessions(employee_code);

-- =========================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active employees" ON employees;
CREATE POLICY "Public can view active employees" ON employees
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can insert employees" ON employees;
CREATE POLICY "Public can insert employees" ON employees
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public can update employees" ON employees;
CREATE POLICY "Public can update employees" ON employees
    FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Public can delete employees" ON employees;
CREATE POLICY "Public can delete employees" ON employees
    FOR DELETE USING (true);
