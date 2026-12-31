# Researchoir

A student research workspace for exploring topics, organizing papers and shortlisting researchers.

The React frontend uses Supabase for sign-in and each student's records. FastAPI provides researcher discovery through OpenAlex and can serve the built website from the same domain.

| Directory | Purpose |
| --- | --- |
| `frontend/` | Vite, React, local fonts and illustrations |
| `backend/` | FastAPI, OpenAlex integration and API tests |
| `supabase/` | Initial SQL for four tables and per-user access policies |

## Open the website by double-clicking

Download this repository as a ZIP and extract it first. Open the top-level **index.html** in a browser. Opening **frontend/index.html** from disk also takes you to that preview. Leave the frontend folder next to the top-level file. The preview works offline, stores records in the browser and uses sample researcher data.

To rebuild the preview after editing the React app, run `npm ci` then `npm run build:offline` from `frontend`. The command also creates a portable, self-contained `frontend/dist/Researchoir.html` for use outside the repository. Use the connected setup below for sign-in and live researcher search.

## Run the preview with Vite

Use Node.js 22.12+ or 24, npm and Python 3.12. The guest preview only needs Node and npm.

```sh
cd frontend
npm ci
npm run demo
```

Open the local URL printed by Vite. This mode uses browser storage and 24 example researcher records. Account creation and live search are disabled. Guest records stay separate from signed-in accounts.

## Connect accounts and live search

1. Create a Supabase project and run [schema.sql](supabase/schema.sql) once in the SQL Editor of the **empty** project. If using an existing project, review its current tables and policies first. The script intentionally aborts if the tables exist.
2. Copy `frontend/.env.example` to `frontend/.env.local`. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with the project URL and client publishable or anon key. Only browser-safe values belong in `VITE_*` variables. Keep `VITE_API_BASE_URL` empty for local development or same-domain hosting.
3. Enable email and password sign-in in Supabase. Set the authentication site URL and permitted redirect URLs to match your website. Users may need to confirm their email.
4. Copy `backend/.env.example` to `backend/.env` and set `OPENALEX_API_KEY` with your own OpenAlex key. Keep this value on the server. The health endpoint works without it, while live search will return HTTP 503 until it is present.

### Run locally

From the repository root, start the API in one terminal.

```sh
python -m venv .venv
# Windows PowerShell
.venv\Scripts\Activate.ps1
# macOS or Linux instead
# source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload --port 8000
```

In a second terminal, start the site from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` to the local Python server. Check http://127.0.0.1:8000/api/health and http://127.0.0.1:8000/docs for API status and documentation.

## Deploy

**One domain.** Build from the root with `npm ci --prefix frontend` and `npm run build --prefix frontend`. Install the Python requirements and start `python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000`. FastAPI serves the compiled frontend at `/` and its API at `/api`. Build before starting the server. A multi-stage Dockerfile is included for hosts that support Docker. Supply the two public Supabase values as build arguments and the OpenAlex key as a runtime secret.

**Vercel and Render.** Set the frontend root to `frontend`, build command to `npm run build` and output directory to `dist`. Set the two public Supabase values and `VITE_API_BASE_URL` to the HTTPS origin of your own API without an `/api` suffix. On the API host, use root `backend`, install with `pip install -r requirements.txt` and start with `python -m uvicorn main:app --host 0.0.0.0 --port $PORT`. Configure `OPENALEX_API_KEY` and set `ALLOWED_ORIGINS` to the Vercel origin. Multiple origins can be separated by commas.

The search route is public and uses your OpenAlex quota. Apply usage limits at your host before opening it to public traffic. CORS controls browser access and does not authenticate requests.

## Verification

With the Python environment active, run from the root.

```sh
python -m unittest discover -s backend/tests -v
```

The tests cover API health, input bounds, API configuration, upstream errors, missing publications and the web entry point. They simulate upstream data and require no real secrets. After setup, create a test account, save a paper, search by researcher name and verify that a shortlisted researcher remains after sign-out and sign-in.

## Source and scope

The frontend redesign and Python API adapt [abhishek25220-ux/Researchoir](https://github.com/abhishek25220-ux/Researchoir). The backend source was taken from [commit b0453bf](https://github.com/abhishek25220-ux/Researchoir/tree/b0453bfa657936e866fd8fea2fcaa3d4ce005bca/backend). The database setup was reconstructed from the frontend's queries. No original accounts, private database content or API keys are included.

Research suggestions use keyword matching. The researcher endpoint searches OpenAlex author records and requests up to three recent publications per result. Academic positions are unverified. Compatibility, outreach and application tracking remain planned features.
