// Built-in high-fidelity sample fallback data for demo coordinates (lat 21.1458, lon 79.0882 - Central India / Vidarbha-Maharashtra)
// Returned whenever upstream external APIs fail or time out, with `sample: true`

export const SAMPLE_CLIMATE_DATA = {
  source: 'NASA POWER AG Daily Climatology (model-based soil wetness) [Built-in Sample Fallback]',
  coordinates: { lat: 21.1458, lon: 79.0882 },
  time_range: '5-Year Baseline (2019–2024)',
  monthly_stats: [
    { month: 'Jan', t2m: 20.4, t2m_max: 28.2, t2m_min: 12.8, rainfall_mm: 12.4, evland_mm_day: 2.8, solar_mj_m2: 17.5, gwettop: 0.28, gwetroot: 0.35 },
    { month: 'Feb', t2m: 23.8, t2m_max: 32.1, t2m_min: 15.6, rainfall_mm: 18.2, evland_mm_day: 3.4, solar_mj_m2: 20.2, gwettop: 0.24, gwetroot: 0.30 },
    { month: 'Mar', t2m: 28.9, t2m_max: 37.4, t2m_min: 20.5, rainfall_mm: 15.6, evland_mm_day: 4.6, solar_mj_m2: 22.8, gwettop: 0.18, gwetroot: 0.25 },
    { month: 'Apr', t2m: 33.5, t2m_max: 41.8, t2m_min: 25.3, rainfall_mm: 10.1, evland_mm_day: 5.8, solar_mj_m2: 24.5, gwettop: 0.14, gwetroot: 0.20 },
    { month: 'May', t2m: 35.8, t2m_max: 43.6, t2m_min: 28.1, rainfall_mm: 14.5, evland_mm_day: 6.2, solar_mj_m2: 25.2, gwettop: 0.11, gwetroot: 0.16 },
    { month: 'Jun', t2m: 31.4, t2m_max: 37.9, t2m_min: 25.4, rainfall_mm: 174.8, evland_mm_day: 4.5, solar_mj_m2: 19.8, gwettop: 0.52, gwetroot: 0.58 },
    { month: 'Jul', t2m: 27.2, t2m_max: 31.2, t2m_min: 23.5, rainfall_mm: 312.4, evland_mm_day: 3.2, solar_mj_m2: 14.2, gwettop: 0.78, gwetroot: 0.82 },
    { month: 'Aug', t2m: 26.5, t2m_max: 30.1, t2m_min: 23.1, rainfall_mm: 278.6, evland_mm_day: 3.0, solar_mj_m2: 14.8, gwettop: 0.81, gwetroot: 0.85 },
    { month: 'Sep', t2m: 27.1, t2m_max: 31.8, t2m_min: 22.8, rainfall_mm: 182.3, evland_mm_day: 3.5, solar_mj_m2: 17.6, gwettop: 0.65, gwetroot: 0.72 },
    { month: 'Oct', t2m: 26.3, t2m_max: 32.5, t2m_min: 20.2, rainfall_mm: 58.7, evland_mm_day: 3.6, solar_mj_m2: 19.4, gwettop: 0.42, gwetroot: 0.51 },
    { month: 'Nov', t2m: 22.7, t2m_max: 30.2, t2m_min: 15.4, rainfall_mm: 22.1, evland_mm_day: 3.1, solar_mj_m2: 18.1, gwettop: 0.32, gwetroot: 0.41 },
    { month: 'Dec', t2m: 19.8, t2m_max: 27.8, t2m_min: 12.1, rainfall_mm: 8.5, evland_mm_day: 2.7, solar_mj_m2: 16.9, gwettop: 0.29, gwetroot: 0.37 },
  ],
  crop_stress_calendar: [
    { month: 'Jan', heat_stress_days: 0, cold_stress_days: 2, max_dry_spell_days: 22, stress_rating: 'Low' },
    { month: 'Feb', heat_stress_days: 0, cold_stress_days: 0, max_dry_spell_days: 24, stress_rating: 'Low' },
    { month: 'Mar', heat_stress_days: 8, cold_stress_days: 0, max_dry_spell_days: 28, stress_rating: 'Moderate' },
    { month: 'Apr', heat_stress_days: 22, cold_stress_days: 0, max_dry_spell_days: 27, stress_rating: 'High' },
    { month: 'May', heat_stress_days: 26, cold_stress_days: 0, max_dry_spell_days: 26, stress_rating: 'Severe' },
    { month: 'Jun', heat_stress_days: 9, cold_stress_days: 0, max_dry_spell_days: 11, stress_rating: 'Moderate' },
    { month: 'Jul', heat_stress_days: 0, cold_stress_days: 0, max_dry_spell_days: 4, stress_rating: 'Low (Waterlogged Risk)' },
    { month: 'Aug', heat_stress_days: 0, cold_stress_days: 0, max_dry_spell_days: 5, stress_rating: 'Low' },
    { month: 'Sep', heat_stress_days: 0, cold_stress_days: 0, max_dry_spell_days: 8, stress_rating: 'Low' },
    { month: 'Oct', heat_stress_days: 1, cold_stress_days: 0, max_dry_spell_days: 18, stress_rating: 'Low' },
    { month: 'Nov', heat_stress_days: 0, cold_stress_days: 0, max_dry_spell_days: 25, stress_rating: 'Low' },
    { month: 'Dec', heat_stress_days: 0, cold_stress_days: 3, max_dry_spell_days: 29, stress_rating: 'Low' },
  ],
  daily_model: [
    { date: '2026-11-09', soil_wetness_percent: 36.0, temperature_c: 26.1 },
    { date: '2026-11-10', soil_wetness_percent: 35.4, temperature_c: 25.8 },
    { date: '2026-11-11', soil_wetness_percent: 34.8, temperature_c: 26.4 },
    { date: '2026-11-12', soil_wetness_percent: 34.1, temperature_c: 26.7 },
    { date: '2026-11-13', soil_wetness_percent: 33.6, temperature_c: 26.0 },
    { date: '2026-11-14', soil_wetness_percent: 33.0, temperature_c: 26.6 },
    { date: '2026-11-15', soil_wetness_percent: 32.4, temperature_c: 26.2 },
  ],
  daily_model_period: 'sample',
}

