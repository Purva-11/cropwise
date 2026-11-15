# DESIGN.md — CropWise Satellite Decision Support

Design System & Frontend Architecture Specification extracted from Google Stitch Project:
**CropWise Satellite Decision Support** (Project ID: `3893488530084719831`).

---

## 1. Design Tokens & Visual Hierarchy

### 1.1 Color Palette (Material Design 3 Green Theme)

The application utilizes an agronomy-focused color scheme rooted in dark forest greens, vegetative emeralds, warm earthen ochres, and cool mint surface tints.

| Token | Hex | Role & Usage |
|---|---|---|
| `primary` (`cw-primary`) | `#012d1d` | Deep forest pine; primary branding, high-priority buttons, hero cards |
| `on-primary` | `#ffffff` | Text and icons on primary containers |
| `primary-container` | `#1b4332` | Dark spruce green; card backgrounds, hover states |
| `on-primary-container` | `#86af99` | Light sage green text/accents on primary-container |
| `primary-fixed` | `#c1ecd4` | Light mint green; badge accents and highlighted tags |
| `primary-fixed-dim` | `#a5d0b9` | Muted mint green; secondary subtitles |
| `secondary` (`cw-secondary`) | `#116c4a` | Emerald crop green; active icons, high-vigor indicators |
| `on-secondary` | `#ffffff` | Text on secondary elements |
| `secondary-container` | `#a1f4c8` | Vivid mint accent; active navigation pills, tags |
| `on-secondary-container` | `#1b724f` | Deep emerald text on secondary-container pills |
| `tertiary` (`cw-tertiary`) | `#3b1f00` | Earth bronze/brown; moisture stress and soil highlights |
| `tertiary-container` | `#56340e` | Dark ochre container |
| `on-tertiary-container` | `#cd9d6d` | Ochre accent text |
| `surface` (`cw-surface`) | `#effdef` | Main canvas light mint background |
| `background` (`cw-background`) | `#effdef` | Full-height page background |
| `surface-container-lowest` | `#ffffff` | Pure white; card tiles, interactive dialogs |
| `surface-container-low` | `#e9f7e9` | Subtle soft green card container |
| `surface-container` | `#e3f2e3` | Pill backgrounds, metric cards |
| `surface-container-high` | `#deecde` | Hover states on controls |
| `surface-container-highest` | `#d8e6d8` | Inset backgrounds, active toggles |
| `on-surface` (`cw-on-surface`) | `#121e16` | High-contrast body text (near black green) |
| `on-surface-variant` | `#414844` | Secondary text, captions, timestamps |
| `outline` (`cw-outline`) | `#717973` | Strong border outlines, active inputs |
| `outline-variant` | `#c1c8c2` | Subtle dividing lines and card borders |
| `error` | `#ba1a1a` | Critical alerts, severe crop stress, pesticide warnings |
| `error-container` | `#ffdad6` | Error alert banner background |
| `on-error` | `#ffffff` | High-contrast white on error |

---

### 1.2 Typography System

**Primary Font Family:** `Plus Jakarta Sans`, sans-serif (Google Fonts weights: 400, 500, 700, 800)  
**Icon Font Family:** `Material Symbols Outlined`

| Type Style | Size / Line Height | Weight | Letter Spacing | Usage |
|---|---|---|---|---|
| `headline-xl` | 40px / 48px | 800 | -0.02em | Desktop hero titles |
| `headline-xl-mobile` | 30px / 36px | 800 | -0.01em | Mobile hero titles |
| `headline-lg` | 32px / 40px | 700 | -0.01em | Section headers |
| `headline-md` | 22px / 28px | 700 | Normal | Page titles, primary card headers |
| `headline-sm` | 18px / 24px | 700 | Normal | Subheadings, card titles |
| `body-lg` | 17px / 26px | 500 | Normal | Featured lead paragraphs, audio text |
| `body-md` | 15px / 22px | 500 | Normal | Standard body copy, descriptions |
| `body-sm` | 13px / 18px | 500 | Normal | Metadata, table items, compact cards |
| `label-lg` | 14px / 18px | 700 | +0.02em | Buttons, CTA links |
| `label-md` | 12px / 16px | 700 | +0.04em | Form labels, navigation tabs |
| `label-sm` | 10px / 14px | 800 | +0.06em | Status badges, category pills |

---

### 1.3 Spacing & Layout Architecture

