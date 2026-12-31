# Researchoir frontend

See the [project guide](../README.md) for the Supabase setup, FastAPI integration, deployment and tests.

- `npm ci` installs the locked dependencies.
- `npm run dev` uses the connected application with the local API proxy.
- `npm run demo` opens the browser-only workspace with example data.
- `npm run build` builds the connected application in `dist/`.
- `npm run build:demo` builds the guest preview in `dist/`. Rebuild in production mode before a live deployment.

The main theme lives in `src/index.css`. Account styling lives in `src/Auth.css`. Font licenses are included in `public/fonts/`.
