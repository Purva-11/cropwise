# PROJECT_NOTES.md — CropWise Satellite Decision Support

## Project Overview

CropWise Satellite Decision Support is a responsive web application for Indian smallholder farmers, initially calibrated for Baramati, Maharashtra. It combines fetched weather/soil/climate services, NASA GIBS map layers, NASA POWER model-based climate values, and optional ground-sensor readings. NASA POWER root-zone wetness is model output, not a satellite observation.

The project is structured as a full-stack monorepo:
- **Frontend (`/client`):** React 18 + Vite + Tailwind CSS v3 with Material Design 3 tokens extracted from Google Stitch (`3893488530084719831`).
- **Backend (`/server`):** Node.js + Express + Supabase (@supabase/supabase-js) + 24-hour geospatial caching.
- **Database (`/supabase`):** PostgreSQL schema with Row Level Security (RLS) for Supabase.

---

## Directory Structure

```text
cropwise/
├── package.json                  # Root npm scripts (runs client + server concurrently)
├── .gitignore                    # Ignores node_modules, .env, dist, logs
├── DESIGN.md                     # Design system, MD3 tokens, screen inventory & component architecture
├── PROJECT_NOTES.md              # Project notes, setup instructions, backend endpoint status
├── supabase/
│   └── schema.sql                # Complete Supabase schema (8 tables, idempotent RLS, 15 Indian crop traits seed)
├── server/                       # Node.js + Express backend
│   ├── .env                      # Local secrets, ignored by git
│   ├── .env.example              # Example environment configuration template
│   ├── package.json              # Server dependencies (Express, CORS, Dotenv, Supabase)
│   ├── test-endpoints.js         # Automated endpoint verification test suite
│   └── src/
│       ├── server.js             # Express app setup, CORS, route mounting, port 5000
│       ├── config/
│       │   └── env.js            # Environment loader (reads exclusively from server/.env)
│       ├── db/
│       │   └── supabase.js       # @supabase/supabase-js client initialization & fallback handling
│       ├── utils/
│       │   └── cache.js          # 24-hour geospatial cache keyed by rounded lat/lon
│       ├── data/
│       │   └── sampleFallback.js # High-fidelity fallback datasets with sample: true flags
│       └── routes/
│           ├── climate.js        # GET /api/climate (NASA POWER climate/model data)
│           ├── forecast.js       # GET /api/forecast (Open-Meteo)
│           ├── soil.js           # GET /api/soil (ISRIC SoilGrids)
│           ├── terrain.js        # GET /api/terrain
│           ├── ndvi.js           # GET /api/ndvi/tiles (NASA GIBS WMTS metadata)
│           ├── waterTrend.js     # GET /api/water-trend
│           ├── leaf.js, chat.js, translate.js # Gemini-powered routes
│           ├── sensors.js, fieldLog.js        # Supabase persistence
│           └── nasa.js, cropTraits.js          # NASA status and crop traits
└── client/                       # React 18 + Vite + Tailwind frontend
    ├── index.html                # Google Fonts (Plus Jakarta Sans & Material Symbols)
    ├── package.json              # Client dependencies
    ├── postcss.config.js         # PostCSS config
    ├── tailwind.config.js        # Extended MD3 cw-* green color tokens
    ├── vite.config.js            # /api proxy uses PORT from server/.env; strict client port 5173
    └── src/
        ├── main.jsx              # React entry point, Leaflet CSS import & marker setup
        ├── App.jsx               # React Router v6 wrapped with LocationProvider
        ├── index.css             # Tailwind base & utilities, Leaflet map styling
        ├── i18n.js               # i18next configuration (en, hi, mr)
        ├── context/
        │   └── LocationContext.jsx # Shared state for GPS coordinates, Nominatim search, localStorage
        ├── hooks/
        │   ├── useSpeech.js      # SpeechSynthesis hook with language voice hierarchy & pause/resume/stop
        │   └── useOnlineStatus.js# React hook for network online/offline events
        ├── components/
        │   ├── FieldMap.jsx      # Leaflet map, NASA GIBS layer switching, draggable marker
        │   ├── LocationDetector.jsx # "Detect my field location" GPS button + Nominatim place search bar
        │   ├── Header.jsx        # Fixed header with app brand, NASA badge, language switcher
        │   ├── Sidebar.jsx       # Desktop left navigation (240px) with dynamic field name
        │   ├── BottomNav.jsx     # Mobile fixed bottom navigation
        │   ├── Layout.jsx        # Responsive shell layout
        │   ├── OfflineIndicator.jsx # Live window.navigator.onLine status pill
        │   └── Disclaimer.jsx    # Mandatory agricultural judgment disclaimer
        ├── data/
        │   └── sampleData.js     # Centralized, clearly labeled mock agronomic data
        ├── locales/
        │   ├── en.json           # English translations
        │   ├── hi.json           # Hindi (हिंदी) translations
        │   └── mr.json           # Marathi (मराठी) translations
        └── pages/
            ├── Onboarding.jsx    # 1. Field Setup, GPS boundary polygon, crops, irrigation, FieldMap
            ├── Dashboard.jsx     # 2. Main decision center, live API data, soil radial, FieldMap, voice briefing
            ├── WeeklyPlan.jsx    # 3. 7-day agronomic plan, live forecast sync, voice briefing with speech synthesis
            ├── Rotations.jsx     # 4. Multi-year crop rotation strategies, climate sliders, N trajectory
            ├── LeafCheck.jsx     # Gemini image diagnosis and saved history
            ├── Chat.jsx          # Gemini advisor with speech input/output
            ├── Sensor.jsx        # API instructions, demo ingest, ground/model chart
            ├── FieldLog.jsx      # Supabase-backed notes and actions
            └── NasaDataHub.jsx   # NASA dataset status and AppEEARS
```

