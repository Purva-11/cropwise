// ============================================================
// SAMPLE DATA — CropWise, Baramati, Maharashtra, India
// All values below are illustrative and clearly marked SAMPLE
// ============================================================

// Field boundary polygon (2.5-acre representative plot near Baramati)
export const FIELD_CENTER = [18.1511, 74.5771]
export const FIELD_BOUNDARY = [
  [18.1525, 74.5755],
  [18.1525, 74.5788],
  [18.1498, 74.5788],
  [18.1498, 74.5755],
  [18.1525, 74.5755],
]

// SAMPLE DATA — Soil health metrics (radial chart)
export const SOIL_HEALTH = {
  score: 78,
  max: 100,
  ph: 6.8,
  organic_carbon: 0.72, // %
  nitrogen: 'Medium',
  phosphorus: 'High',
  potassium: 'Medium',
}

// SAMPLE DATA — Weather alerts
export const WEATHER_ALERTS = [
  {
    id: 1,
    type: 'heat',
    icon: 'thermostat',
    title: 'Heat Stress Warning',
    desc: 'Max temp 38 °C expected Tue–Wed. Irrigate early morning.',
    severity: 'high',
    color: 'bg-orange-100 border-orange-400 text-orange-800',
  },
  {
    id: 2,
    type: 'rain',
    icon: 'water_drop',
    title: 'Rain Likely Friday',
    desc: '18 mm forecasted. Hold fertilizer application Thu.',
    severity: 'medium',
    color: 'bg-blue-100 border-blue-400 text-blue-800',
  },
]

// SAMPLE DATA — Water balance gauge
export const WATER_BALANCE = {
  current: 42, // mm
  capacity: 80, // mm
  label: '42 mm available',
  status: 'adequate',
}

// SAMPLE DATA — Crop stress forecast (BarChart, Oct–Mar)
export const CROP_STRESS_DATA = [
  { month: 'Oct', stress: 12 },
  { month: 'Nov', stress: 20 },
  { month: 'Dec', stress: 8 },
  { month: 'Jan', stress: 15 },
  { month: 'Feb', stress: 30 },
  { month: 'Mar', stress: 25 },
]

// SAMPLE DATA — Live telemetry header values
export const LIVE_TELEMETRY = {
  vwc: '28.4%',
  temp: '26.2 °C',
  ec: '1.1 dS/m',
  ndvi: '0.74',
  lastUpdated: '2 min ago',
}

// SAMPLE DATA — Weekly plan (Oct 23–29, Plot A: Maize V6)
export const WEEKLY_PLAN = [
  {
    day: 'Mon',
    date: 'Oct 23',
    weather: '☀️ 36°C',
    weatherBadge: 'Hot & Sunny',
    badgeColor: 'bg-orange-100 text-orange-800',
    tags: ['Irrigate', 'Monitor'],
    note: 'Apply 25 mm drip irrigation early morning (5–7 AM) to avoid heat stress. Check pressure gauges.',
  },
  {
    day: 'Tue',
    date: 'Oct 24',
    weather: '🌤 34°C',
    weatherBadge: 'Partly Cloudy',
    badgeColor: 'bg-yellow-100 text-yellow-800',
    tags: ['Fertilize'],
    note: 'Side-dress with 30 kg/ha urea. Maize V6 stage — critical N demand window.',
  },
  {
    day: 'Wed',
    date: 'Oct 25',
    weather: '🌤 35°C',
    weatherBadge: 'Partly Cloudy',
    badgeColor: 'bg-yellow-100 text-yellow-800',
    tags: ['Spray', 'Scout'],
    note: 'Scout for Fall Armyworm. If >5% leaf damage, spray emamectin benzoate 2.5 g/L at dusk.',
  },
  {
    day: 'Thu',
    date: 'Oct 26',
    weather: '☀️ 37°C',
    weatherBadge: 'Hot',
    badgeColor: 'bg-orange-100 text-orange-800',
    tags: ['Rest'],
    note: 'Skip irrigation — soil VWC at 30% (above threshold). Heat watch: avoid fieldwork 11AM–3PM.',
  },
  {
    day: 'Fri',
    date: 'Oct 27',
    weather: '🌧 29°C',
    weatherBadge: 'Rain 18 mm',
    badgeColor: 'bg-blue-100 text-blue-800',
    tags: ['Rain', 'Monitor'],
    note: 'Natural irrigation event. Hold all fertilizer. Check field drainage near Plot B.',
  },
  {
    day: 'Sat',
    date: 'Oct 28',
    weather: '⛅ 31°C',
    weatherBadge: 'Cloudy',
    badgeColor: 'bg-gray-100 text-gray-700',
    tags: ['Irrigate'],
    note: 'Post-rain top-up: 10 mm drip if soil VWC dips below 25%. Check sensor readings first.',
  },
  {
    day: 'Sun',
    date: 'Oct 29',
    weather: '☀️ 33°C',
    weatherBadge: 'Clear',
    badgeColor: 'bg-green-100 text-green-800',
    tags: ['Leaf Check'],
    note: 'Take leaf photos for AI scan. Record any pest or disease observations in Field Log.',
  },
]

