# Web app

Next.js app of the kost booking system, in Indonesian (`/id`) and English (`/en`). It forwards
`/api/*` to the API, so the browser talks to one origin
([decision record 0001](../docs/adr/0001-nextjs-rewrite-proxy.md)).

## Run locally

1. Start the database and the API, which listens on port 3000.
2. In this folder, run `npm ci`, then `npm run dev`.
3. Open http://localhost:3001.

No env file is needed while the API is at `http://127.0.0.1:3000` (see `.env.example`).

## Checks

`npm test`, `npm run lint`, `npm run build`
