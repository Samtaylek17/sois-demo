#!/usr/bin/env python3
"""External SOIS-to-NDJSON adapter. This file intentionally lives outside SOIS."""

from __future__ import annotations

from contextlib import redirect_stdout
from dataclasses import asdict, is_dataclass
import json
import os
from pathlib import Path
import sys
import traceback
from typing import Any


PROTOCOL_STDOUT = sys.stdout


def normalize(value: Any) -> Any:
    if is_dataclass(value):
        value = asdict(value)
    if isinstance(value, dict):
        normalized = {str(key): normalize(item) for key, item in value.items()}
        if "result" in normalized and isinstance(normalized["result"], str):
            try:
                normalized["result"] = json.loads(normalized["result"])
            except json.JSONDecodeError:
                pass
        return normalized
    if isinstance(value, (list, tuple)):
        return [normalize(item) for item in value]
    if isinstance(value, Path):
        return str(value)
    return value


def emit(event_type: str, **payload: Any) -> None:
    event = {"type": event_type, **normalize(payload)}
    PROTOCOL_STDOUT.write(json.dumps(event, default=str) + "\n")
    PROTOCOL_STDOUT.flush()


class ProgressWriter:
    """Turn the core package's human-readable stdout into protocol events."""

    def __init__(self) -> None:
        self.buffer = ""

    def write(self, text: str) -> int:
        self.buffer += text
        while "\n" in self.buffer:
            line, self.buffer = self.buffer.split("\n", 1)
            line = line.strip()
            if line:
                emit("progress_log", message=line)
        return len(text)

    def flush(self) -> None:
        if self.buffer.strip():
            emit("progress_log", message=self.buffer.strip())
        self.buffer = ""


def apply_constraints(world_model: Any, constraints: dict[str, Any]) -> None:
    hiring = world_model.hiring_constraints
    pricing = world_model.pricing_constraints
    hiring.total_hiring_budget_k = float(constraints["hiringBudgetK"])
    hiring.max_net_new_headcount = int(constraints["maxNetNewHeadcount"])
    hiring.hurdle_rate_roi_pct = float(constraints["hurdleRateRoiPct"])
    hiring.risk_tolerance = constraints["hiringRiskTolerance"]
    pricing.max_price_increase_pct = float(constraints["maxPriceIncreasePct"])
    pricing.churn_tolerance_pct = float(constraints["churnTolerancePct"])
    pricing.risk_tolerance = constraints["pricingRiskTolerance"]
    pricing.segments_eligible = list(constraints["eligibleSegments"])


def main() -> None:
    request = json.load(sys.stdin)
    project_id = os.environ.get("PROJECT_ID")
    if not project_id:
        raise RuntimeError("PROJECT_ID is required for live mode")

    sois_path = Path(os.environ.get("SOIS_PATH", Path.cwd())).resolve()
    sys.path.insert(0, str(sois_path))

    progress = ProgressWriter()
    emit("run_started", label="Authenticating with Vertex AI", mode="live")
    with redirect_stdout(progress):
        import adc_bootstrap

        location = os.environ.get("LOCATION", "us-central1")
        model = os.environ.get("SOIS_MODEL", "google/gemini-2.5-flash")
        adc_bootstrap.apply(project_id=project_id, location=location, model=model)

        from sois_hiring_agent.agents.hiring_agent import HiringAgent
        from sois_hiring_agent.agents.pricing_agent import PricingAgent
        from sois_hiring_agent.dataflows.world_model import WorldModel
        from sois_hiring_agent.orchestrator.orchestrator import Orchestrator
        from sois_hiring_agent.utils.llm_client import LLMClient

        world_model = WorldModel.hubspot_q1_2022()
        apply_constraints(world_model, request["constraints"])
        emit("world_model", worldModel=normalize(world_model))

        llm = LLMClient(model=model, max_tokens=4096)
        orchestrator = Orchestrator(
            hiring_agent=HiringAgent(llm_client=llm),
            pricing_agent=PricingAgent(llm_client=llm),
            llm_client=llm,
            debate_rounds=int(request["debateRounds"]),
        )

        emit("stage_started", stage="independent_analysis", label="Round 0 · Independent analysis")

        def on_event(event_type: str, **kwargs: Any) -> None:
            if event_type == "round0":
                emit(
                    "round_proposals",
                    roundNumber=0,
                    hiringProposal=kwargs["hiring_proposal"],
                    pricingProposal=kwargs["pricing_proposal"],
                )
            elif event_type == "challenge":
                round_number = kwargs["round_number"]
                emit("stage_started", stage="challenge", label=f"Round {round_number} · Cross-challenge")
                emit(
                    "challenge",
                    roundNumber=round_number,
                    pricingChallenge=kwargs.get("pricing_challenge", ""),
                    hiringChallenge=kwargs.get("hiring_challenge", ""),
                )
            elif event_type == "rebuttal":
                round_number = kwargs["round_number"]
                emit("stage_started", stage="rebuttal", label=f"Round {round_number} · Evidence-grounded rebuttals")
                emit(
                    "rebuttal",
                    roundNumber=round_number,
                    hiringProposal=kwargs["hiring_proposal"],
                    pricingProposal=kwargs["pricing_proposal"],
                )

        rounds, directive = orchestrator.run(world_model, on_event=on_event)
        emit("stage_started", stage="resolution", label="Orchestrator · Portfolio resolution")
        emit("final_directive", directive=directive)
        emit("run_completed", mode="live", rounds=len(rounds) - 1)
        progress.flush()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        message = str(exc)
        code = "quota_exhausted" if "429" in message or "RESOURCE_EXHAUSTED" in message else "adapter_error"
        emit("error", code=code, message=message)
        traceback.print_exc(file=sys.stderr)
        raise SystemExit(1)
