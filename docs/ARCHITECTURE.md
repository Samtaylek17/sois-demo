# Architecture

The browser consumes one Server-Sent Events contract in both modes.

```text
Replay fixture ───────────────┐
                              ├─ Next.js /api/runs/stream ─ SSE ─ Browser reducer
SOIS Python subprocess ─ NDJSON┘
```

Replay mode builds events from a sanitized, curated research recording. Live mode validates the same request, launches the external adapter without a shell, and forwards each NDJSON line. The adapter imports the sibling SOIS package, applies constraint overrides to a fresh HubSpot world model, and translates existing orchestrator callbacks. It does not edit or monkey-patch SOIS.

Ordinary Python stdout is redirected into `progress_log` events. Protocol JSON remains on the adapter's original stdout; tracebacks stay on stderr. Browser cancellation terminates the subprocess.

Credentials remain server-side. The browser receives world-model data, model outputs, tool evidence, and errors, but never environment variables or ADC tokens.

The included replays are curated schema-valid artifacts for an offline presentation. To publish benchmark claims, replace them with captured outputs from reviewed live runs and preserve the source/disclosure badges.
