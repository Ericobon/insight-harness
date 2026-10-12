---
name: consult-discovery
description: Runs discovery with non-technical stakeholders and turns business needs into functional requirements and then into an architecture diagram the customer can read — co-designed with the customer, not delivered ready-made. Use at the start of an engagement or feature, when preparing a discovery workshop, writing requirements from meeting notes, or drawing an architecture for a business audience. Also triggers on "discovery", "levantamento de requisitos", "workshop com cliente", "diagrama para não técnico", "SOW".
metadata:
  bundle: consulting
  tags: "discovery, requirements, stakeholders, architecture-diagram, workshop, sow"
---

# Discovery → Requirements → Architecture

The architecture is drawn **with** the customer. Your job is to translate: business language →
functional requirements → a diagram they recognize as their own.

## When to use
- First weeks of an engagement (after the SOW), or a new feature/agent inside it.
- Turning a meeting transcript into requirements.
- Preparing a diagram or deck for business stakeholders.

## 1. Before the workshop
- Read the SOW: scope, deliverables, advisory vs implementation, dates, success criteria.
- Map stakeholders: business owner (decides), users (feel the pain), SMEs (know the rules), IT/security
  (can say no), data owners.
- Prepare questions, not solutions.

## 2. Workshop questions (business language)
- What decision or task is slow, expensive or error-prone today? Walk me through the last time.
- Who does it, how often, with which systems and documents?
- What does a good outcome look like? How would you measure it in 3 months?
- What must never happen (wrong answer, data leak, action without approval)?
- Which data can the solution see? Who owns it? Any personal or regulated data?
- Who will operate and own this after we leave?

## 3. Requirements
Write them so the business owner can approve each line:
- **Problem statement** (one paragraph) and **success metrics** (baseline → target).
- **Functional requirements** as user stories with acceptance criteria
  ("As a <role>, I want <capability>, so that <outcome>. Done when <observable criteria>").
- **Non-functional:** latency, availability, languages, data residency, compliance, cost ceiling.
- **Out of scope** and **assumptions**, explicitly.
- **Evaluation cases** seeded from the examples they gave (`ia-agent-evaluation`).

## 4. Architecture diagram for a non-technical audience
- One page, left to right: **who** (people/systems) → **what the solution does** (in verbs) → **what
  it uses** (their data and systems) → **result**.
- Use the customer's names for things, not product names; product names go in a technical appendix.
- 5–9 boxes at most; group Google Cloud services into one "platform" box when the audience is business.
- Show trust boundaries and where a human approves.
- Then a second, technical diagram for IT (services, identities, data flows, environments).
- Tooling: the `archify` or `design-anatomy` skills, Mermaid, or the customer's diagram tool.

## 5. Close the loop
- Review requirements and the diagram with the business owner; record decisions and open questions.
- Keep a decision log (date, decision, reason, who approved).
- Feed approved requirements into the design doc (`ia-agent-design`, `dev-spec-driven-ai`).

## Output template
```
# <Initiative> — Discovery summary
Problem · Users · Success metrics (baseline → target)
Functional requirements (stories + acceptance criteria)
Non-functional requirements · Data and access · Risks
Out of scope · Assumptions · Open questions · Decisions
Diagram (business) · Diagram (technical)
```
