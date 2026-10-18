---
name: dados-mle-workflow
description: Production machine-learning engineering workflow — iteration compact before code, prediction and data contracts, leakage checks, reproducible training without notebook state, promotion gates declared before training, packaging for batch or online serving, monitoring (feature, prediction and label drift), rollout and rollback, plus a structured error-analysis loop and observation ledger. Use when turning notebook work into a pipeline, planning a model refresh, defining promotion criteria, packaging a model for scoring, debugging drift, leakage or training/serving skew, or reviewing ML code before production. Complements dados-ml-modeling (business framing, validation and metrics). Also triggers on "colocar modelo em produção", "MLOps", "pipeline de treino", "drift", "rollback de modelo", "notebook para produção".
license: MIT
metadata:
  bundle: data-science
  origin: community
  upstream: "https://github.com/affaan-m/ECC"
  upstream_commit: "76aaa77df6adc5b889e689007bf99b9a4f74af34"
  upstream_skill: mle-workflow
  author: https://github.com/affaan-m
  tags: "mlops, ml-engineering, data-contract, reproducibility, promotion-gates, monitoring, rollback, vertex-ai, bigquery-ml"
---

# Machine learning engineering workflow

Turn model work into a production ML system with clear data contracts, repeatable training,
measurable quality gates, deployable artifacts and operational monitoring. Business framing,
validation design and metric choice live in `dados-ml-modeling`; this skill is the engineering path
to production.

## Scope calibration
Use only the lanes that fit. Do not assume every model has supervised labels, online serving, a
feature store, GPUs, human review, A/B tests or real-time feedback. Do not add heavy MLOps when a
data contract, a baseline, an eval script and a rollback note make the change reviewable. Do make
missing labels, delayed outcomes, slice definitions or monitoring owners explicit.

## Iteration compact (before touching model code)
Short enough for a PR description, precise enough to be challenged:

```text
Goal:
Who cares / decision owner:
Action changed by the model:
Success metric / guardrail metrics:
Mistake budget (unacceptable vs acceptable mistakes):
Assumptions / constraints:
Labels and data snapshot:
Baseline:
Candidate signals:
Threshold or config plan:
Eval slices:
Known risks:
Next experiment:
Rollback or fallback:
```

## Decision loop (ambiguous or high-impact work)
1. Start from the decision, not the model. 2. Name who pays for false positives, false negatives,
latency, cost, opacity. 3. Turn ambiguity into falsifiable hypotheses and a baseline that should be
hard to beat. 4. Check prior art before building bespoke. 5. Consider incentives, adversarial
behavior, distribution shift and feedback loops. 6. Prefer the simplest change that reduces the most
important mistake. 7. Record decision, evidence, counterargument and next reversible step.

## Core workflow

### 1. Prediction contract
Target and decision owner; input entity, output schema (with confidence/calibration and model
version); allowed latency; batch, online, streaming or hybrid; fallback when the model or a
dependency is down; human override for high-impact decisions; privacy, retention and audit
requirements (LGPD/GDPR). "Improve the model" is not a requirement.

### 2. Data contract
Entity grain and key; label definition, timestamp and availability delay; feature timestamps,
freshness SLA and point-in-time join rules; split policy (train/validation/test/backtest);
required columns, nulls, ranges, categories, units; sensitive fields that must not reach artifacts
or logs; dataset version or snapshot ID. If a feature is not available at prediction time or is
joined with future information, remove it or keep it analysis-only.

### 3. Reproducible pipeline
- Typed config (dataclass/Pydantic) for hyperparameters and paths; pinned dependencies; seeds set.
- Record dataset version, code SHA, config hash, metrics and artifact URI for every run.
- Preprocessing saved with the model artifact, never only in a notebook; train, eval and inference
  transforms shared or generated from one source.
- Idempotent steps; pure transformations, no mutation of shared frames or global config.

```python
import hashlib
from dataclasses import dataclass

@dataclass(frozen=True)
class TrainingConfig:
    dataset_uri: str
    seed: int
    learning_rate: float
    n_estimators: int

def artifact_name(config: TrainingConfig, code_sha: str) -> str:
    key = f"{config.dataset_uri}:{config.seed}:{config.learning_rate}:{config.n_estimators}"
    return f"{code_sha[:12]}-{hashlib.sha256(key.encode()).hexdigest()[:12]}"
```