export const SAMPLE_FORECAST_DATA = {
  source: 'Open-Meteo 7-Day Forecast & Air Quality (Note: NASA POWER has no forecast capability) [Built-in Sample Fallback]',
  coordinates: { lat: 21.1458, lon: 79.0882 },
  daily_forecast: [
    { date: '2026-11-15', day: 'Today', temp_max: 32.4, temp_min: 17.8, precipitation_mm: 0.0, precipitation_prob: 5, windspeed_kmh: 12.1, soil_moisture_vwc: 28.4, condition: 'Clear / Sunny' },
    { date: '2026-11-16', day: 'Mon', temp_max: 33.1, temp_min: 18.2, precipitation_mm: 0.0, precipitation_prob: 5, windspeed_kmh: 11.5, soil_moisture_vwc: 27.6, condition: 'Sunny' },
    { date: '2026-11-17', day: 'Tue', temp_max: 33.8, temp_min: 19.0, precipitation_mm: 0.0, precipitation_prob: 10, windspeed_kmh: 14.2, soil_moisture_vwc: 26.5, condition: 'Partly Cloudy' },
    { date: '2026-11-18', day: 'Wed', temp_max: 32.9, temp_min: 18.5, precipitation_mm: 2.4, precipitation_prob: 45, windspeed_kmh: 18.6, soil_moisture_vwc: 29.1, condition: 'Scattered Showers' },
    { date: '2026-11-19', day: 'Thu', temp_max: 31.5, temp_min: 17.6, precipitation_mm: 0.2, precipitation_prob: 20, windspeed_kmh: 13.0, soil_moisture_vwc: 28.0, condition: 'Partly Cloudy' },
    { date: '2026-11-20', day: 'Fri', temp_max: 32.0, temp_min: 16.9, precipitation_mm: 0.0, precipitation_prob: 5, windspeed_kmh: 10.4, soil_moisture_vwc: 27.1, condition: 'Clear' },
    { date: '2026-11-21', day: 'Sat', temp_max: 32.7, temp_min: 17.2, precipitation_mm: 0.0, precipitation_prob: 0, windspeed_kmh: 9.8, soil_moisture_vwc: 26.2, condition: 'Sunny' },
  ],
  air_quality: {
    aqi_european: 68,
    pm2_5: 38.4, // µg/m³
    pm10: 74.2,  // µg/m³
    co: 412,     // µg/m³
    no2: 24.6,   // µg/m³
    advisory: 'Moderate Air Quality. Suitable for field operations; avoid burning crop residues.',
  },
}