// SAMPLE DATA — Rotation strategies
export const ROTATION_STRATEGIES = [
  {
    id: 'mono',
    name: 'Monoculture Baseline',
    desc: 'Continuous maize — high short-term yield but soil degradation over 3 years.',
    risk: 'High',
    riskColor: 'bg-red-100 border-red-500 text-red-800',
    nitrogen3yr: [120, 110, 95],
    yield3yr: [4.8, 4.4, 3.9],
    highlight: false,
  },
  {
    id: 'legume',
    name: 'Legume-Bio Rotation',
    desc: 'Maize → Soybean → Maize with bio-stimulant inputs. Recommended for Baramati conditions.',
    risk: 'Low',
    riskColor: 'bg-green-100 border-green-500 text-green-800',
    nitrogen3yr: [120, 145, 165],
    yield3yr: [4.8, 5.1, 5.6],
    highlight: true,
  },
  {
    id: 'drought',
    name: 'Drought + Cover Crop',
    desc: 'Maize → Fallow+Cowpea cover → Sorghum. Best for water-stressed years.',
    risk: 'Medium',
    riskColor: 'bg-yellow-100 border-yellow-500 text-yellow-800',
    nitrogen3yr: [120, 135, 148],
    yield3yr: [4.8, 4.2, 4.9],
    highlight: false,
  },
]

// SAMPLE DATA — 3-year N trajectory data for LineChart
export const NITROGEN_TRAJECTORY = [
  { year: 'Year 1', mono: 120, legume: 120, drought: 120 },
  { year: 'Year 2', mono: 110, legume: 145, drought: 135 },
  { year: 'Year 3', mono: 95, legume: 165, drought: 148 },
]

// SAMPLE DATA — Rotation strategy bar comparison
export const ROTATION_BAR = [
  { name: 'Monoculture', yield: 4.4, nitrogen: 108, water: 520 },
  { name: 'Legume-Bio', yield: 5.2, nitrogen: 143, water: 480 },
  { name: 'Drought+Cover', yield: 4.6, nitrogen: 134, water: 390 },
]

// SAMPLE DATA — FAQ for Rotations
export const ROTATION_FAQ = [
  {
    q: 'Why rotate with soybean after maize?',
    a: 'Soybean is a nitrogen-fixing legume. Its root nodules fix 60–120 kg N/ha annually, reducing fertilizer costs for the following maize crop by up to 40%.',
  },
  {
    q: 'How does rotation affect pest pressure?',
    a: 'Breaking the monoculture cycle disrupts pest lifecycles. Fall Armyworm, a major maize pest in Baramati, loses overwintering host plants during the soybean phase.',
  },
  {
    q: 'What is the minimum field size for rotation?',
    a: 'Rotation is practical from 0.5 acres. Divide your field into 2–3 blocks and rotate each block annually to get biodiversity benefits even on small farms.',
  },
  {
    q: 'Will my yield drop in the first transition year?',
    a: 'Possibly 5–10% in year 2 as soybean replaces maize. By year 3, the legume-bio rotation shows 15–20% yield improvement compared to the monoculture baseline.',
  },
]

