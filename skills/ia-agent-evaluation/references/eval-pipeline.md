# Eval pipeline on top of agents-cli

Verified against the agents-cli docs on 2026-10-12 (`guide/evaluation/`,
`reference/eval-dataset-migration/`). The dataset schema and metric IDs come from the Gemini
Enterprise Agent Platform evaluation service. Confirm them with `agents-cli eval metric list` before
you write a config.

## Files

```
tests/eval/datasets/basic-dataset.json   cases (agents-cli format, below)
tests/eval/datasets/<tag>-dataset.json   one file per risk area keeps reviews small
tests/eval/eval_config.yaml              metrics and custom metrics
tests/eval/baseline/results.json         last promoted results (committed)
tests/eval/CHANGELOG.md                  why each case was added, who signed it off
```

ASP used ADK `.evalset.json` under `tests/eval/evalsets/`. agents-cli reads `tests/eval/datasets/`
and keeps only `eval_cases` at the top level. The migration guide converts old sets.

## Case shapes (one per case, never both)

```json
{
  "eval_cases": [
    {
      "eval_case_id": "order_status_happy_path",
      "prompt": {"role": "user", "parts": [{"text": "Where is order 1234?"}]}
    },
    {
      "eval_case_id": "refund_needs_confirmation",
      "agent_data": {
        "agents": {"support": {"agent_id": "support", "agent_type": "llm_agent",
          "instruction": "...", "tools": [{"function_declarations": [{"name": "issue_refund"}]}],
          "sub_agents": []}},
        "turns": [{"turn_index": 0, "events": [
          {"author": "user", "content": {"role": "user", "parts": [{"text": "Refund order 1234"}]}},
          {"author": "support", "content": {"role": "model", "parts": [{"text": "Confirm the refund of $40?"}]}},
          {"author": "user", "content": {"role": "user", "parts": [{"text": "Yes"}]}}
        ]}]
      }
    }
  ]
}
```

Use `prompt` for single-turn cases. Use `agent_data` with history when the case only makes sense
mid-conversation. History must end on a user message. `eval generate` appends the reply.

The schema has no `expected_tool` / `expected_args` fields. Keep that expectation in a sidecar
(`tests/eval/expectations.yaml`, keyed by `eval_case_id`) and check it with a code metric. That is
how the deterministic gates of the skill (tool_selection, args_match) survive the format change.

## Metrics: map the skill's gates to what exists

| Skill gate | How |
|---|---|
| executed | the run produced a trace without an error (gate script) |
| tool_selection / args_match | built-in `tool_use_quality` (judge), plus a **code execution metric** that compares the trace against `expectations.yaml` (deterministic) |
| grounding | built-in `grounding` and `hallucination` (claims against tool-returned context) |
| format | code metric: parse the final answer with the Pydantic output model |
| latency | gate script over trace timings, against the p95 SLO in `PROJECT.md` |
| subjective quality | built-in `general_quality`, or an LLM-as-judge metric with your rubric |
| multi-turn success | `multi_turn_task_success`, `multi_turn_trajectory_quality`, `multi_turn_tool_use_quality` (the only ones that accept multi-turn traces) |
| safety | built-in `safety`, plus the adversarial dataset (`ia-agent-guardrails`) |

Custom metric types (in `eval_config.yaml`):
- **Code execution metric:** `name` + `custom_function` containing `def evaluate(instance):`. It runs
  locally by default; `"execution": "remote"` runs it in the Vertex AI sandbox. Print one real
  `instance` before writing logic against it, because its fields are not documented on the page.
- **LLM-as-judge metric:** `name` + `prompt_template`, optional `judge_model`,
  `judge_model_sampling_count` (1–32). Sample more than once for unstable criteria, and calibrate
  against human labels before trusting it.

## Commands

```bash
agents-cli eval run                                   # generate + grade, default dataset
agents-cli eval run --dataset tests/eval/datasets/risky-dataset.json --metrics general_quality
agents-cli eval run --url https://<staging-url> --app-name app   # against a deployed agent
agents-cli eval generate --dataset … --output traces/ && agents-cli eval grade --traces traces/ --metrics …
agents-cli eval compare tests/eval/baseline/results.json results.json
agents-cli eval analyze --eval-result results.json   # experimental: clusters failures
agents-cli eval dataset synthesize --count 10        # experimental: simulated multi-turn traces
agents-cli eval optimize                             # experimental: GEPA prompt optimization
```

Synthesized cases are **candidates**, not truth. They go to the business owner for review like any
other case. `eval optimize` can take hours and rewrites prompts: run it on a branch and review the
diff like code.

## The gate the baseline is missing

The generated `pr_checks` runs unit and integration tests only. Add a step after the tests.

GitHub Actions (`.github/workflows/pr_checks.yaml`):

```yaml
      - name: Eval gate
        run: |
          uvx google-agents-cli eval run --output results.json
          uv run python tests/eval/gate.py results.json tests/eval/baseline/results.json
```

Cloud Build (`.cloudbuild/pr_checks.yaml`): the same two commands in a step that uses the image
from the existing test step.

`tests/eval/gate.py` (adapt `load_scores` to the real results file the first time):

```python
"""Fails the build below the threshold or on a regression in a critical tag."""
import json
import sys

OVERALL_MIN = 0.80      # agreed with the business owner; recorded in PROJECT.md
CRITICAL_MIN = 1.00     # cases tagged critical must all pass
MAX_DROP = 0.05         # allowed drop per metric against the promoted baseline


def load_scores(path: str) -> dict[str, float]:
    """metric -> mean score. Inspect one results.json and adjust the keys."""
    data = json.load(open(path, encoding="utf-8"))
    return {m["name"]: float(m["mean_score"]) for m in data["summary_metrics"]}


def main(candidate: str, baseline: str) -> int:
    cand, base = load_scores(candidate), load_scores(baseline)
    failures = [f"{m}: {s:.2f} < {OVERALL_MIN}" for m, s in cand.items() if s < OVERALL_MIN]
    failures += [
        f"{m}: dropped {base[m] - s:.2f}" for m, s in cand.items() if m in base and base[m] - s > MAX_DROP
    ]
    for f in failures:
        print("EVAL GATE:", f)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
```

Critical cases (`CRITICAL_MIN`) need per-case results. If the results file has no per-case scores,
run the critical dataset on its own with `--dataset` and gate that run at 1.0.

The eval calls Vertex AI, so the PR job needs a service account with `roles/aiplatform.user` in the
CI project (Workload Identity Federation on GitHub, already set up by `infra cicd`). The run also
costs tokens and takes minutes. Run the full set on PRs that touch `app/`, prompts or
`tests/eval/`, and a smoke subset on the others.

## Promotion and feedback loop

1. Promoting to prod copies `results.json` over `tests/eval/baseline/results.json` (a commit on the
   release branch), so the next PR is compared against what is actually in production.
2. Every production miss becomes a case: reproduce, add it to the dataset with the tag, add the
   entry in `tests/eval/CHANGELOG.md`, then fix.
3. Re-check the judge every time `judge_model` changes, using the human-labelled sample.