---

## Features Implemented & Verified

### 1. Leaflet Interactive Map & NASA GIBS MODIS Terra NDVI
- **Visibility Fix:** Imported `leaflet/dist/leaflet.css` in `main.jsx` and `FieldMap.jsx`, set explicit `320px` container height, and configured `map.invalidateSize()` on mount and tab/resize events.
- **Marker Icon Fix:** Configured `L.Icon` with `marker-icon-2x.png`, `marker-icon.png`, and `marker-shadow.png` resolving Vite asset bundler paths.
- **NASA GIBS Map Layers:** Verified layer identifiers `MODIS_Terra_L3_NDVI_16Day`, `SMAP_L3_Passive_Day_Soil_Moisture`, and `IMERG_Precipitation_Rate_30min` from the GIBS WMTS capabilities. The map can switch among the layers, uses their respective tile matrix sets, and shows an opacity control.
- **Map Presence:** Active on both **Dashboard** and **Onboarding**.

### 2. Live Location & Draggable Field Marker
- **GPS Detection:** 'Detect my field location' button triggering `navigator.geolocation.getCurrentPosition` with `enableHighAccuracy: true` and a 12s timeout.
- **Marker Dragging:** Center marker is draggable; moving it updates `[lat, lon]` in shared context and `localStorage`.
- **Error Handling:** Explicit messages for `PERMISSION_DENIED`, `TIMEOUT`, and `POSITION_UNAVAILABLE`.
- **Search Fallback:** Integrated OpenStreetMap Nominatim search (`/search?q=...`) to locate any Indian taluka, district, or village.
- **Reactive Re-fetching:** Every data component automatically re-fetches when `lat` or `lon` updates.

### 3. Real Data Integration & Source Transparency
- **Dashboard, Weekly Plan, Rotations:** Connected to `/api/forecast`, `/api/soil`, and `/api/climate`.
- **Sample Badge Condition:** The `SAMPLE DATA` badge displays **only** when `sample === true` (live data is shown with an active green "Live API Calibrated" pill).
- **True Source Attribution:**
  - Weather: `Open-Meteo Weather Forecast (Model numerical weather prediction - GFS/ECMWF)`
  - NASA POWER climate and soil-wetness values are model-based estimates; root-zone wetness is not a satellite observation.
  - Soil: `ISRIC SoilGrids 250m (Machine learning spatial prediction)`
  - Never misrepresents model values as physical satellite observations.
- **Field Name Personalization:** Displays saved field name from `location.name`, preserving "Demo Farmer: Plot 4B (Baramati)" for the demo farm.

### 4. Working Speech Synthesis (Audio Briefing)
- **`useSpeech` Hook:** Controls `window.speechSynthesis` with on-click activation.
- **Language Voice Hierarchy:**
  - `mr` (Marathi): Checks for Marathi voice &rarr; falls back to `hi-IN` &rarr; falls back to `en-IN` &rarr; falls back to any English voice.
  - `hi` (Hindi): Checks for `hi-IN` &rarr; falls back to `en-IN` &rarr; falls back to any English voice.
  - `en` (English): Prefers `en-IN` &rarr; falls back to any English voice.
- **Playback Controls:** Full **Play**, **Pause**, **Resume**, and **Stop** buttons with animated status indicators.
- **Live Text Generation:** Briefing text is dynamically synthesized from the current language and live weather/soil metrics.

---

## How to Run the Application

```powershell
# 1. Install dependencies
npm run install:all

# 2. Start both server (port 5000) and client (port 5173)
npm run dev
```

- **Client URL:** `http://localhost:5173`
- **Server API:** `http://localhost:5000`
- **Proxy:** Vite reads the `PORT` setting from `server/.env` and proxies `/api/*` to that server port. Vite uses port 5173 with `strictPort: true`; root `npm run dev` starts both processes.

---

## Current API and Page Inventory

The Supabase `schema.sql` already defines the tables used by the app: `climate_cache`, `leaf_diagnoses`, `sensor_readings`, `field_log`, and `crop_traits` (along with supporting tables). No additional table is assumed by this implementation.

