# Streaming event protocol

`POST /api/runs/stream` accepts `mode`, `scenarioId`, `debateRounds`, and the validated constraint object. It returns SSE frames whose `data` value contains one JSON event.

| Type | Purpose |
| --- | --- |
| `run_started` | Initializes a run and identifies live or replay mode. |
| `world_model` | Sends the effective dated company snapshot and constraints. |
| `stage_started` | Moves the pipeline visualization to a named stage. |
| `progress_log` | Provides bounded human-readable progress while Python is working. |
| `round_proposals` | Sends both independent Round 0 proposals. |
| `challenge` | Sends the two directional cross-challenges. |
| `rebuttal` | Sends revised proposals and their delta notes. |
| `final_directive` | Sends the orchestrator's portfolio decision. |
| `run_completed` | Marks successful completion. |
| `error` | Reports typed configuration, quota, parsing, subprocess, or cancellation failures. |

The browser reducer retains partial proposals and evidence if a later stage fails.