export const SAMPLE_SOIL_DATA = {
  source: 'ISRIC SoilGrids 250m REST API [Built-in Sample Fallback]',
  coordinates: { lat: 21.1458, lon: 79.0882 },
  soil_classification: {
    wrb_class: 'Chromic Vertisol',
    common_name: 'Deep Black Cotton Soil (Regur)',
    drainage_class: 'Moderately well drained to imperfectly drained',
    profile_depth_cm: 120,
  },
  layers: [
    { depth: '0-5cm', ph: 7.2, clay_percent: 51.4, sand_percent: 16.2, silt_percent: 32.4, organic_carbon_g_kg: 8.4, nitrogen_cg_kg: 82 },
    { depth: '5-15cm', ph: 7.4, clay_percent: 53.1, sand_percent: 15.0, silt_percent: 31.9, organic_carbon_g_kg: 7.1, nitrogen_cg_kg: 74 },
    { depth: '15-30cm', ph: 7.6, clay_percent: 54.8, sand_percent: 14.5, silt_percent: 30.7, organic_carbon_g_kg: 5.6, nitrogen_cg_kg: 61 },
  ],
  agronomic_summary: {
    soil_type: 'Clay Loam / Heavy Clay',
    ph_status: 'Slightly Alkaline (7.4)',
    organic_matter: 'Medium (0.72% Organic Carbon)',
    cation_exchange_capacity: 'High (42 cmol/kg) — superior nutrient retention',
    water_holding_capacity: 'Very High (180 mm/meter root depth)',
    drainage_recommendation: 'Incorporate broadbed furrow (BBF) to prevent monsoon waterlogging; deep cracks during dry spells reduce weed root establishment.',
  },
}

export const SAMPLE_TERRAIN_DATA = {
  source: 'Open-Meteo Elevation API (High-resolution global DEM stand-in for NASA SRTM 30m) [Built-in Sample Fallback]',
  coordinates: { lat: 21.1458, lon: 79.0882 },
  elevation_meters: 312.0,
  slope_percentage: 1.4,
  slope_category: 'Nearly Level (0-2%)',
  erosion_risk: 'Low Erosion Risk (Flat / gentle plain)',
  topography_recommendations: [
    'Terrain is well suited for mechanized sowing and surface drip irrigation.',
    'Minimal sheet erosion hazard under normal rainfall intensities.',
    'Ensure boundary contour drainage channels to mitigate localized ponding during high-intensity monsoon events.',
  ],
}

export const STATIC_GRACE_WATER_TREND = {
  source: 'NASA GRACE-FO (Gravity Recovery and Climate Experiment Follow-On) - Level-3 Terrestrial Water Storage Anomaly (TWSA)',
  region: 'Central India / Deccan Plateau Ground Water Province (covering Maharashtra, Vidarbha & Marathwada)',
  spatial_resolution: '0.5° × 0.5° (approx 50km equivalent water thickness)',
  units: 'cm equivalent water thickness anomaly relative to 2004–2009 baseline',
  time_series: [
    { year: 2018, twsa_cm: -4.8, monsoon_recharge_cm: +12.4, summer_drawdown_cm: -17.2, status: 'Mild Deficit' },
    { year: 2019, twsa_cm: +2.1, monsoon_recharge_cm: +19.6, summer_drawdown_cm: -17.5, status: 'Surplus (Heavy Monsoon)' },
    { year: 2020, twsa_cm: +3.4, monsoon_recharge_cm: +18.2, summer_drawdown_cm: -14.8, status: 'Surplus' },
    { year: 2021, twsa_cm: +1.8, monsoon_recharge_cm: +16.5, summer_drawdown_cm: -14.7, status: 'Near Normal' },
    { year: 2022, twsa_cm: +0.6, monsoon_recharge_cm: +15.8, summer_drawdown_cm: -15.2, status: 'Near Normal' },
    { year: 2023, twsa_cm: -3.2, monsoon_recharge_cm: +11.2, summer_drawdown_cm: -14.4, status: 'Moderate Deficit (El Niño Impact)' },
    { year: 2024, twsa_cm: +1.2, monsoon_recharge_cm: +17.1, summer_drawdown_cm: -15.9, status: 'Recovering' },
  ],
  long_term_trend: {
    slope_cm_per_year: -0.42,
    interpretation: 'Moderate long-term groundwater table depletion (-4.2 mm/year) attributable to deep tube-well extraction for rabi wheat and sugarcane. Micro-irrigation and recharge structures urgently indicated.',
    aquifer_classification: 'Hard rock basalt / Deccan trap fissures with limited unconfined storage capacity.',
  },
}
