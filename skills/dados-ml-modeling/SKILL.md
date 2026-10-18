---
name: dados-ml-modeling
description: Predictive modeling for business problems, from framing to production — churn, propensity, credit/fraud risk, customer lifetime value, segmentation and demand forecasting. Covers baselines first, leakage-free temporal validation, feature engineering on behavioral and transactional data, imbalanced classes, metrics tied to the business action (lift by decile, precision at capacity, calibration, cost matrix), interpretability (SHAP), fairness and LGPD, batch scoring and monitoring on BigQuery ML or Vertex AI. Use when building, reviewing or explaining a model, choosing metrics, investigating a model that performs well offline but not in production, or planning MLOps. Also triggers on "modelo de churn", "propensão", "previsão de demanda", "segmentação de clientes", "LTV", "feature engineering", "vazamento de dados", "SHAP", "MLOps".
metadata:
  bundle: data-science
  tags: "machine-learning, churn, propensity, forecasting, segmentation, validation, shap, mlops, bigquery-ml, vertex-ai"
---

# Predictive modeling for business

A model is useful when it changes an action at a cost lower than its gain. Frame the action first,
then pick the target, the validation and the metric that mirror that action.

## When to use
- Building or reviewing churn, propensity, risk, LTV, segmentation or forecasting models.
- Choosing metrics and thresholds with the business.
- A model that looked great offline and disappoints in production.
- Planning scoring, monitoring and retraining.

## 1. Frame
- **Action:** who receives what (retention offer, call, credit limit) and how many can be treated
  (capacity). The model ranks; capacity sets the cut.
- **Target:** precise and observable. "Churn" = voluntary cancellation or port-out within 30/60/90
  days after the scoring date; exclude involuntary churn (non-payment) unless that is the action.
- **Unit and timing:** one row per customer per snapshot date; features only from before the
  snapshot, label only from after it (observation window → gap → performance window).
- **Baseline:** current rule or a single strong heuristic (e.g. tenure + recent complaints). The
  model must beat it on the business metric, not only on AUC.
- **Uplift vs propensity:** if the action itself changes behavior (retention offers), "likely to
  churn" is not "likely to be saved". Consider uplift modeling with a randomized holdout
  (`dados-experimentation`).

## 2. Data and features
- Behavioral aggregates over several windows (7/30/90 days): usage, recharges or payments, trend
  and volatility, recency/frequency/value, contact-center and complaint events, plan changes,
  device age, network quality experienced, billing issues.
- Ratios and deltas (last 30 vs previous 60) are usually stronger than raw levels.
- Categorical high cardinality: target encoding computed inside the training folds only.
- Missing values carry signal; add indicators rather than silently imputing.
- Keep a feature dictionary: definition, source, window, owner.

## 3. Validation without leakage
- **Out-of-time** split: train on older snapshots, validate and test on later ones. Random splits
  overstate performance whenever behavior drifts.
- Group by customer so the same customer is not in train and test.
- Leakage smells: a feature that is near-perfect, anything computed after the snapshot, fields
  updated by the outcome process (cancellation reason, retention flag), post-event joins.
- Tune on validation, report once on test. Keep the test period untouched.

## 4. Models
- Start with logistic regression (benchmark and explainable) and gradient boosting (LightGBM,
  XGBoost, CatBoost) on tabular data. Deep learning rarely wins on tabular business data.
- Imbalance: prefer class weights and threshold choice over naive resampling; never resample the
  test set.
- Forecasting: seasonal naive and ETS/ARIMA baselines, then gradient boosting with calendar,
  holiday and promotion features; hierarchical reconciliation when totals must add up. Evaluate
  with rolling-origin backtests (MAPE/WAPE, bias), not a single split.
- Segmentation: start from business questions; k-means/GMM on scaled RFM-style features, choose k
  by stability and interpretability, name segments with the business.

## 5. Metrics that match the action
| Situation | Metric |
|---|---|
| Ranking for a campaign with limited capacity | lift and capture rate by decile, precision/recall at capacity |
| Probabilities used in money decisions | calibration (reliability curve, Brier), then expected value |
| Asymmetric costs | cost matrix → threshold that maximizes expected profit |
| Overall discrimination, model comparison | ROC-AUC, PR-AUC (better under heavy imbalance) |
| Forecast | WAPE, bias, coverage of prediction intervals |
Translate into money: (customers treated × precision × save rate × margin) − treatment cost.

## 6. Explain, check fairness, respect privacy
- Global: permutation importance, SHAP summary. Local: SHAP for individual decisions and for the
  reason codes the front line sees.
- Check performance and treatment rates by relevant groups (region, age band, plan type); avoid
  proxies for protected attributes where decisions affect people.
- LGPD/GDPR: legal basis, purpose limitation, data minimization, pseudonymized training data, the
  right to explanation when a decision has significant effect.

## 7. Production and monitoring
- Batch scoring is the default for customer-base models: BigQuery ML for in-warehouse models and
  simple pipelines; Vertex AI (now Gemini Enterprise Agent Platform) pipelines, model registry and
  batch prediction for custom models. Score into a table the campaign tools read.
- Version data snapshot, code, features and model together; record the training window.
- Monitor input drift (PSI per key feature), score distribution, and realized performance once
  labels mature; alert on drops, retrain on schedule or on trigger.
- Keep a randomized holdout in every campaign so the model's value can be proven over time.

## Review checklist
- [ ] Action, capacity and target defined with the business
- [ ] Baseline beaten on the business metric
- [ ] Out-of-time validation; leakage check done
- [ ] Threshold chosen from cost/capacity, calibration checked
- [ ] SHAP reasons make sense to domain experts
- [ ] Fairness and LGPD reviewed
- [ ] Scoring, monitoring, retraining and holdout planned
