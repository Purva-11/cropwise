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

## Working features

- Live location search and browser geolocation
- Dashboard cards for climate, forecast, soil, terrain, and NASA map data
- Weather and soil fallbacks marked with `sample: true`
- Multi-layer NASA GIBS map with selectable datasets
- Seven-day plan and heuristic crop rotation suggestions
- Gemini chat and plant-image diagnosis where API access is configured
- Optional sensor API ingestion and demo readings
- Supabase-backed field log and sensor history
- English, Hindi, and Marathi interface preferences

## Planned features

- [ ] **Planned** — Authentication and per-farmer data isolation. Current records are not tenant-scoped.
- [ ] **Planned** — Persist AppEEARS task state and retrieve verified, downloadable results.
- [ ] **Planned** — Optimize the client bundle. The production build still reports a large-chunk advisory.
- [ ] **In progress** — Complete localization. English, Hindi, and Marathi are available, but not every screen is translated.
- [x] **Partial** — CI, build/syntax checks, and endpoint smoke tests are configured; focused unit tests are still needed.
- [ ] **Planned** — Mobile and hardware integration hardening.
- [ ] **Planned** — Persistent production caching and operational monitoring.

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

The environment templates contain placeholder values only. Replace each `YOUR_...` placeholder for an integration you configure, and clear the value for each unused optional integration. Leave `VITE_API_HOST` blank for local development so Vite proxies `/api` to the backend.

For Supabase-backed field logs and sensor history, create a Supabase project and run `supabase/schema.sql` in its SQL Editor before setting `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `server/.env`.

| Variable | Used by | Purpose and where to get it | Secret? |
|---|---|---|---|
| `PORT` | Server | Listening port; defaults to `5000`. Hosting platforms set this automatically. | No |
| `GEMINI_API_KEY` | Server | Gemini chat, leaf diagnosis, and translation; create in Google AI Studio. Optional. | **Yes** |
| `SUPABASE_URL` | Server | Project API URL from Supabase project settings. Optional; database features need it with the service-role key. | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Supabase service-role key from project API settings. Keep server-side only; never use a `VITE_` prefix. | **Yes** |
| `SENSOR_API_KEY` | Server | A long random value you generate to authorize sensor ingestion. Optional. | **Yes** |
| `EARTHDATA_USERNAME` | Server | NASA Earthdata Login username for AppEEARS submission. Optional. | **Yes** |
| `EARTHDATA_PASSWORD` | Server | Password for the NASA Earthdata Login account. Optional. | **Yes** |
| `VITE_API_HOST` | Client build | Hostname of the deployed API service, without `https://`; Render supplies it from the API service. Leave blank locally. | No |
| `BASE_URL` | Endpoint test only | Optional API origin override; defaults to `http://localhost:5000`. | No |

Never commit either `.env` file. `client/.env` is embedded into the public browser bundle at build time; only put public host/configuration values there.

### Run locally

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5000
- Health: http://localhost:5000/api/health

With no credentials, the app starts and uses available public APIs or marked fallback data where implemented.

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

1. Push this repository to GitHub and sign in to [Render](https://render.com/).
2. In Render, choose **New → Blueprint**, connect `Purva-11/cropwise`, and select the branch containing this `render.yaml`.
3. Review the two services (`cropwise-api` and `cropwise-client`) and apply the Blueprint. Render will prompt for optional `sync: false` API variables; leave unused integrations empty.
4. If enabling Supabase, create a project, run `supabase/schema.sql` in its SQL Editor, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on `cropwise-api`. For Gemini, NASA AppEEARS, or protected sensor ingestion, set their corresponding API service variables. Never add these to the client service.
5. Wait for the API service health check to pass and the client build to finish. The client build receives the API hostname from the API service and calls it over HTTPS.
6. Open the client service URL and test the dashboard. Open the API service URL plus `/api/health` separately, then replace the live-demo placeholder above with the client URL.

No deployment has been run from this repository. Render account setup, optional API credentials, and final live-demo verification are manual steps.

## Limits

This is a prototype, not a certified agronomic advisory service. Rotation scores and treatment plans are heuristics; leaf diagnoses can be wrong; NASA and weather values may be modeled estimates rather than field observations; and no authentication or tenant isolation is implemented. Verify recommendations with local agronomists and follow product or pesticide labels.

## What I'd build next

I would add authenticated farm profiles and field-level authorization, durable regional data caching, a typed API contract with integration tests, and a verified satellite-observation pipeline. I would then add agronomist review workflows and field-experiment feedback before broadening recommendations.

## License

MIT
