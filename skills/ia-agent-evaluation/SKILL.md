---
name: ia-agent-evaluation
description: Builds the evaluation pipeline for an AI agent — golden dataset validated by business owners, deterministic checks (right tool, args within schema, numbers match the source, output format), LLM-as-judge for subjective criteria, ADK eval (adk eval, evalsets, test_config criteria) and Agent Platform evaluation, regression gates in CI/CD before promotion. Use when creating or reviewing agent tests/evals, deciding if an agent is ready for production, investigating a wrong answer, or explaining evaluation to a customer. Also triggers on "avaliação de agente", "golden dataset", "eval", "LLM as judge", "gate de regressão".
metadata:
  bundle: ai-agents
  tags: "evaluation, eval, golden-dataset, llm-as-judge, adk-eval, ci, regression"
---

# Agent Evaluation

Evaluation is the piece that turns an agent into software you can ship. It is a **gate in the
delivery pipeline**, not a report at the end.

> Key message for the customer: **a wrong answer from an agent is not a bug to patch, it is a
> probabilistic failure with a root cause** (data, retrieval, tool, prompt, model). The eval set is
> how you find the cause and prove the fix did not break something else.

## When to use
- Before writing the agent (define success first), and on every change to prompt, tool, model or data.
- When a stakeholder reports a wrong answer.
- When deciding go/no-go for production.

## 1. Golden dataset
- 15–50 **real** questions to start (from users, tickets, SMEs), covering the main intents, edge
  cases and things the agent must refuse.
- Each case: input, expected tool(s) and arguments, expected answer or facts, and tags (intent,
  difficulty, risk).
- **Validated by the business owners**, not by the engineer. Their sign-off is the definition of done.
- Versioned in git (JSONL or ADK `.evalset.json`), with a changelog. **Iterate the dataset, not just
  the prompts:** every production miss becomes a new case.
- No personal data in the dataset; anonymize or synthesize.

## 2. Deterministic checks first (cheap, stable, explainable)
| Gate | Check |
|---|---|
| executed | the run finished without error/timeout |
| tool_selection | the expected tool was called (trajectory) |
| args_match | arguments valid against the schema and equal to the expected values |
| grounding | every number/fact in the answer matches the tool/source output |
| format | output parses into the Pydantic schema |
| latency | p95 within the SLO |

## 3. LLM-as-judge for subjective criteria
- Use for helpfulness, tone, completeness, policy adherence — with a **rubric** and against ground truth.
- Calibrate the judge: compare with human labels on a sample before trusting it; keep the judge model
  and prompt versioned.
- **Avoid ROUGE/BLEU** and exact string match for free text: a correct answer can use different words.

## 4. Tools on Google Cloud
- **ADK eval:** `.test.json` (single session) / `.evalset.json` (multiple sessions), run with
  `adk eval`, `adk web` or `AgentEvaluator.evaluate` under pytest. Criteria go in `test_config.json`,
  e.g. `tool_trajectory_avg_score` (default 1.0), `response_match_score` (default 0.8),
  `final_response_match_v2`, `rubric_based_final_response_quality_v1`,
  `rubric_based_tool_use_quality_v1`, `hallucinations_v1`, `safety_v1`, and multi-turn criteria with
  user simulation. Efficiency metrics (tool calls, tokens, duration) are reported, not gated.
- **Agent Platform evaluation** (Gen AI evaluation service) for managed metrics, rubrics and
  simulation at scale. Some ADK criteria call it.
- **agents-cli** (the baseline scaffold): `agents-cli eval run | compare | analyze`, dataset in
  `tests/eval/datasets/`, metrics in `tests/eval/eval_config.yaml`, code metrics for the
  deterministic gates and LLM-as-judge metrics with a rubric. Its PR pipeline has **no eval gate**:
  add one. Format, metric map, gate script and CI step: `references/eval-pipeline.md`.
- Confirm criterion names against the current ADK docs (`adk.dev/evaluate`) — they evolve.

## 5. Gates in CI/CD
```
lint → type check → unit tests → eval (deterministic + judge) → deploy to staging → smoke → promote
```
- Fail the pipeline below the agreed threshold (start at 80% overall and 100% on critical cases).
- Run adversarial cases in the same gate (`ia-agent-guardrails`).
- Report per-tag scores and the diff against the last release; a regression on any critical tag blocks.

## 6. Investigating a wrong answer
1. Reproduce with the exact input and session state; save it as a new eval case.
2. Read the trace: which tool, which args, what came back, what the model did with it.
3. Classify the root cause: data · retrieval · tool · prompt · model · ambiguous requirement.
4. Fix at the cause, run the full eval set, compare with the baseline.

## Checklist
- [ ] Golden dataset versioned and signed off by the business owner.
- [ ] Deterministic gates for tool, args, grounding, format, latency.
- [ ] Judge with rubric, calibrated against human labels.
- [ ] No ROUGE/BLEU on free text.
- [ ] Eval runs in CI and blocks promotion on regression.
- [ ] Production misses flow back into the dataset.