- **Base Grid:** 4px incremental scale (xs: 4px, sm: 8px, md: 16px, lg: 24px, xl: 40px)
- **Container Margins:** Mobile = 16px horizontal gutters; Desktop = 24px–32px gutters with max width `1024px` centered.
- **Card Radius:** Standard cards = `rounded-2xl` (16px), mini pills = `rounded-xl` (12px), badges = `rounded-full`.
- **Responsive Navigation:**
  - **Mobile (< 1024px):** Fixed top header (80px height, blur backdrop) + Fixed bottom navigation (64px height, 7 items with Material icons).
  - **Desktop (≥ 1024px):** Left fixed sidebar (240px / `w-64`), top header adjusted with left padding, main content positioned with `lg:ml-64 lg:w-[calc(100%-16rem)]`.
- **Offline Indicator:** Floating pill (`fixed bottom-20 left-4 lg:bottom-4`) showing live online/offline state with status pulse.
- **Disclaimer Banner:** Mandated on every screen:
  > *"This tool supports, not replaces, farmer judgment and local agricultural experts."*

---

## 2. Stitch Screen Inventory

| Screen Name | Stitch Screen ID | Dimension | Route | Primary Focus |
|---|---|---|---|---|
| **Farmer Onboarding & Field Setup** | `0f00b16932ab47a78f9a6979cf1993d6` | 780 × 4144 | `/onboarding` | GPS boundary calibration, crop selection, irrigation profile, farmer priorities |
| **Farm Decision Dashboard** | `95ba42eaa07b4981a6d63c6373deac05` | 780 × 5066 | `/dashboard` | Live telemetry, voice briefing, soil health radial, root zone water balance, Leaflet NDVI map, crop stress bar chart |
| **Weekly Agronomic Plan** | `2f1584689ba5412c9cc264cf42d974d3` | 780 × 4690 | `/weekly-plan` | 7-day weather & task cards, daily checklists, audio briefing in Marathi/Hindi, WhatsApp share |
| **Crop Rotation Strategies** | `4c8c402119f3470fb8cfaa8332d8266c` | 780 × 6016 | `/rotations` | Climate/price sliders, 3 rotational pathways (Legume-Bio highlight), 3-year N trajectory chart, research FAQ |
| **Leaf Check & Plant Health** | `5884e36340724c7b9f56627947b12656` | 780 × 4444 | `/leaf-check` | Computer vision diagnostics, bounding-box annotations (FAW 94%, Blight 78%), IPM treatment cards, KVK verification |
| **Agronomic AI Chat** | `7eff8a5d2eb64515ba24acdebfeaf042` | 780 × 3388 | `/chat` | Multi-turn conversational advisor, quick prompt pills, voice note simulation, bilingual Marathi/Hindi/English |
| **Sensor & Satellite Calibration** | `4b53cfd23479467b9393ce37b894233c` | 780 × 3550 | `/sensor` | LoRa node status, 3 live telemetry metrics (VWC, Temp, EC), 7-day ground vs NASA SMAP dual-line chart, cURL webhook snippet |
| **Field Activity Log** | `36fd14cff9dc4253a7ef1784f053f70a` | 780 × 4028 | `/field-log` | Historical activity ledger, filter chips (Irrigated, Fertilized, Sprayed, Sowed), add entry modal |

---

## 3. Screen Layout & Component Breakdown

### 3.1 Onboarding & Field Setup (`/onboarding`)
- **Header:** CropWise branding, language switch (`EN`, `हिं`, `म`), and "Demo Fill" fast-populate button.
- **Section 1 (Field Boundary):** Interactive Leaflet map displaying Baramati, Maharashtra (`18.1511° N, 74.5771° E`) with a field polygon, Sentinel-2 tile info, and plot size inputs.
- **Section 2 (Crops):** Multi-select grid with cards for Sugarcane, Soybean, Cotton, Onion, Wheat, and Maize with seasonal tags.
- **Section 3 (Irrigation):** Choice between Drip, Sprinkler, Flood/Furrow, and Rainfed with efficiency metrics.
- **Section 4 (Priorities):** Multi-select check cards for Water Conservation, Yield Maximization, Soil Health, and Input Cost Reduction.
- **CTA:** Sticky action button routing directly to `/dashboard`.

