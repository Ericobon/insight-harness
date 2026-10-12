---
name: ia-agent-guardrails
description: Layered guardrails for AI agents on Google Cloud — input screening for prompt injection, jailbreak and personal data (Model Armor, DLP), screening of tool and retrieval outputs (indirect injection), strict output validation with Pydantic schemas, Gemini safety filters, and automated adversarial tests in CI. Use when securing an agent, adding input/output validation, handling PII, or preparing a security review of an agent. Also triggers on "guardrails", "prompt injection", "Model Armor", "dados pessoais no agente", "red team de agente".
metadata:
  bundle: ai-agents
  tags: "guardrails, prompt-injection, model-armor, dlp, pii, pydantic, safety, red-team"
---

# Agent Guardrails (defense in layers)

No single control stops prompt injection. Stack cheap, independent layers so one miss is caught by
the next.

## When to use
- Building or reviewing any agent that takes user input or reads external content.
- The agent touches personal data, writes to systems, or answers customers directly.
- Before a security review or go-live (with `seg-security-review` and the `security-sentinel` agent).

## Layers
```
user input ─► [1 input screen] ─► model ◄─► tools ─► [2 tool-output screen]
                                    │
                                    ▼
                            [3 output validation] ─► [4 safety filters] ─► user
                 [5 least privilege + human approval for side effects]
                 [6 adversarial tests in CI]
```

1. **Input screen** — Model Armor templates for prompt injection/jailbreak, harmful content and
   sensitive data (DLP) before the prompt reaches the model. In ADK, use the Model Armor plugin
   (model callbacks) instead of hand-written checks. Redact or reject personal data that the use case
   does not need. Code, options and limits: `references/model-armor-adk.md`.
2. **Tool and retrieval outputs** — documents, web pages, emails and API responses can carry
   instructions (indirect injection). Screen them too, not only the user turn; never let retrieved
   text change tool permissions. The ADK Model Armor plugin **skips tool outputs**: screen them in an
   `after_tool_callback` or at Agent Gateway egress (`references/model-armor-adk.md`).
3. **Output validation** — the agent returns a Pydantic model; anything that does not parse is
   rejected and retried or answered with a safe fallback. Check that numbers come from tool results
   (grounding).
4. **Safety filters** — keep Gemini safety settings on; tune thresholds per use case, documented.
5. **Least privilege** — read-only tools by default; side effects (send, write, pay, delete) need an
   explicit confirmation step or human approval. Per-agent identity and policy where governance
   exists (`ia-agent-governance`).
6. **Adversarial tests in CI** — a versioned set of attacks (direct/indirect injection, jailbreaks,
   PII extraction, out-of-scope requests, tool abuse) run in the same gate as the eval
   (`ia-agent-evaluation`). New attacks found in production become test cases.

## Logging and privacy
- No personal data in logs or traces; log the guardrail verdict and reason, not the raw content.
- agents-cli deployments made with Terraform log **full prompts and responses** to GCS/BigQuery
  (traces carry no content by default). Agree on retention and redaction with the customer before
  go-live.
- Keep an audit trail of blocked requests for the security team.

## Checklist
- [ ] Input screened (Model Armor/DLP) before the model.
- [ ] Tool and retrieval outputs screened.
- [ ] Output parsed into a schema; fallback on failure; grounding check.
- [ ] Safety filters on, thresholds documented.
- [ ] Side effects gated by confirmation/approval; tools least-privilege.
- [ ] Adversarial suite runs in CI and blocks on regression.
- [ ] No PII in logs/traces.
