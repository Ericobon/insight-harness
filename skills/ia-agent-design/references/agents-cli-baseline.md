# Baseline: start every customer agent from agents-cli

Verified against the official docs on 2026-10-12. Re-check `agents-cli --help` and the docs before
quoting a flag: the CLI is young and moves fast.

## Why this baseline

- **Agent Starter Pack (ASP) is in maintenance mode** (critical fixes only, no new templates or
  targets). Its successor is **agents-cli** (`github.com/google/agents-cli`,
  `google.github.io/agents-cli`). New projects start there; ASP projects migrate in minutes
  (`reference/from-agent-starter-pack/`).
- It is Google-maintained, so the customer inherits a known layout after handoff instead of our
  custom skeleton. That is the main argument for a consulting engagement.
- It ships its own skills for coding agents (Claude Code, Codex, Antigravity CLI):
  `google-agents-cli-workflow` (always on), `-adk-code`, `-scaffold`, `-eval`, `-deploy`,
  `-observability`, `-publish`. Our `ia-agent-*` skills sit **on top**: they add the consulting
  layer (business sign-off, gates, guardrails, governance, handoff) and the gaps listed below.
  Do not copy Google's skills into the harness; install them per project with
  `uvx google-agents-cli setup` and refresh with `agents-cli update`.

## Commands that matter

| Step | Command |
|---|---|
| Install CLI + skills | `uvx google-agents-cli setup` |
| Prototype (no infra) | `agents-cli create <name> --prototype` |
| Production scaffold | `agents-cli create <name> -d <agent_runtime\|cloud_run\|gke> --session-type <in_memory\|cloud_sql\|agent_platform_sessions> --cicd-runner <google_cloud_build\|github_actions> --region <region>` |
| Add infra/CI to an existing project | `agents-cli scaffold enhance -d cloud_run` |
| Upgrade template version | `agents-cli scaffold upgrade --dry-run`, then without `--dry-run` |
| Local loop | `agents-cli playground`, `agents-cli run "<message>"` |
| Quality | `agents-cli lint --mypy` |
| Eval | `agents-cli eval run`, `eval compare <baseline> <candidate>`, `eval analyze` |
| Single-project infra | `agents-cli infra single-project` (plans; `--apply` to apply) |
| Multi-env CI/CD | `agents-cli infra cicd --staging-project … --prod-project … [--dev-project …] [--cicd-project …]` (the CLI reference also lists it as `infra setup-cicd`; check `--help`) |
| Deploy | `agents-cli deploy` (`--dry-run`, `--status`, `--list`, `--secrets`, `--min-instances`, `--iap`) |
| Gemini Enterprise | `agents-cli publish gemini-enterprise --registration-type <a2a\|adk>` |

Other create flags worth knowing: `--bq-analytics` (BigQuery Agent Analytics), `--agent-gateway`.

## Generated layout

```
app/agent.py              agent definition (instructions, model, tools)
app/fast_api_app.py       FastAPI server, telemetry, A2A routes
app/app_utils/            services.py (sessions, artifacts), a2a.py
tests/unit/ tests/integration/
tests/eval/datasets/basic-dataset.json   eval cases
tests/eval/eval_config.yaml              metrics
deployment/terraform/{dev,staging,prod}/ variables.tf
.github/workflows/ or .cloudbuild/       pr_checks, staging, deploy-to-prod
agents-cli-manifest.yaml  GEMINI.md  pyproject.toml  uv.lock
```

`GEMINI.md` is the context file coding agents read. In a customer repo, keep it as the single
source and point `AGENTS.md`/`CLAUDE.md` to it (or the reverse), never two diverging copies.

## Choosing the deploy target

| Need | Agent Runtime | Cloud Run | GKE |
|---|---|---|---|
| Least to operate after handoff | best | good | worst |
| Agent Gateway **ingress** (client-to-agent policy) | supported | not listed in the docs | not listed |
| Agent Identity (SPIFFE, per agent) | supported (Preview) | not documented | not documented |
| Custom HTTP surface, IAP, VPC-heavy setups, existing Cloud Run platform | possible | best | yes |
| Customer already runs Kubernetes with a platform team | — | — | best |

Rule of thumb: if central governance (`ia-agent-governance`) is in scope, **Agent Runtime** is the
target that gets identity and gateway first. Pick Cloud Run when the customer's platform is already
Cloud Run and governance is handled at the API/IAP layer. Write the decision in the design doc and
choose **one** target. Code, CI and docs that disagree on the target were a real finding in a past
review.

## Sessions

`in_memory` only for prototypes. `agent_platform_sessions` (managed) on Agent Runtime;
`cloud_sql` when the customer needs data residency or SQL access to sessions. Never SQLite on Cloud
Run: the filesystem is ephemeral and instances do not share it.

## What the baseline does NOT give you (add it on top)

| Gap | Fix | Skill |
|---|---|---|
| PR pipeline runs unit and integration tests but **no eval gate** | add an eval step with a threshold and baseline diff to `pr_checks` | `ia-agent-evaluation` (`references/eval-pipeline.md`) |
| No business sign-off on the dataset | owner review of `tests/eval/datasets/*` as a PR rule (CODEOWNERS) | `ia-agent-evaluation` |
| Model Armor not wired by default; the ADK plugin **skips tool outputs** | plugin for user/model turns, `after_tool_callback` for tool outputs | `ia-agent-guardrails` (`references/model-armor-adk.md`) |
| Prompt-response logging stores **full prompts and responses** in GCS/BigQuery when deployed with Terraform | decide retention and PII policy with the customer; redact, or set the logs bucket per data class | `ia-agent-guardrails`, `consult-handoff` |
| Rollback is not documented | traffic split + previous revision (Cloud Run) or previous version (Agent Runtime), written in the runbook | `consult-handoff`, `infra-sre` |
| Identity and gateway are not on by default | `.agent_engine_config.json` with `identity_type`, gateway setup | `ia-agent-governance` (`references/identity-gateway.md`) |
| Only the Python `adk` template exists (Java/Go/TS/Live are planned) | for other stacks, scaffold Python and keep the stack-specific code as a remote A2A agent | `ia-agent-design` |
| Default region differs per page (`us-east1` for create, `us-west1` in Terraform variables) | set the region explicitly everywhere from `PROJECT.md` | — |

## Extending without forking

agents-cli supports **extensions** (`agents-cli-extension.yaml`, schema `v1alpha1`): override a
subcommand (e.g. `eval.generate`, `deploy`) or add a new one, pinned by SHA. Use this for the
customer's mandatory steps (SBOM upload, compliance report, our eval gate) instead of editing
generated files that `scaffold upgrade` will overwrite. A project-root extension runs without a
trust prompt: review it in any checkout you did not write.
