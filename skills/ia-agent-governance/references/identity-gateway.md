# Agent Identity and Agent Gateway in practice

Verified against `docs.cloud.google.com` (IAM "Create and deploy an agent with Agent CLI and Agent
Identity", "Agent Gateway overview", "Integrate Model Armor with Agent Gateway") on 2026-10-12.
**Agent Identity is Preview** (Pre-GA terms). The overview page does not state Agent Gateway's
launch stage. Check both before you commit them in a customer roadmap, and say "Preview" out loud
in the meeting.

## Agent Identity

- Each deployed agent gets a **SPIFFE identity**. Its credentials are bound to the runtime with
  mTLS and protected by Context-Aware Access by default, so they cannot be reused outside it.
- Principal format, used in IAM bindings:
  `principal://agents.global.org-ORG_ID.system.id.goog/resources/aiplatform/projects/PROJECT_NUMBER/locations/REGION/reasoningEngines/ENGINE_ID`
- APIs: `agentidentity.googleapis.com`, `aiplatform.googleapis.com`, `agentregistry.googleapis.com`,
  `apphub.googleapis.com`. Deployer role: `roles/aiplatform.user`.
- Turn it on for an Agent Runtime deployment:

```bash
echo '{ "identity_type": "AGENT_IDENTITY" }' > <agent_dir>/.agent_engine_config.json
uv export --no-emit-workspace --no-hashes --format requirements.txt --output-file <agent_dir>/requirements.txt
uv run adk deploy agent_engine <agent_dir> --project=PROJECT_ID --region=REGION
```

- Then grant the agent principal only what its tools need:

```bash
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="principal://agents.global.org-ORG_ID.system.id.goog/resources/aiplatform/projects/PROJECT_NUMBER/locations/REGION/reasoningEngines/ENGINE_ID" \
  --role="roles/bigquery.dataViewer"
```

  The doc gives the principal format but no grant example. The command above is the standard IAM
  pattern; validate it on a sandbox project first. Prefer dataset-level bindings over
  project-level ones.
- The engine ID only exists after the first deploy. In Terraform, deploy first and bind in a second
  apply, or read the ID from the deployment output in CI.

## Agent Gateway

| Mode | Governs | Runtimes |
|---|---|---|
| Client-to-Agent (ingress) | who can call the agent, policies on requests/responses | Agent Runtime only |
| Agent-to-Anywhere (egress) | calls from the agent to MCP servers, tools, other agents, external LLMs/APIs | Agent Runtime, Gemini Enterprise |

- **Default deny:** no connection passes without an explicit IAM policy.
- Egress destinations are checked against **Agent Registry**. A destination that is not registered
  needs an explicit IAM access policy on its URL. So registering MCP servers and remote agents is
  not paperwork: it is what lets the traffic through.
- Policies: IAM Unified Access Policies and Principal Access Boundary on the agent identity, Model
  Armor, Semantic Governance (natural-language constraints; **not combinable with Model Armor on
  the same ingress gateway**), custom authorization via Service Extensions.
- Protocols: MCP, REST and gRPC with translation, mTLS.
- Limits: up to 5,000 registered resources per gateway. Private CA `trustConfig` PEM rotation is
  manual (put it in the runbook with a calendar reminder).
- Telemetry goes to Agent Observability, Cloud Logging and Cloud Trace.

Setup order (from the docs' structure): plan per runtime → set up the gateway (optionally VPC) →
authorization and delegation → route Agent Runtime / Gemini Enterprise traffic through it →
monitor. Pages: `gemini-enterprise-agent-platform/govern/gateways/{agent-gateway-overview,
set-up-agent-gateway, delegate-authorization}`.

## Design consequences

1. **Target choice drives governance.** If the customer wants gateway ingress and agent identity,
   the agents run on Agent Runtime. A Cloud Run fleet needs a different control point (IAP or API
   gateway at ingress, service account per service, VPC-SC). Say this during discovery, not after
   the build.
2. **Identity per agent, never shared.** One service account for "all agents" makes the audit trail
   useless. With Agent Identity this comes by default. Without it, create one service account per
   agent in Terraform.
3. **Registry first, then calls.** Onboarding a tool or MCP server = registry entry + IAM policy +
   owner. That is the agent version of "API catalog before traffic".
4. **Guardrails at two levels:** gateway (central, uniform, covers egress tool traffic) and in-agent
   (plugin/callbacks, agent-specific). The gateway does not replace output validation with Pydantic.

## Working around the gaps (when the product does not fit yet)

| Blocker | Interim pattern |
|---|---|
| Customer must stay on Cloud Run/GKE | service account per agent + IAP or API gateway at ingress + egress allowlist (VPC firewall / Secure Web Proxy) + Model Armor in-agent (plugin + tool callback) |
| Agent Identity Preview not allowed in prod | ship with per-agent service accounts now; keep the IAM bindings per agent so the switch to the agent principal is a member change, not a redesign |
| Semantic Governance and Model Armor both wanted on ingress | Model Armor at the gateway, the semantic rule as an in-agent `before_model_callback` or an egress-side policy |
| Many agents, no registry yet | a versioned YAML inventory (agent, owner, tools, data classes, env) in the platform repo, checked in CI; import it into Agent Registry when enabled |
| Streaming answers need screening and the agent is not ADK | screen the final text before release, or buffer per sentence; document the latency cost |

Mark each interim pattern in the design doc with the product feature that would replace it, so the
roadmap shows when to remove it.
