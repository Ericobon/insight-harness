---
name: ia-agent-governance
description: Central governance for many AI agents across an organization on Google Cloud — Agent Registry (catalog of agents, tools and MCP servers), Agent Identity (one identity per agent), Agent Gateway (policy and traffic control between agents, tools and external systems, with Model Armor), IAM per tool, observability and audit, A2A and MCP under central control. Apigee-for-APIs as the reference model. Use when a customer has scattered agents without control, when designing an agent platform, or when explaining agent governance. Also triggers on "governança de agentes", "Agent Gateway", "Agent Identity", "agent registry", "agentes espalhados".
metadata:
  bundle: ai-agents
  tags: "governance, agent-gateway, agent-identity, agent-registry, a2a, mcp, iam, audit"
---

# Agent Governance at Scale

Same reasoning that was applied to APIs (one gateway, one catalog, identity, policies, analytics —
the Apigee model), now applied to agents.

> Product names and capabilities are recent and moving. Before quoting them to a customer, confirm
> in the current docs (`docs.cloud.google.com/gemini-enterprise-agent-platform`). Mark anything you
> have not tried hands-on as such.

## When to use
- Discovery shows many agents built by different teams, with no inventory or shared controls.
- Designing the platform layer that new agents will run on.
- A security/compliance team asks "which agent did what, with which permission?".

## Typical problem statement
- No inventory: nobody knows how many agents exist, who owns them, which tools/data they reach.
- Shared or personal credentials; no per-agent identity, so no audit trail.
- Every team reimplements safety checks, logging and rate limits.
- Agents call each other and external MCP servers with no policy in between.

## Building blocks (Gemini Enterprise Agent Platform)
| Need | Component | API-world analogy |
|---|---|---|
| Inventory and discovery | **Agent Registry** — catalog of agents, tools and MCP servers | API catalog / developer portal |
| Who is acting | **Agent Identity** — a managed, unique identity per agent | API keys / OAuth client per app |
| Policy at the boundary | **Agent Gateway** — entry/exit point for agent traffic; checks the agent identity against per-tool IAM policy, enforces runtime policies, integrates Model Armor | API gateway (Apigee) |
| Content safety | **Model Armor** | WAF / threat protection |
| Visibility | Cloud Trace / Logging / Monitoring, unified trace viewer | API analytics |

Hands-on details (SPIFFE principal, `.agent_engine_config.json`, gateway modes and limits) and
interim patterns for when the product does not fit yet: `references/identity-gateway.md`.

## Design steps
1. **Inventory:** register every agent, owner, purpose, tools, data classes, environment.
2. **Identity:** one identity per agent; no shared service accounts; no user credentials in agents.
3. **Authorization:** per-tool IAM, least privilege, read-only by default; deny by default for
   agent-to-agent calls not explicitly allowed.
4. **Gateway:** route agent ↔ tool/MCP/A2A/external traffic through the gateway; attach Model Armor
   and runtime policies (allowed destinations, quotas, data rules).
5. **Observability and audit:** traces with agent identity on every span; dashboards per agent for
   cost, latency, errors, blocked requests; retention aligned with compliance.
6. **Lifecycle:** onboarding checklist for a new agent (design doc, eval gate, guardrails, owner,
   registry entry), versioning, and decommissioning.

## A2A and MCP under central governance
- **MCP** connects an agent to tools/data; **A2A** connects agents to agents. Both are traffic the
  gateway should see and authorize.
- Register MCP servers and remote agents in the registry before they can be called.
- Treat responses from other agents and MCP servers as untrusted input (`ia-agent-guardrails`).

## Deliverables for the customer
- Current-state map (agents, owners, tools, data, risks).
- Target architecture diagram (registry, identity, gateway, observability) in plain language
  (`consult-discovery`).
- Policy set and onboarding checklist for new agents.
- Phased roadmap: inventory → identity → gateway → full policy and audit.