// SAMPLE DATA — Leaf Check scan results
export const LEAF_SCAN_RESULTS = {
  image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Autumn_leaf_color_wiki.jpg/640px-Autumn_leaf_color_wiki.jpg',
  detections: [
    { label: 'Fall Armyworm', confidence: 94, x: 20, y: 15, w: 35, h: 40, color: '#ba1a1a' },
    { label: 'N. Leaf Blight', confidence: 78, x: 58, y: 45, w: 30, h: 35, color: '#f59e0b' },
  ],
  topConfidence: 94,
  topLabel: 'Fall Armyworm',
}

// SAMPLE DATA — Treatment cards
export const TREATMENT_CARDS = [
  {
    id: 'env',
    type: 'Environmental',
    icon: 'eco',
    color: 'bg-green-50 border-green-300',
    iconColor: 'text-green-700',
    items: ['Remove heavily infested leaves', 'Avoid waterlogging — improves plant immunity', 'Maintain 20 cm row spacing for air circulation'],
  },
  {
    id: 'fert',
    type: 'Fertilizer',
    icon: 'science',
    color: 'bg-blue-50 border-blue-300',
    iconColor: 'text-blue-700',
    items: ['Apply zinc sulfate 10 kg/ha — leaf blight linked to Zn deficiency', 'Foliar spray: 0.5% potassium nitrate every 10 days', 'Avoid excess nitrogen — promotes soft tissue susceptible to FAW'],
  },
  {
    id: 'treat',
    type: 'Treatment',
    icon: 'medication',
    color: 'bg-orange-50 border-orange-300',
    iconColor: 'text-orange-700',
    items: ['Emamectin benzoate 2.5 g/L — spray at dusk for FAW', 'Mancozeb 2.5 g/L for Northern Leaf Blight — 3-day interval', 'Apply within 48 hours for best efficacy'],
  },
  {
    id: 'prev',
    type: 'Prevention',
    icon: 'shield',
    color: 'bg-purple-50 border-purple-300',
    iconColor: 'text-purple-700',
    items: ['Plant FAW-resistant hybrids next season (e.g. DK 8192)', 'Set up pheromone traps — 5 per acre, replace monthly', 'Practice crop rotation with soybean to break FAW cycle'],
  },
]

// SAMPLE DATA — Chat messages
export const INITIAL_CHAT = [
  {
    id: 1,
    sender: 'ai',
    text: 'Namaste! I am your AI agronomist for Baramati. Your maize crop is at V6 stage — a critical growth window. How can I help you today?',
    time: '09:00',
  },
  {
    id: 2,
    sender: 'farmer',
    text: 'I see some leaf damage. Yellow stripes on the lower leaves.',
    time: '09:02',
  },
  {
    id: 3,
    sender: 'ai',
    text: 'Yellow stripes on lower maize leaves at V6 often indicate either nitrogen deficiency (starting at the leaf tip, V-shaped) or Northern Leaf Blight (elliptical lesions). Can you use the Leaf Check camera to send a photo? That will help me give precise advice.',
    time: '09:02',
  },
  {
    id: 4,
    sender: 'farmer',
    text: 'What should I spray for Fall Armyworm?',
    time: '09:05',
  },
  {
    id: 5,
    sender: 'ai',
    text: 'For Fall Armyworm (FAW) on maize V6: Spray emamectin benzoate 2.5 g/L at dusk — FAW larvae feed at night. Target the whorl (the central funnel). If >5% leaf area is damaged, spray immediately. Repeat after 7 days if needed. Avoid broad-spectrum insecticides that kill beneficial insects.',
    time: '09:05',
  },
]

