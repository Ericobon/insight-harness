---
name: ia-agent-design
description: Designs and implements production AI agents on Google Cloud with ADK, Gemini and Gemini Enterprise Agent Platform (formerly Vertex AI) — multi-agent topology, model routing (Flash vs Pro), agent-as-microservice contracts, least-privilege MCP/tools, A2A, sessions and memory, deploy on Agent Runtime or Cloud Run, scaffolded with Google's agents-cli (successor of Agent Starter Pack). Use when designing, building or reviewing an agent or multi-agent system, choosing models, defining tools/MCP servers, or writing an agent design doc. Also triggers on "desenhar agente", "arquitetura multi-agente", "ADK", "A2A", "roteamento de modelo", "agents-cli", "agent starter pack".
metadata:
  bundle: ai-agents
  tags: "adk, gemini, agents, multi-agent, a2a, mcp, cloud-run, agent-runtime"
---

# Agent Design (ADK + Google Cloud)

Production agents that the customer can run after the engagement ends. **Prefer Google's managed,
maintained building blocks over custom code**: every custom piece is something the customer has to
own after handoff.

> Values come from `PROJECT.md`: `<GCP_PROJECT>`, `<REGION>`, deploy target, models allowed by the customer.
> Product names change often: confirm against the current docs (`docs.cloud.google.com/gemini-enterprise-agent-platform`, `adk.dev`) before quoting them to a customer.

## 0. Baseline: agents-cli, then our layer on top
Scaffold with **agents-cli** (`uvx google-agents-cli setup`, `agents-cli create`). Agent Starter Pack
is in maintenance mode. The generated project already brings ADK, FastAPI, Terraform per
environment, CI/CD, eval and tracing, and the customer inherits a Google-maintained layout. This
skill adds what the baseline leaves out: the design doc, business sign-off, the eval gate,
tool-output guardrails, identity/gateway, rollback and handoff. Commands, layout, deploy-target
choice and the list of gaps: `references/agents-cli-baseline.md`.

## When to use
- Starting an agent or multi-agent system from requirements (after `consult-discovery`).
- Choosing models, tools, MCP servers, memory or deploy target.
- Reviewing an agent design doc or an agent PR.

## 1. Start with the design doc, not the code
One page per agent, written before implementation (see `dev-spec-driven-ai`):
- **Job:** one responsibility, in a sentence the business owner agrees with.
- **Contract:** input schema, output schema (Pydantic), error shape. The agent is a microservice.
- **Tools:** each tool with scope and permission (read-only by default).
- **Model:** which model and why (latency/cost/quality budget).
- **Eval:** the golden dataset and gates that prove it works (`ia-agent-evaluation`).
- **Guardrails:** input/output controls (`ia-agent-guardrails`).
- **SLOs:** p95 latency, cost per conversation, success rate.

## 2. Topology
- **Single agent first.** Split only when a responsibility, tool set or model choice clearly differs.
- **Orchestrator + specialists:** a coordinator plans and delegates; specialists are exposed as tools
  (agent-as-a-tool) or as sub-agents. Keep the orchestrator thin.
- **Workflow agents** (sequential, parallel, loop) when the path is deterministic; LLM routing only
  where judgment is needed. Deterministic beats probabilistic when both work.
- **Remote agents over A2A** when another team or system owns the agent. Isolate any compatibility
  workaround in one module, tied to the ADK version and upstream issue.
- **Shared logic in one core package**; each deployment is a thin wrapper.

## 3. Model routing
- **Flash-class model** for routing, classification, extraction and short tool-calling turns.
- **Pro-class model** only for deep reasoning steps (planning, synthesis over many sources).
- Measure before deciding: run the eval set on both and compare quality, p95 latency and cost.
- Make the model a config value per agent, never a constant in code.

## 4. Tools and MCP
- **Least privilege:** read-only by default (e.g. ADK BigQuery toolset with writes blocked, a
  service account with `roles/bigquery.dataViewer` + `jobUser` only on the needed datasets).
- **Narrow tools beat generic ones:** `get_order_status(order_id)` instead of `run_sql(query)`.
- Typed arguments with descriptions and examples; validate them before execution.
- Tool outputs are untrusted input (indirect prompt injection): screen them too.
- Prefer pre-built toolsets/MCP servers maintained by Google or the vendor before writing one.

## 5. State and memory
- Managed, persistent sessions (Agent Platform Sessions or a database-backed session service) so
  conversations survive restarts and multiple instances.
- Long-term memory (Memory Bank) only when the use case needs continuity across sessions; document
  what is stored and its retention (personal data).

## 6. Prompts
- Versioned files, composed from shared rules (no invented data, scope of every metric, disclaimers).
- Grounding required for factual answers: retrieved data or tool results, cited.
- Changes to prompts go through the eval gate like code.

## 7. Deploy and operate
- **One deploy target, documented:** Agent Runtime (managed) or Cloud Run (FastAPI + ADK; see
  `infra-cloud-run-deploy`, `dev-fastapi`). Governance in scope (Agent Gateway ingress, Agent
  Identity) points to Agent Runtime: see the decision table in `references/agents-cli-baseline.md`.
- Docker multi-stage, non-root, base image pinned; `uv` + lockfile; config via Pydantic Settings;
  secrets in Secret Manager.
- OpenTelemetry → Cloud Trace (GenAI conventions), structured logs, dashboards for cost, latency and
  errors (`infra-monitoring`, `infra-sre`).
- Release with traffic splitting and a documented rollback; eval gate before promotion.

## Review checklist
- [ ] Design doc exists and the business owner signed off the job and the success criteria.
- [ ] Each agent has typed input/output contracts.
- [ ] Model choice justified with eval numbers (quality, p95, cost).
- [ ] Tools least-privilege, typed, narrow; tool outputs screened.
- [ ] Managed sessions; memory only if needed and documented.
- [ ] Eval gate and guardrails in place before production.
- [ ] Managed Google component chosen wherever one exists; custom code justified.
- [ ] Every gap or Preview dependency has an interim pattern and the feature that will replace it.
