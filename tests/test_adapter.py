import importlib.util
from dataclasses import dataclass
from pathlib import Path
from types import SimpleNamespace
import unittest


SPEC = importlib.util.spec_from_file_location(
    "sois_stream", Path(__file__).parents[1] / "scripts" / "sois_stream.py"
)
adapter = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(adapter)


class AdapterTests(unittest.TestCase):
    def test_applies_all_supported_constraint_overrides(self):
        world = SimpleNamespace(
            hiring_constraints=SimpleNamespace(), pricing_constraints=SimpleNamespace()
        )
        constraints = {
            "hiringBudgetK": 25000,
            "maxNetNewHeadcount": 80,
            "hurdleRateRoiPct": 25,
            "hiringRiskTolerance": "LOW",
            "maxPriceIncreasePct": 8,
            "churnTolerancePct": 0.5,
            "pricingRiskTolerance": "LOW",
            "eligibleSegments": ["Mid-Market", "Enterprise"],
        }
        adapter.apply_constraints(world, constraints)
        self.assertEqual(world.hiring_constraints.total_hiring_budget_k, 25000)
        self.assertEqual(world.hiring_constraints.max_net_new_headcount, 80)
        self.assertEqual(world.pricing_constraints.churn_tolerance_pct, 0.5)
        self.assertEqual(world.pricing_constraints.segments_eligible, ["Mid-Market", "Enterprise"])

    def test_normalizes_dataclasses_and_parses_tool_results(self):
        @dataclass
        class Payload:
            tool_calls_made: list

        value = Payload(tool_calls_made=[{"name": "calc", "result": '{"npv": 42}'}])
        normalized = adapter.normalize(value)
        self.assertEqual(normalized["tool_calls_made"][0]["result"]["npv"], 42)


if __name__ == "__main__":
    unittest.main()
