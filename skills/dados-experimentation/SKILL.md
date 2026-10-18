---
name: dados-experimentation
description: Experimentation and causal inference for business decisions — A/B test design (hypothesis, randomization unit, primary and guardrail metrics, minimum detectable effect, power and duration), analysis with variance reduction (CUPED), ratio metrics and multiple testing, common traps (peeking, sample ratio mismatch, novelty, interference), campaign incrementality with holdouts and uplift modeling, and quasi-experiments when randomization is impossible (difference-in-differences, synthetic control, propensity matching, regression discontinuity, interrupted time series). Use when designing or reading a test, measuring a campaign, price change or product launch, or when someone claims "X caused Y". Also triggers on "teste A/B", "grupo de controle", "incrementalidade", "inferência causal", "diff-in-diff", "uplift", "tamanho de amostra", "significância".
metadata:
  bundle: data-science
  tags: "ab-testing, experimentation, causal-inference, uplift, cuped, power-analysis, diff-in-diff, holdout"
---

# Experimentation and causal inference

The question is always "compared with what?". Randomize when you can; when you cannot, say which
assumption replaces randomization and test it as far as the data allows.

## When to use
- Designing or reviewing an A/B test, a campaign with control group, a price or product change.
- Measuring the incremental effect of a campaign or a model-driven action.
- A causal claim based on observational data.

## 1. Design the test
- **Hypothesis:** "Offering <treatment> to <population> increases <metric> by at least <MDE>".
- **Unit of randomization:** customer, account, household, store or region. Randomize at the level
  where interference stops (shared plans, households, sales territories).
- **Primary metric:** one, tied to the decision. **Guardrails:** metrics that must not get worse
  (margin, complaints, churn, network load).
- **MDE and power:** smallest effect worth acting on; 80% power, 5% significance as defaults.
  For a proportion: n per arm ≈ 16 · p(1−p) / MDE² (absolute MDE). Check that the duration covers
  full weekly cycles and enough time for the metric to mature (churn needs weeks).
- **Pre-register:** metrics, duration, analysis method and decision rule, written before launch.

## 2. Run it safely
- Check sample ratio mismatch (chi-square on arm sizes) daily; SRM means broken assignment, not a
  result.
- No peeking with fixed-horizon tests; if the business needs early stops, use sequential or always-
  valid methods decided upfront.
- Watch for novelty and learning effects; look at the effect over time, not only the total.
- Keep exposure logging: who was assigned, who was actually treated (intention-to-treat vs
  treatment-on-treated).

## 3. Analyze
- Difference in means with confidence intervals; t-test or bootstrap. Report the effect size and
  interval, not only the p-value.
- **CUPED:** adjust with the pre-period value of the metric to cut variance (often 20–50%), so the
  same test needs fewer customers or less time.
- Ratio metrics (ARPU, revenue per session): delta method or bootstrap, at the randomization unit.
- Many metrics or segments: control false discoveries (Benjamini–Hochberg); treat segment findings
  as hypotheses for the next test.
- Practical significance: does the lower bound of the interval still pay for the treatment?

## 4. Campaign incrementality and uplift
- Every campaign keeps a randomized holdout (5–10%) that receives nothing; incremental effect =
  treated − holdout. Without it, model-targeted campaigns take credit for customers who would have
  stayed or bought anyway.
- **Uplift modeling** (two-model / T-learner, transformed outcome, causal forests) ranks customers
  by the expected change caused by the action. Segments: persuadables (treat), sure things and lost
  causes (do not spend), sleeping dogs (treatment backfires: exclude). Evaluate with Qini/uplift
  curves on a randomized dataset.

## 5. When you cannot randomize
| Method | Use when | Key assumption to defend |
|---|---|---|
| Difference-in-differences | a change hits one group/region and not another | parallel pre-trends (plot them) |
| Synthetic control | one treated unit (a city, a state) and many potential controls | the weighted combination tracks the pre-period well |
| Propensity score matching / weighting | treatment chosen by observable criteria | no unobserved confounders; check overlap and balance |
| Regression discontinuity | treatment assigned by a cutoff on a score | no manipulation around the cutoff |
| Interrupted time series | a clear intervention date, long history | no other change at the same time; seasonality modeled |
Always run placebo tests (fake dates, fake treated units) and say how sensitive the result is.

## Pitfalls
- Declaring victory on a guardrail-blind primary metric.
- Randomizing customers when the treatment spills over to others (shared family plans, sales reps).
- Comparing campaign responders with non-responders (self-selection).
- Stopping when the p-value first dips below 0.05.
- Reporting a lift from a segment found after the fact as if it were pre-registered.

## Output template
```
# <Test> — plan / readout
Hypothesis · Population · Unit · Arms and allocation
Primary metric · Guardrails · MDE · Power · Duration
Decision rule (written before launch)
Results: effect (CI), guardrails, SRM check, effect over time
Recommendation · Caveats · Next test
```
