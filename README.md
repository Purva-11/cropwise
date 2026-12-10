# CropWise

[![CropWise CI](https://github.com/Purva-11/cropwise/actions/workflows/ci.yml/badge.svg)](https://github.com/Purva-11/cropwise/actions/workflows/ci.yml)

**A decision-support dashboard that combines weather, soil, satellite map layers, and optional sensor data for Indian smallholder farms.**

> **Demo data only:** CropWise has no authentication or farm-level data isolation. Do not enter real or sensitive farm records.

## Live demo

[Live demo](https://YOUR-LIVE-DEMO-URL)

## Screenshots

> Add screenshots to `docs/screenshots/` and replace these placeholders:

- Dashboard
- Weekly plan
- Leaf check
- Field map
- Sensor and field log

## Tech stack

- React 18, React Router, Tailwind CSS, Recharts, Leaflet
- Vite
- Node.js and Express
- Supabase
- Google Gemini
- Open-Meteo, ISRIC SoilGrids, NASA POWER, NASA GIBS, and Earthdata/AppEEARS

## Architecture

```mermaid
flowchart LR
  Browser["React + Vite client"] -->|"same-origin not required; CORS allows the configured client origin"| API["Express API"]
  API --> Weather["Open-Meteo, ISRIC, NASA public APIs"]
  API --> Gemini["Gemini (optional key)"]
  API --> AppEEARS["NASA AppEEARS (optional credentials)"]
  API --> DB["Supabase (optional; cache and records)"]
  Browser --> Local["Browser preferences"]
```

Public weather, soil, and NASA data endpoints do not require API keys. When an upstream data
service is unavailable, the API can return clearly marked sample data. Gemini, AppEEARS,
Supabase-backed records, and protected sensor ingestion need their optional server-side settings.

## Working features

- Live location search and browser geolocation
- Dashboard cards for climate, forecast, soil, terrain, and NASA map data
- Public weather and soil integrations, with fallbacks marked `sample: true`
- Multi-layer NASA GIBS map with selectable datasets
- Seven-day plan and heuristic crop rotation suggestions
- Gemini chat and plant-image diagnosis when its server key is configured
- Optional sensor API ingestion and demo readings
- Supabase-backed field log and sensor history when configured
- English, Hindi, and Marathi interface preferences
- API health endpoint, exact-origin CORS, and in-memory request limits

## Roadmap

- [ ] Authentication and per-farmer data isolation
- [ ] Automated tests and CI coverage (CI and endpoint smoke checks exist; broader tests are needed)
- [ ] Persistent AppEEARS workflows and verified downloadable results
- [ ] Bundle size optimisation (the current production bundle exceeds Vite's 500 kB advisory)
- [ ] Full localisation across every screen

## Setup

### Prerequisites

- Node.js 18 or newer
- npm
- Optional: Supabase project, Gemini API key, NASA Earthdata credentials

### Clone and install

From a terminal, clone the repository and run the commands from its root:

```bash
git clone https://github.com/Purva-11/cropwise.git
cd cropwise
```

```bash
npm ci
npm ci --prefix server
npm ci --prefix client
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows PowerShell, copy the environment template with:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

The server template lists every server environment variable and leaves optional integrations blank.
Leave `CORS_ORIGIN` blank locally to allow `http://localhost:5173`; leave `VITE_API_HOST` blank
locally so Vite proxies `/api` to the backend. Never put server secrets in `client/.env`.

For Supabase-backed field logs and sensor history, create a Supabase project and run `supabase/schema.sql` in its SQL Editor before setting `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `server/.env`.

| Variable | Required? | Used by / purpose | Secret? |
|---|---|---|---|
| `PORT` | Optional (defaults to `5000`) | Server listening port; Render sets this automatically. | No |
| `CORS_ORIGIN` | Optional locally; set for deployed browser access | The one allowed browser origin. Render prompts for it; enter the deployed client origin, e.g. `https://cropwise-client.onrender.com` (no path or trailing slash). | No |
| `GEMINI_API_KEY` | Optional | Gemini chat, leaf diagnosis, and translation. Without it, those features return a clear not-configured response. | **Yes** |
| `SUPABASE_URL` | Optional | Supabase project URL. Set together with the service-role key to enable persisted records and database cache. | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Supabase service-role key; required only together with `SUPABASE_URL`. Keep server-side only. | **Yes** |
| `SENSOR_API_KEY` | Optional | A long random value used to authorize sensor ingestion. Demo readings work without it. | **Yes** |
| `EARTHDATA_USERNAME` | Optional | NASA Earthdata Login username for AppEEARS submission; set together with the password. | **Yes** |
| `EARTHDATA_PASSWORD` | Optional | NASA Earthdata Login password; set together with the username. | **Yes** |
| `VITE_API_HOST` | Optional locally; required for a separate deployed client | Client build hostname of the API, without `https://`; Render supplies it from the API service. | No |
| `BASE_URL` | Optional | Endpoint test API origin; defaults to `http://localhost:5000`. | No |

All server variables are optional, so the server starts with the blank integration values in
`server/.env.example`. `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` must be configured together;
the same is true of the two Earthdata credentials. Never commit either `.env` file.
`client/.env` is embedded into the public browser bundle at build time; only put public host/configuration values there.

### Run locally

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5000
- Health: http://localhost:5000/api/health

With no credentials, the app starts and uses available public APIs or marked fallback data where implemented.
Public weather/soil/NASA data does not require credentials. AI features explain when Gemini is
unconfigured; AppEEARS reports that Earthdata credentials are not configured. Diagnosis results
can be returned without Supabase, but will not be saved.

### Validate

```bash
npm run build
npm run check
npm run check:syntax
```

To run the HTTP smoke checks, start the server in one terminal:

```bash
npm run dev:server
```

Then run in a second terminal:

```bash
npm run test:endpoints
```

Endpoint checks need a running backend and public provider availability. CI starts the backend and runs these same checks.

## Deploy for free with Render

The root `render.yaml` defines a free Render web service for the Express API and a free Render static site for the Vite client. The free API service may spin down after inactivity, so its first request can be slow; this setup is suitable for a demo, not production uptime.

**Demo data only:** The API has no authentication or per-farmer access controls. Do not connect real or sensitive farmer records; use demo data until access control is implemented.
The API allows one configured browser origin and applies in-memory limits of 60 API requests and
10 Gemini-backed requests per IP per minute. These limits reset when the server restarts and are
not a substitute for shared production rate limiting or authentication.

1. Push this repository to GitHub and sign in to [Render](https://render.com/).
2. In Render, choose **New → Blueprint**, connect `Purva-11/cropwise`, and select the branch containing this `render.yaml`.
3. Review the two services (`cropwise-api` and `cropwise-client`) and apply the Blueprint. Enter the deployed client origin for `CORS_ORIGIN`; leave unused optional integrations empty.
4. If enabling Supabase, create a project, run `supabase/schema.sql` in its SQL Editor, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on `cropwise-api`. For Gemini, NASA AppEEARS, or protected sensor ingestion, set their corresponding API service variables. Never add these to the client service.
5. Wait for the API service health check to pass and the client build to finish. The client build receives the API hostname from the API service and calls it over HTTPS.
6. Open the client service URL and test the dashboard. Open the API service URL plus `/api/health` separately, then replace the live-demo placeholder above with the client URL.

No deployment has been run from this repository. Render account setup, optional API credentials, and final live-demo verification are manual steps.

## Limits

This is a prototype, not a certified agronomic advisory service. Rotation scores and treatment plans are heuristics; leaf diagnoses can be wrong; NASA and weather values may be modeled estimates rather than field observations; and no authentication or tenant isolation is implemented. Verify recommendations with local agronomists and follow product or pesticide labels.

## What I built / what I'd do next

I built a React/Express farm decision-support prototype that combines public climate, weather,
soil, and NASA data with optional Gemini, Supabase, and sensor integrations, plus a deployable
Render Blueprint and CI checks. The outputs remain demo-grade and do not provide authenticated,
tenant-isolated farm records. Next I would add authentication and authorization first, then broaden
automated coverage and make satellite processing durable before extending agronomic advice.

## Known issues

The client dependency audit reports three advisories; `npm audit fix --prefix client --dry-run`
found no semver-compatible fixes. No major dependency upgrades were applied.

- **Moderate — `i18next@23.16.8` (`GHSA-6jcc-5g8w-32mx`)**: versions before 26.3.4 are affected
  by prototype-pollution/denial-of-service behavior in `deepExtend`. The current app uses bundled,
  local translation files, not user-supplied translation resources, which limits exposure. The
  audit proposes `i18next@27.2.11`, a major upgrade whose package requires Node.js 22; the project
  currently supports Node.js 18 and CI uses Node.js 20. It also needs compatibility testing with
  `react-i18next` and the existing locale setup.
- **High — `react-router` / `react-router-dom` (`GHSA-wrjc-x8rr-h8h6`,
  `GHSA-337j-9hxr-rhxg`, `GHSA-7m2v-44vx-v55w`, `GHSA-x8j4-g9rr-8j87`)**: the current
  `react-router-dom@6.30.6` dependency is in the affected range; npm proposes
  `react-router-dom@7.18.7`, a major upgrade requiring Node.js 20 (the current README supports 18).
  These are production dependencies shipped to users. The app is a client-rendered SPA (so the SSR
  hydration advisory is not exercised) and currently uses fixed internal route destinations,
  reducing exposure to redirect manipulation; route-matching denial of service still matters to a
  browser session. Plan a v7 migration, raise the supported Node baseline if needed, and
  regression-test navigation before upgrading.

The production bundle also exceeds Vite's 500 kB chunk advisory. It still builds successfully,
but bundle splitting and user-perceived load time should be reviewed.

## License

MIT
