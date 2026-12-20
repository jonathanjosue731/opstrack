# OpsTrack • Maritime maintenance lab

[Guía práctica y primer ticket en español](INICIO.md)

A local portfolio project for tracking equipment faults on two fictional tugboats. Operators can log, filter and resolve incidents. Closing a ticket requires a resolution and a second closure returns HTTP 409.

## Run locally

With Node.js 24.12+ (24.x), run `npm test` then `npm start`. Open http://127.0.0.1:3000. No third-party packages required. Alternatively use `docker compose up --build --wait` and stop with `docker compose down`. Each mode uses a separate database. Use fictional data only. Local demo without authentication.

## Architecture and trade-offs

Browser → Node HTTP API → SQLite. One process serves the interface and the API. A single writer and a local file keep setup small for the first iteration. Multiple replicas would need a shared database, independent migrations and a backup strategy. The TypeScript runs through Node's built-in type stripping without static type checking.

| Method | Route | Behavior |
| --- | --- | --- |
| GET | /health | Reads the incidents table and reports the version |
| GET | /api/incidents | Returns equipment and incident records |
| POST | /api/incidents | Accepts asset, title and priority as JSON |
| POST | /api/incidents/{id}/close | Accepts resolution text as JSON |

## Delivery status

The CI workflow targets pull requests and pushes to main. It runs HTTP tests against a temporary database, builds a disposable container, waits for readiness and checks the endpoint. This is a CI smoke test. Persistent staging, CD, rollback and monitoring are future work.

## Next milestones

1. Verify CI in GitHub and document one failed check and the fix.
2. Publish an image tagged with the commit SHA. Promote the same digest to local staging and a simulated production environment. Verify rollback with a compatible schema.
3. Migrate to PostgreSQL, rehearse a restore and add typed API checks. Introduce React when the UI needs separate screens.
4. Measure latency and errors under a reproducible workload before considering replicas.
