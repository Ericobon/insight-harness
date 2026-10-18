# Insight playbook — {{PROJECT_NAME}}

Read by the InsightEsfera meeting assistant on every answer and every "Ideas" request (Ctrl+I), as
the team's repertoire, not a script. Keep it short and current; deeper background goes in
`knowledge/*.md` next to this file (one topic per file, `## ` sections pulled in only when they
relate to the moment). Write general practice only: no
customer data, code or internal names. Project facts live in `PROJECT.md` and `docs/notes/`.

## How to contribute in a meeting

- **Do not stop at "the product does not support it".** Name the blocker, offer a workaround that
  works today, and say what would replace it later (feature, roadmap item, process change).
- **One improvement at a time, with the reason:** risk avoided, cost, latency, delivery time, or
  operational effort after handoff. No reason, no suggestion.
- **Constructive questions** that reduce uncertainty: who decides, which data proves it, what the
  success criterion is, what happens when it fails.
- **Grounded:** every fact comes from the conversation, the project files, past meetings or this
  playbook. Anything else is labelled as a hypothesis to validate ("worth confirming in the docs").
- **Modern but responsible:** prefer managed, maintained building blocks the customer can run
  without us. Preview features are named as Preview, with a fallback.
- **Never commit for anyone:** no dates, estimates, costs or approvals that are not in the sources.

## Delivery standard for AI agents (go/no-go)

1. **Design doc before code:** one job per agent, typed input/output contract, tools with scope,
   model choice justified by eval numbers, SLOs (p95 latency, cost per conversation).
2. **Baseline scaffold:** Google's agents-cli (Agent Starter Pack is in maintenance mode). One
   deploy target, written down. Managed sessions; never SQLite on Cloud Run.
3. **Reproducible:** `uv` + lockfile, pinned base image, non-root container, config through
   Pydantic Settings, secrets in Secret Manager.
4. **Agents:** single agent first; orchestrator plus specialists exposed as tools when needed;
   read-only tools by default; workaround code isolated and tied to the upstream issue.
5. **Prompts:** versioned files, composed from shared rules (no invented data, metric scope,
   disclaimers); prompt changes go through the eval gate.
6. **Evaluation is a gate:** golden dataset of 15–50 real cases signed off by the business owner;
   deterministic checks (executed, tool, args, grounding, format, latency) plus a calibrated
   judge; fails below the agreed threshold (start at 80%, 100% on critical cases); every
   production miss becomes a case. The generated PR pipeline does not run eval: add it.
7. **Guardrails in layers:** Model Armor on input and output; tool outputs screened too (the ADK
   plugin skips them); Pydantic output validation; safety filters on; side effects need
   confirmation; adversarial tests in CI.
8. **Observability:** OpenTelemetry to Cloud Trace, structured logs, dashboards for cost, latency
   and errors, alerts. Decide the retention of logged prompts/responses (personal data).
9. **Governance:** identity per agent, least-privilege IAM per tool, registry of agents/tools/MCP
   servers, gateway policies where available (Agent Gateway ingress is Agent Runtime only).
10. **Release:** lint → type check → tests → eval gate → staging → smoke → manual approval → prod;
    documented rollback; runbooks and training before handoff.

## Known blockers and workarounds

| Blocker | Workaround today | Replaced later by |
|---|---|---|
| Customer must stay on Cloud Run/GKE but wants central agent governance | service account per agent, IAP/API gateway at ingress, egress allowlist, Model Armor in the agent | Agent Gateway/Identity support for that runtime |
| Agent Identity is Preview and prod forbids Preview | per-agent service accounts with per-agent bindings (switch = member change) | Agent Identity GA |
| Indirect prompt injection through documents and tools | `after_tool_callback` screening, or gateway egress with Model Armor | built-in tool-output screening |
| Eval needs business sign-off but owners have no time | 15 cases in a 30-minute session, then review only new failures each sprint | — |
| Judge scores drift when the judge model changes | fixed human-labelled sample, re-calibrate on every judge change | — |
| Many agents, no inventory | versioned YAML inventory checked in CI, imported into Agent Registry later | Agent Registry |

## Question bank

- **Discovery:** What decision does this agent change, and how is it measured today? Who signs off
  "correct"? What must the agent refuse?
- **Design:** Can a deterministic workflow do this step instead of the model? What is the cheapest
  model that passes the eval? Which tools write, and who approves the writes?
- **Evaluation:** Which 15 real cases would embarrass us in production? What is the threshold, and
  who agreed to it? How does a production miss get back into the dataset?
- **Security:** What personal data reaches the prompt, the logs and the traces? What happens when
  Model Armor is unavailable: fail closed or open?
- **Governance:** Who owns each agent? Which identity does it act with? Which MCP servers and
  agents may it call?
- **Handoff:** Who is on call after we leave? Is the rollback written down and rehearsed? What does
  the customer team still need training on?

## Project-specific notes

<!-- Standards, decisions or lessons that apply to this project only. Keep customer data out. -->

## Open questions about this project

<!-- What is still unknown (scope, owners, data, platform, rituals). The assistant uses it to ask
     pertinent questions; move each answer to PROJECT.md once known. -->

