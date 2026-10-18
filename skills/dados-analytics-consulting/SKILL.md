---
name: dados-analytics-consulting
description: Analytics consulting end to end — turns a vague business ask into a decision-oriented analytic question, a KPI tree and hypotheses, audits the data before promising anything, sizes the impact of each recommendation, and tells the story for executives (one message per slide, recommendation first). Use when starting an analytics or data science engagement, when a stakeholder asks for "a dashboard", "an analysis" or "a model" without a clear decision behind it, when preparing a readout or steering committee, or when prioritizing an analytics backlog. Also triggers on "consultoria de analytics", "cientista de dados consultor", "árvore de KPIs", "storytelling com dados", "apresentação para diretoria", "priorizar backlog de analytics".
metadata:
  bundle: data-science
  tags: "analytics, consulting, kpi-tree, hypothesis-driven, storytelling, prioritization, stakeholders"
---

# Analytics consulting

The deliverable is a better decision, not a notebook. Every analysis starts from the decision it
changes and ends with a recommendation someone can act on, with its size and its risk.

## When to use
- First weeks of an analytics engagement or a new demand inside it.
- "We need a dashboard / a model / an analysis of X" with no decision attached.
- Preparing a readout, a steering committee or a one-pager for leadership.
- Prioritizing a backlog of analytics requests.

## 1. Frame the question (before touching data)
Ask, in business language:
- Which decision will change with this answer? Who makes it, and when?
- What do they believe today, and what result would make them act differently?
- How is it measured today (metric, source, frequency)? Is there a baseline?
- What is the cost of being wrong in each direction (false positive vs false negative)?
- What is out of scope (segments, channels, periods)?

Write it as one sentence: "Decide <action> for <population> by <date>, based on <metric>; success is
<baseline → target>". If nobody can fill the blanks, the work is discovery, not analysis.

## 2. KPI tree and hypotheses
- Decompose the north-star metric into drivers that add or multiply up
  (e.g. revenue = base × ARPU; base = previous base + gross adds − churn).
- For each driver, list hypotheses ("churn rose because of the price change in segment X") and the
  data that would confirm or kill each one. Kill hypotheses fast; do not boil the ocean.
- Agree definitions (what counts as an active customer, a churner, a conversion) in writing. Most
  "the numbers don't match" fights are definition fights.

## 3. Data audit (before promising)
- Sources, owners, grain, history depth, refresh lag, known breaks (system migrations, definition
  changes).
- Reconcile one headline number with the official report before any deeper work; if it does not
  match, stop and explain why.
- Personal data: minimum needed, pseudonymized, legal basis under LGPD/GDPR, where it is processed.
- Record gaps as risks with an owner, not as footnotes.

## 4. Analysis approach
Pick the simplest method that answers the decision:

| Question | Approach |
|---|---|
| What happened / where | descriptive cuts, cohorts, funnel, decomposition of the change (mix vs rate) |
| Why | driver analysis, segmentation, controlled comparisons |
| Did X cause Y | experiment or quasi-experiment (`dados-experimentation`) |
| Who / how much will | predictive model (`dados-ml-modeling`) |
| What should we do | sizing + prioritization, optimization, uplift targeting |

Always show the counterfactual: compared with what?

## 5. Size and prioritize
- For each recommendation: impact range (pessimistic / expected), effort, confidence, time to value,
  and the owner who would execute it.
- Impact × confidence ÷ effort to rank; show the math, not only the ranking.
- Prefer a quick test that proves value over a big build that promises it.

## 6. Tell the story
- Recommendation first (pyramid principle): answer → three supporting arguments → evidence.
- Situation → complication → resolution for the executive summary.
- One message per slide, written as the slide title ("Churn in prepaid doubled after the price
  change", not "Churn analysis").
- Charts: one idea each, annotated with the takeaway; the `dataviz` skill for the visual rules.
- Separate what is known, what is estimated and what is a hypothesis to test.
- End with decisions requested, next steps, owners and dates proposed (not promised for others).

## 7. Dashboards
Before building one: who opens it, how often, and which action follows each chart? A dashboard
without a decision becomes shelfware. Start with 3–5 metrics with targets and alerts; add drill-down
only where someone acts on it. Document metric definitions next to the chart.

## Pitfalls
- Answering the question asked instead of the decision behind it.
- Averages hiding segments (Simpson's paradox); always cut by the main segments.
- Correlation sold as causation; survivorship bias in cohorts; seasonality mistaken for trend.
- Precision theater: four decimals on an estimate with ±20% uncertainty.
- Delivering without an owner for the action.

## Output template
```
# <Initiative> — analytic brief
Decision · Decision owner · Deadline
Question (one sentence) · Success metric (baseline → target)
KPI tree · Hypotheses (with confirming/killing data)
Data sources and gaps · Definitions agreed
Approach · Risks · Out of scope
Recommendations (impact range, effort, confidence, owner)
Open questions
```
