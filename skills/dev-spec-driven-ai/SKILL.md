---
name: dev-spec-driven-ai
description: Spec-driven development with AI coding assistants (Claude Code, Codex, Cursor, Antigravity) — write the spec before the code, per-project rules and context files, reusable skills, and clear review criteria for AI-generated code (what is critical and needs deep human review vs what can be generated with light review), while keeping the developer in control and not dependent on the AI. Use when starting a feature with an AI assistant, setting up rules/context files for a repo, defining code review policy for AI-generated code, or proposing team process for AI-assisted development. Also triggers on "spec-driven", "desenvolvimento com IA", "revisão de código gerado por IA", "regras do Cursor", "AGENTS.md".
metadata:
  bundle: core
  tags: "spec-driven, ai-assisted-development, code-review, rules, context, harness"
---

# Spec-Driven, AI-Assisted Development

The AI writes faster than anyone can review. The spec and the review criteria are what keep quality
and ownership with the developer.

## When to use
- Starting a feature or service with an AI assistant.
- Setting up rules/context for a repository (AGENTS.md, CLAUDE.md, Cursor rules, skills).
- Defining how the team reviews AI-generated code.

## 1. Spec first
Before asking for code, write (or have the AI draft and then edit yourself) a short spec:
- Goal and non-goals; inputs/outputs and contracts (types, schemas, API shapes).
- Acceptance criteria as tests or examples; edge cases; error behavior.
- Constraints: performance, security, dependencies allowed, files that must not change.
Then: plan → small steps → tests first where possible → implement → review against the spec.

## 2. Rules and context per project
- One constitution file read by every assistant (AGENTS.md; CLAUDE.md imports it). Keep it short:
  invariants, commands, layout, what not to touch.
- Reusable procedures as skills (one SKILL.md per workflow), loaded on demand.
- Guard hooks for destructive commands; secrets never in context.
- Follow the customer's process when it differs: their rules win (including AI disclosure policies).

## 3. Review criteria for AI-generated code
| Risk tier | Examples | Review |
|---|---|---|
| **Critical** | auth/authz, IAM, secrets, payments, data deletion, migrations, prompt/guardrail changes, concurrency, anything touching personal data | line-by-line human review, tests written or checked by a human, second reviewer |
| **Standard** | business logic, API handlers, tool implementations | human review of design and tests; read every diff |
| **Low** | boilerplate, test scaffolding, docs, formatting, mechanical refactors | skim + CI green |

Always: the author can explain every line they submit; no unexplained dependencies; tests fail
without the change; no dead code or speculative abstractions.

## 4. Avoid dependence on the AI
- Write the spec and the tests yourself for critical paths.
- Periodically solve a problem without the assistant, and debug by reading code and traces first.
- Ask the AI for alternatives and trade-offs, then decide; never accept the first answer on design.
- Keep changes small enough to review in one sitting.

## 5. Contributing process improvements
When the team experiments with harnesses, skills or review criteria, bring data: time to merge,
defects found in review vs production, rework rate — before and after the change.