export const QUICK_PROMPTS = [
  'When should I irrigate?',
  'Is it safe to fertilize before rain?',
  'Show me my soil health report',
  'Best time to spray this week',
]

// SAMPLE DATA — Sensor data
export const SENSOR_METRICS = {
  battery: 72, // %
  signal: 'Good (-87 dBm)',
  lastSync: '5 min ago',
  vwc: 28.4, // %
  rootTemp: 26.2, // °C
  ec: 1.1, // dS/m
  nasaSmapVwc: 31.2, // % (satellite estimate)
  groundVwc: 28.4, // % (probe)
  webhookUrl: 'https://cropwise.app/api/webhook/farm-001-baramati',
}

// SAMPLE DATA — 7-day dual-line sensor chart
export const SENSOR_CHART_DATA = [
  { day: 'Mon', probe: 32.1, nasa: 34.2 },
  { day: 'Tue', probe: 29.8, nasa: 31.5 },
  { day: 'Wed', probe: 27.4, nasa: 29.8 },
  { day: 'Thu', probe: 25.1, nasa: 28.0 },
  { day: 'Fri', probe: 38.2, nasa: 39.1 }, // Rain event
  { day: 'Sat', probe: 35.6, nasa: 36.8 },
  { day: 'Sun', probe: 28.4, nasa: 31.2 },
]

// SAMPLE DATA — Field log entries
export const FIELD_LOG_ENTRIES = [
  {
    id: 1,
    type: 'irrigated',
    color: 'bg-blue-500',
    date: 'Oct 23, 2024',
    title: 'Drip Irrigation — Plot A',
    desc: '25 mm applied, 5–7 AM. Soil VWC rose from 22% to 32%. Pressure 1.2 bar.',
    tags: ['Plot A', '25 mm', 'Drip'],
  },
  {
    id: 2,
    type: 'fertilized',
    color: 'bg-amber-500',
    date: 'Oct 21, 2024',
    title: 'Urea Side-dress — Plot A',
    desc: '30 kg/ha urea applied by hand. Maize V6 stage. Incorporated with weeding.',
    tags: ['Plot A', '30 kg/ha', 'Urea'],
  },
  {
    id: 3,
    type: 'sprayed',
    color: 'bg-purple-500',
    date: 'Oct 19, 2024',
    title: 'FAW Spray — Plot A',
    desc: 'Emamectin benzoate 2.5 g/L. Sprayed at dusk. Targeted whorl. 2% damage pre-spray.',
    tags: ['Plot A', 'FAW', 'Emamectin'],
  },
  {
    id: 4,
    type: 'irrigated',
    color: 'bg-blue-500',
    date: 'Oct 18, 2024',
    title: 'Drip Irrigation — Plot B',
    desc: '20 mm applied. Onion seedlings at 3-leaf stage. Morning session.',
    tags: ['Plot B', '20 mm', 'Onion'],
  },
  {
    id: 5,
    type: 'sowed',
    color: 'bg-green-600',
    date: 'Oct 10, 2024',
    title: 'Maize Sowing — Plot A',
    desc: 'DK 8192 hybrid seed. 60×20 cm spacing. 2 seeds/hill. Basal dose: DAP 100 kg/ha.',
    tags: ['Plot A', 'DK 8192', 'Maize'],
  },
  {
    id: 6,
    type: 'fertilized',
    color: 'bg-amber-500',
    date: 'Oct 10, 2024',
    title: 'Basal Fertilizer — Plot A',
    desc: 'DAP 100 kg/ha applied at sowing. MOP 50 kg/ha. Mixed with soil.',
    tags: ['Plot A', 'DAP', 'MOP'],
  },
]
