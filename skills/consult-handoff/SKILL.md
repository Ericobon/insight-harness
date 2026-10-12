---
name: consult-handoff
description: Prepares the end-of-engagement handoff so the customer team can run the solution in production without the consultants — documentation, runbooks, training, operational readiness review, ownership transfer. Use in the last weeks of an engagement, when writing runbooks or operator docs, planning knowledge transfer, or checking production readiness. Also triggers on "handoff", "passagem para o cliente", "runbook", "treinamento do time", "fim de engajamento".
metadata:
  bundle: consulting
  tags: "handoff, runbook, training, production-readiness, documentation, ownership"
---

# Engagement Handoff

The engagement ends with something production-ready and a team that can own it. Plan the handoff
from week one: every custom component you add is one more thing to hand over.

## When to use
- Planning the engagement (reserve the last 2–3 weeks for handoff).
- Writing operator documentation or runbooks.
- Go/no-go and the final readiness review.

## Deliverables
1. **Architecture docs** — business and technical diagrams, design docs, decision log (why each choice).
2. **Runbooks** — deploy, rollback, rotate secrets, scale, update the model/prompt, add an eval case,
   respond to the top 5 alerts. Each one tested by someone from the customer team.
3. **Operations** — dashboards, alerts with owners, SLOs, on-call/escalation path, cost budget and alerts.
4. **Evaluation assets** — golden dataset, how to extend it, how to read eval reports, thresholds and
   who approves changing them (`ia-agent-evaluation`).
5. **Security** — IAM map, identities, guardrail configuration, data classification, open risks
   (`ia-agent-guardrails`, `ia-agent-governance`).
6. **Code and pipelines** — repo layout, how to run locally, CI/CD stages, environments, release process.
7. **Backlog** — known limitations, next improvements, technical debt, with priority.

## Knowledge transfer
- Pair the customer engineers on real changes during the engagement, not only at the end.
- Shadow → reverse-shadow: they deploy, roll back and add an eval case while you watch.
- Recorded walkthroughs of the architecture and the runbooks.
- Training adapted to the audience: operators, developers, business owners (how to read quality metrics).

## Readiness review (go/no-go)
- [ ] Eval gate green at the agreed threshold; adversarial suite green.
- [ ] Dashboards, alerts and on-call owners in place; tested rollback.
- [ ] Secrets in Secret Manager; least-privilege IAM; no personal credentials.
- [ ] Customer team executed deploy, rollback and an eval update on their own.
- [ ] Docs reviewed by the customer; open risks accepted in writing.
- [ ] Ownership transferred: repo, pipelines, projects, billing, alerts.

## Writing style
- Plain, specific, task-oriented. Commands that can be copied. No consultant jargon.
- Written for the person on call at 3 a.m. who did not attend any meeting.