### API routes

| Route | Methods | Purpose |
|---|---|---|
| `/api/health` | GET | Health and live Supabase query check |
| `/api/climate` | GET | NASA POWER climate, stress calendar, model-based soil wetness |
| `/api/forecast` | GET | Open-Meteo forecast |
| `/api/soil` | GET | SoilGrids soil properties |
| `/api/terrain` | GET | Elevation/terrain |
| `/api/ndvi/tiles` | GET | NASA GIBS WMTS layer and tile URL metadata |
| `/api/water-trend` | GET | Groundwater trend dataset |
| `/api/leaf` | GET, POST | Diagnosis history and Gemini image diagnosis |
| `/api/chat` | POST | Gemini agricultural chat |
| `/api/translate` | POST | Gemini text translation, cached in memory for 24 hours |
| `/api/sensors` | GET, POST | Readings; POST requires `x-api-key` matching `SENSOR_API_KEY` |
| `/api/sensors/demo` | POST | Browser-safe demo reading (does not expose the ingest key) |
| `/api/field-log` | GET, POST | Load and save field notes/actions |
| `/api/crop-traits` | GET | Crop-trait data for rotation scoring |
| `/api/nasa/status` | GET | Earthdata configuration and background AppEEARS submission status |

### Client pages

The router contains **Onboarding, Dashboard, Weekly Plan, Rotations, Leaf Check, Chat, Sensor, Field Log, and NASA Data Hub**. The language switcher persists English, Hindi, or Marathi selection.

## Feature Status and Limitations

- **Leaf Check:** Resizes selected images on the client to a maximum 1024px dimension, previews them, sends them to `/api/leaf`, displays a confidence bar and estimate warning, and loads saved diagnosis history. Gemini model discovery is used to select a current Flash model with image support. Low confidence prompts a clearer photo.
- **Chat:** Sends farmer language and available location/crop/soil/forecast context to Gemini. Web Speech input and speech synthesis are connected; actual microphone availability depends on the browser and device.
- **Weekly Plan / Rotations:** Use the climate, forecast, soil, and crop-trait routes. Plan actions follow the irrigation/rain, spray wind/rain-free, and fertilizer/light-rain rules. Rotation scores are heuristic, weighted by farmer priorities and adjusted by the rainfall/temperature controls; they are not validated agronomic prescriptions.
- **Field Log / Sensors:** Load and save records through Supabase. Sensor ingestion requires the server-side API key; the demo button uses a separate public route. If there are no ground readings, the chart displays the NASA POWER model series only.
- **NASA GIBS layers:** The verified layer IDs are `MODIS_Terra_L3_NDVI_16Day`, `SMAP_L3_Passive_Day_Soil_Moisture`, and `IMERG_Precipitation_Rate_30min`. The MODIS matrix set is `GoogleMapsCompatible_Level9`; SMAP and IMERG use `GoogleMapsCompatible_Level6`. The map supports layer switching. Do not use the former `MODIS_Terra_NDVI_16Day` identifier.
- **NASA Data Hub:** Cards distinguish live API data, GIBS map layers, static illustrations, and planned datasets. NASA POWER soil wetness is explicitly model-based. AppEEARS submission uses product `MOD13Q1.061` and layer `_250m_16_days_NDVI`, runs asynchronously when Earthdata credentials are configured, and does not block the screen; task completion/download is not currently integrated.
- **Localization:** The language preference persists and translations cover the navigation, header, NASA Data Hub, and selected Leaf Check/Chat content. **Localization is not yet complete for every existing label/button on every screen.** Some long advice is translated through the cached `/api/translate` endpoint.
- **Data isolation:** No user authentication/field ownership flow exists yet. The server uses a service-role Supabase client, and current history/log/readings endpoints are not scoped to a signed-in farmer; do not treat this as multi-tenant production-ready storage.
- **Live-data behavior:** External API routes cache successful responses for 24 hours and mark fallback payloads with `sample: true`. UI sample badges should only appear for those fallback payloads. NASA POWER daily soil wetness is a model estimate, not a satellite observation. GIBS overlays are map layers, not evidence that the underlying dataset has been downloaded into the app database.

## Latest Local Validation

- Root `npm run dev` starts Express on port 5000 and Vite on port 5173; both direct and proxied health checks passed, and the health check confirmed a live Supabase query.
- `server/test-endpoints.js`, client production build, server JavaScript syntax checks, and locale JSON parsing passed. The build still reports the existing large-chunk advisory.
- Climate and forecast were live for the tested location; SoilGrids returned `sample: true`. The sample badge appeared on the relevant screens.
- A Gemini chat API smoke request succeeded once with `gemini-3.8-flash`; later translation/leaf requests encountered upstream 503 responses or timeouts. Retry those integrations when Gemini is responding normally.
- An AppEEARS MOD13Q1 point-task submission was accepted during validation. Its submission status is currently held in server memory and is reset by a server restart; task completion/download is not implemented.
