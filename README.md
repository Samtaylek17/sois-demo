# SOIS Interactive Demo

A presentation-ready Next.js visualization of the sibling SOIS research system. It supports deterministic replays and live local runs against the existing Python/Vertex AI pipeline without modifying the `sois` repository.

## Quick start

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000` for the research landing page or `/demo` for the strategy lab. Replay mode is the default and requires no cloud credentials.

## Live mode

Install the sibling Python project requirements and authenticate Application Default Credentials:

```bash
cd ../sois
python3 -m pip install -r requirements.txt
gcloud auth application-default login
```

Copy `.env.example` to `.env.local`, set `PROJECT_ID`, and optionally override the model, region, Python executable, or SOIS path. The server starts `scripts/sois_stream.py` directly with an argument array, passes validated run input through stdin, and streams sanitized NDJSON back to the browser as SSE.

Custom constraint edits are Live-only. This prevents a recorded recommendation from being presented as if it were generated from different inputs.

## Verification

```bash
pnpm test
pnpm lint
pnpm build
pnpm test:e2e
```

The first three commands do not require credentials. Playwright may require `pnpm exec playwright install chromium` once. A manual Live smoke test requires working ADC and Vertex quota.

See [Architecture](docs/ARCHITECTURE.md), [event protocol](docs/EVENT_PROTOCOL.md), and the [demo script](docs/DEMO_SCRIPT.md).