### 3.2 Farm Decision Dashboard (`/dashboard`)
- **Plot Header & Telemetry:** Plot 4B (2.5 ac) metadata with 4-card live grid: Ground Soil VWC (28.4%), NASA SMAP (31.2%), Sentinel NDVI (0.74), and ET₀ Ref Evapotranspiration (4.8 mm/day).
- **Voice Briefing:** Audio briefing card in Marathi & Hindi with playable toggle and WhatsApp dispatch button.
- **Advisories:** Heat Stress alert (38°C) and Rain forecast advisory cards.
- **Soil Health Index:** Radial progress chart displaying 78/100 score alongside pH (6.8), Organic Carbon (0.72%), and NPK availability.
- **Water Balance Gauge:** Root zone depletion bar chart according to FAO-56 dual crop coefficient model with next irrigation trigger.
- **Spatial Map:** Leaflet map with colored field boundary polygon and satellite pass coordinates.
- **Crop Stress History:** Recharts monthly bar chart (Oct–Mar) showing thermal and moisture stress frequency days.

### 3.3 Weekly Agronomic Plan (`/weekly-plan`)
- **Week Progress Header:** Displays completion counter (e.g. 1/7 Completed) for Week 43 (Oct 23–29).
- **Audio Summary:** Quick listen bar with Marathi voice prompt.
- **Daily Cards (Mon–Sun):** Interactive checkable cards containing weather forecast badges, action categories (Irrigate, Fertigate, Monitor, Spray), and specific guidance notes.

### 3.4 Crop Rotation Strategies (`/rotations`)
- **Simulator:** Interactive sliders for Monsoon Deficit percentage (-0% to -50%) and Input Cost inflation (+0% to +60%).
- **Strategy Cards:**
  1. *Monoculture Baseline:* High risk continuous cropping.
  2. *Legume-Bio Rotation:* Featured dark green card with +24% margin and biological nitrogen fixation.
  3. *Drought + Cover:* Water-resilient millet and sunn hemp pathway.
- **Trajectory Chart:** 3-year LineChart tracking soil nitrogen recovery (80 to 180 kg N/ha).
- **Accordion:** Evidence questions resolving nitrogen fixation mechanisms, pest disruption, and plot sizing.

### 3.5 Leaf Check & Plant Health (`/leaf-check`)
- **Inspection Viewport:** Simulated leaf leaf canvas featuring live bounding boxes:
  - Red box: *Fall Armyworm* (94% confidence)
  - Amber box: *Northern Leaf Blight* (78% confidence)
- **Urgency Card:** 48-hour action window notification with "Verify with KVK Expert" modal.
- **IPM Action Cards:** 4 structured sections covering Environmental, Fertilizer, Treatment (Emamectin benzoate), and Prevention tactics.
- **Reference Gallery:** Local symptom cards for Armyworm, Blight, Rust, and Stem Borer.

### 3.6 Agronomic AI Chat (`/chat`)
- **Advisor Header:** Shows local edge AI status and agronomy knowledgebase tags.
- **Prompt Suggestions:** Horizontal chips for frequent farmer queries.
- **Message List:** Alternating farmer bubbles (dark green) and AI responses (white container) with timestamps and voice note playback.
- **Audio Input:** Live recording simulation button with animated state feedback and instant response dispatch.

### 3.7 Sensor & Satellite Calibration (`/sensor`)
- **Node Status:** Real-time LoRa node `LORA-BW-04B` telemetry: 72% battery, -87 dBm RSSI, and last sync time.
- **Primary Sensors:** 3 large stat cards showing VWC %, Soil Temperature (26.2°C), and Bulk Salinity EC (1.1 dS/m).
- **Correlation Chart:** Recharts dual-line visualization comparing in-situ ground capacitive probe against NASA SMAP L3 radiometer data.
- **Webhook Integration:** Ready-to-copy cURL command and JSON schema for connecting custom ESP32/LoRa devices.

### 3.8 Field Activity Log (`/field-log`)
- **Metrics Summary:** Total count cards for Irrigated, Fertilized, Sprayed, and Sowed tasks.
- **Filter Bar:** Category filter pills to isolate specific task categories.
- **Log Stream:** Individual chronological cards with color-coded category indicators, parameter tags, and operational notes.
- **Add Modal:** Clean modal dialog allowing entry of new activities with immediate in-memory state update.

---

## 4. Internationalization (i18n)

The application supports three languages managed via `react-i18next`:
1. **English (`en`)** — Default
2. **Hindi (`hi`)** — हिंदी
3. **Marathi (`mr`)** — मराठी (Local language of Maharashtra / Baramati)

Language switching is accessible in the fixed top header across all screens and takes effect instantly.