### 4. Evaluate before promotion
Gates declared before training ends: comparison with the baseline and the current production model;
primary metric aligned to the action; guardrails (calibration, latency, cost, fairness slices, error
concentration); slice metrics; variance across runs when noisy; human review of failure examples for
high-impact models; explicit do-not-ship thresholds that fail closed.

```python
PROMOTION_GATES = {"pr_auc": ("min", 0.30), "calibration_error": ("max", 0.04), "top_decile_lift": ("min", 3.0)}

def assert_promotion_ready(metrics: dict[str, float]) -> None:
    missing = sorted(n for n in PROMOTION_GATES if n not in metrics)
    if missing:
        raise ValueError(f"missing promotion metrics: {missing}")
    failures = {n: metrics[n] for n, (d, t) in PROMOTION_GATES.items()
                if (d == "min" and metrics[n] < t) or (d == "max" and metrics[n] > t)}
    if failures:
        raise ValueError(f"model failed promotion gates: {failures}")
```
Thresholds above are placeholders: agree real ones with the business owner. Offline gates are not
guarantees: plan a holdout, shadow run, canary or A/B test when the model changes behavior
(`dados-experimentation`).

### 5. Package for serving
Artifact carries version, training data reference, config and preprocessing. Input schema rejects
invalid, stale or out-of-range features; output carries model version and confidence. Serving path
has timeout, batching, resource limits and fallback. Prediction logs exclude personal data but keep
IDs for label joins. Integration tests cover missing and stale features, bad types, empty batches,
fallback. Never let training feature code diverge from serving code without an equivalence test.
Batch scoring into a table read by campaign tools is the usual default for customer-base models.

### 6. Operate
System signals (errors, timeouts, p50/p95/p99, queue depth) plus quality signals: feature null
rate, range and categorical drift (PSI), freshness, prediction and confidence distribution drift,
label arrival health, delayed quality metrics, business guardrails, per-version dashboards. Every
deployment names the previous artifact, config, data dependency and traffic switch for rollback;
rollback must not require retraining.

## Error analysis loop
After each baseline, run, threshold or config change: split mistakes (false positives, false
negatives, abstentions, low confidence, system failures); cluster by shared traits (segment, region,
source, recency, feature freshness, label source, model version); separate model mistakes from data
bugs, label ambiguity, product ambiguity, instrumentation gaps and serving mismatches; map each
cluster to better labels, better features, better threshold/config or better fallback; keep each
important mistake as a regression test, eval slice, dashboard panel or runbook entry; write the next
iteration as a falsifiable experiment.

## Observation ledger
```text
Iteration / change / why it mattered:
Metric and slice movement:
False positives / false negatives / unexpected errors:
Decision and trade-off accepted:
Lesson captured / regression added / debt created:
Next iteration:
```

## Google Cloud mapping
| Need | Typical choice |
|---|---|
| In-warehouse training and batch scoring | BigQuery ML (`CREATE MODEL`, `ML.PREDICT`) |
| Custom training, pipelines, registry, batch prediction | Vertex AI (Gemini Enterprise Agent Platform) Pipelines, Model Registry, batch prediction |
| Scheduling | Cloud Composer/Airflow, Cloud Scheduler + Cloud Run jobs, Vertex pipelines schedules |
| Experiment tracking | Vertex AI Experiments or MLflow (Databricks) |
| Monitoring | Vertex AI Model Monitoring, or scheduled drift queries in BigQuery with alerts |
Confirm current product names in the docs; follow the client's approved stack first.

## Review checklist
- [ ] Prediction and data contracts explicit and testable
- [ ] Leakage checked against prediction-time availability
- [ ] Training reproducible from code, config, data version and seed
- [ ] Metrics vs baseline and production model, with slices and guardrails
- [ ] Promotion gates automated and failing closed
- [ ] Train/serve transforms shared or equivalence-tested
- [ ] Artifact carries version, config, dataset reference and preprocessing
- [ ] Serving validates inputs; timeout, fallback and rollback in place
- [ ] Monitoring covers system health, feature drift, prediction drift and delayed labels
- [ ] Sensitive data excluded from artifacts, logs, prompts and examples

## Anti-patterns
Notebook state required to reproduce; random split on time-dependent data; joins ignoring event
time; offline gain while key slices regress; thresholds tuned on the test set; preprocessing copied
by hand into serving; model version missing from prediction logs; uptime-only monitoring; rollback
that needs retraining.

Return concrete artifacts (data contract, promotion gates, pipeline steps, test plan, rollout plan
or review findings) and call out unknowns instead of filling them with assumptions. Review agent:
`mle-reviewer`.
