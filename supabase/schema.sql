-- ============================================================
-- CropWise Satellite Decision Support -- Database Schema (PostgreSQL / Supabase)
-- ============================================================

-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. FIELDS TABLE
CREATE TABLE IF NOT EXISTS public.fields (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    lat NUMERIC(10, 6) NOT NULL,
    lon NUMERIC(10, 6) NOT NULL,
    area NUMERIC(10, 2), -- Area in acres
    current_crop TEXT,
    previous_crop TEXT,
    irrigation TEXT, -- e.g. 'Drip', 'Sprinkler', 'Flood', 'Rainfed'
    priorities JSONB DEFAULT '[]'::jsonb, -- e.g. ["water", "yield", "soil"]
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. CLIMATE CACHE TABLE (Cached responses for NASA POWER, Open-Meteo, etc.)
CREATE TABLE IF NOT EXISTS public.climate_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    field_key TEXT NOT NULL UNIQUE, -- e.g. "21.15_79.09_nasa_power"
    source TEXT NOT NULL,           -- e.g. "NASA POWER AG Daily", "Open-Meteo"
    data JSONB NOT NULL,
    fetched_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. CROP TRAITS TABLE
CREATE TABLE IF NOT EXISTS public.crop_traits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crop TEXT NOT NULL UNIQUE,
    water_need TEXT NOT NULL,         -- 'Low', 'Medium', 'High', 'Very High'
    n_fixing BOOLEAN DEFAULT FALSE,
    root_depth TEXT NOT NULL,         -- 'Shallow', 'Medium', 'Deep'
    season TEXT NOT NULL,             -- 'Kharif', 'Rabi', 'Zaid', 'Annual'
    income_level TEXT NOT NULL,       -- 'Low', 'Medium', 'High', 'Very High'
    erosion_protection TEXT NOT NULL, -- 'Low', 'Moderate', 'High', 'Excellent'
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ROTATION RESULTS TABLE
CREATE TABLE IF NOT EXISTS public.rotation_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    field_id UUID REFERENCES public.fields(id) ON DELETE CASCADE,
    strategy_name TEXT NOT NULL,
    projected_yield NUMERIC(10, 2),
    nitrogen_impact NUMERIC(10, 2),
    water_requirement NUMERIC(10, 2),
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. LEAF DIAGNOSES TABLE
CREATE TABLE IF NOT EXISTS public.leaf_diagnoses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    field_id UUID REFERENCES public.fields(id) ON DELETE CASCADE,
    image_url TEXT,
    top_diagnosis TEXT NOT NULL,
    confidence NUMERIC(5, 2) NOT NULL,
    detections JSONB DEFAULT '[]'::jsonb,
    treatment_plan JSONB DEFAULT '{}'::jsonb,
    verified_by_expert BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. SENSOR READINGS TABLE
CREATE TABLE IF NOT EXISTS public.sensor_readings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    field_id UUID REFERENCES public.fields(id) ON DELETE CASCADE,
    time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    soil_moisture NUMERIC(5, 2), -- % Volumetric Water Content
    temperature NUMERIC(5, 2),   -- deg C
    humidity NUMERIC(5, 2),      -- %
    rain NUMERIC(5, 2),          -- mm
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. FIELD LOG TABLE
CREATE TABLE IF NOT EXISTS public.field_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    field_id UUID REFERENCES public.fields(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    action TEXT NOT NULL,        -- 'irrigated', 'fertilized', 'sprayed', 'sowed'
    note TEXT,
    tags JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. CHAT MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    field_id UUID REFERENCES public.fields(id) ON DELETE CASCADE,
    sender TEXT NOT NULL CHECK (sender IN ('farmer', 'ai', 'system')),
    message TEXT NOT NULL,
    language TEXT DEFAULT 'en',  -- 'en', 'hi', 'mr'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================

ALTER TABLE public.fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.climate_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crop_traits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rotation_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaf_diagnoses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensor_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- 1. Fields Policies
DROP POLICY IF EXISTS "Users can manage their own fields" ON public.fields;
CREATE POLICY "Users can manage their own fields"
ON public.fields
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 2. Climate Cache Policies (Shared cache accessible to authenticated & service roles)
DROP POLICY IF EXISTS "Allow public read access to climate cache" ON public.climate_cache;
CREATE POLICY "Allow public read access to climate cache"
ON public.climate_cache
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow authenticated or service insert/update to climate cache" ON public.climate_cache;
CREATE POLICY "Allow authenticated or service insert/update to climate cache"
ON public.climate_cache
FOR ALL
USING (auth.role() = 'authenticated' OR auth.role() = 'service_role')
WITH CHECK (auth.role() = 'authenticated' OR auth.role() = 'service_role');

-- 3. Crop Traits Policies (Public read-only reference data)
DROP POLICY IF EXISTS "Allow public read access to crop traits" ON public.crop_traits;
CREATE POLICY "Allow public read access to crop traits"
ON public.crop_traits
FOR SELECT
USING (true);

-- 4. Rotation Results Policies
DROP POLICY IF EXISTS "Users can manage rotation results for their fields" ON public.rotation_results;
CREATE POLICY "Users can manage rotation results for their fields"
ON public.rotation_results
FOR ALL
USING (
    EXISTS (SELECT 1 FROM public.fields WHERE fields.id = rotation_results.field_id AND fields.user_id = auth.uid())
)
WITH CHECK (
    EXISTS (SELECT 1 FROM public.fields WHERE fields.id = rotation_results.field_id AND fields.user_id = auth.uid())
);

-- 5. Leaf Diagnoses Policies
DROP POLICY IF EXISTS "Users can manage leaf diagnoses for their fields" ON public.leaf_diagnoses;
CREATE POLICY "Users can manage leaf diagnoses for their fields"
ON public.leaf_diagnoses
FOR ALL
USING (
    EXISTS (SELECT 1 FROM public.fields WHERE fields.id = leaf_diagnoses.field_id AND fields.user_id = auth.uid())
)
WITH CHECK (
    EXISTS (SELECT 1 FROM public.fields WHERE fields.id = leaf_diagnoses.field_id AND fields.user_id = auth.uid())
);

-- 6. Sensor Readings Policies
DROP POLICY IF EXISTS "Users can view sensor readings for their fields" ON public.sensor_readings;
CREATE POLICY "Users can view sensor readings for their fields"
ON public.sensor_readings
FOR SELECT
USING (
    EXISTS (SELECT 1 FROM public.fields WHERE fields.id = sensor_readings.field_id AND fields.user_id = auth.uid())
);

DROP POLICY IF EXISTS "Service or authenticated can insert sensor readings" ON public.sensor_readings;
CREATE POLICY "Service or authenticated can insert sensor readings"
ON public.sensor_readings
FOR INSERT
WITH CHECK (true);

-- 7. Field Log Policies
DROP POLICY IF EXISTS "Users can manage field logs for their fields" ON public.field_log;
CREATE POLICY "Users can manage field logs for their fields"
ON public.field_log
FOR ALL
USING (
    EXISTS (SELECT 1 FROM public.fields WHERE fields.id = field_log.field_id AND fields.user_id = auth.uid())
)
WITH CHECK (
    EXISTS (SELECT 1 FROM public.fields WHERE fields.id = field_log.field_id AND fields.user_id = auth.uid())
);

-- 8. Chat Messages Policies
DROP POLICY IF EXISTS "Users can manage chat messages for their fields" ON public.chat_messages;
CREATE POLICY "Users can manage chat messages for their fields"
ON public.chat_messages
FOR ALL
USING (
    EXISTS (SELECT 1 FROM public.fields WHERE fields.id = chat_messages.field_id AND fields.user_id = auth.uid())
)
WITH CHECK (
    EXISTS (SELECT 1 FROM public.fields WHERE fields.id = chat_messages.field_id AND fields.user_id = auth.uid())
);

-- ============================================================
-- SEED DATA: 15 Common Indian Crops
-- (Marked as a baseline starting dataset needing local agricultural review)
-- ============================================================

INSERT INTO public.crop_traits (crop, water_need, n_fixing, root_depth, season, income_level, erosion_protection, notes)
VALUES
    ('Sugarcane', 'Very High', false, 'Deep', 'Annual', 'High', 'Moderate', 'Baseline dataset: High biomass, 12-18 month duration. Needs local KVK validation for specific cultivars (e.g. Co 86032).'),
    ('Soybean', 'Medium', true, 'Medium', 'Kharif', 'Medium', 'Moderate', 'Baseline dataset: Biological N-fixation fixes 60-120 kg N/ha. Disrupts stem borer and fall armyworm lifecycles.'),
    ('Cotton', 'High', false, 'Deep', 'Kharif', 'High', 'Low', 'Baseline dataset: Susceptible to bollworm and sucking pests. Deep taproot.'),
    ('Maize', 'Medium', false, 'Medium', 'Kharif', 'Medium', 'Moderate', 'Baseline dataset: Fast growth, V6 stage nitrogen critical. Needs local review for hybrid vs desi varieties.'),
    ('Onion', 'Medium', false, 'Shallow', 'Rabi', 'High', 'Low', 'Baseline dataset: Shallow fibrous roots, high market volatility. Susceptible to thrips and purple blotch.'),
    ('Wheat', 'Medium', false, 'Medium', 'Rabi', 'Medium', 'High', 'Baseline dataset: Primary rabi staple. Sensitive to terminal heat stress above 35 deg C during grain filling.'),
    ('Chickpea', 'Low', true, 'Deep', 'Rabi', 'Medium', 'Moderate', 'Baseline dataset: High drought tolerance. Root nodules fix atmospheric nitrogen for subsequent Kharif crop.'),
    ('Pigeon Pea (Tur)', 'Low', true, 'Deep', 'Kharif', 'High', 'High', 'Baseline dataset: Long duration legume (150-180 days). Deep taproot breaks soil plow pans.'),
    ('Pearl Millet (Bajra)', 'Low', false, 'Deep', 'Kharif', 'Low', 'High', 'Baseline dataset: Exceptional heat and drought tolerance. Ideal for arid and semi-arid light soils.'),
    ('Sorghum (Jowar)', 'Low', false, 'Deep', 'Kharif', 'Low', 'High', 'Baseline dataset: Multi-cut fodder or grain. High water use efficiency, withstands intermittent drought.'),
    ('Groundnut', 'Medium', true, 'Shallow', 'Kharif', 'High', 'Excellent', 'Baseline dataset: Legume groundcover offering superior soil erosion defense and leaf litter recycling.'),
    ('Green Gram (Moong)', 'Low', true, 'Shallow', 'Zaid', 'Medium', 'High', 'Baseline dataset: Short duration (60-65 days) catch crop. Ideal summer / zaid green manuring rotation.'),
    ('Black Gram (Urad)', 'Low', true, 'Shallow', 'Kharif', 'Medium', 'High', 'Baseline dataset: Fast-growing pulse suitable for intercropping with cotton or sugarcane.'),
    ('Rice (Paddy)', 'Very High', false, 'Shallow', 'Kharif', 'Medium', 'Low', 'Baseline dataset: Anaerobic flooded conditions or direct seeded. High methane and water footprint.'),
    ('Mustard', 'Low', false, 'Medium', 'Rabi', 'Medium', 'Moderate', 'Baseline dataset: Low water requirement oilseed. High pest trap-crop potential when paired with cole crops.')
ON CONFLICT (crop) DO NOTHING;
