---
name: ia-agent-tool-design
description: Designs an agent's action space so it completes more tasks with fewer retries — tool granularity and naming, schema-first narrow inputs, deterministic observations (status, summary, next actions, artifacts), error recovery contracts, context budgeting, ReAct vs function-calling, and benchmarking by completion rate and cost per successful task; with the ADK specifics (function tools from type hints and docstrings, ToolContext, MCPToolset with tool_filter, agent-as-tool, long-running tools). Use when defining or revising an agent's tools, an MCP server's tool surface, or the shape of tool responses, or when an agent loops, picks the wrong tool or gives up. Also triggers on "desenhar tools do agente", "agente escolhe a tool errada", "action space", "tool design", "observação da tool".
license: MIT
metadata:
  bundle: ai-agents
  origin: community
  upstream: "https://github.com/affaan-m/ECC"
  upstream_commit: "76aaa77df6adc5b889e689007bf99b9a4f74af34"
  upstream_skill: agent-harness-construction
  author: https://github.com/affaan-m
  tags: "tool-design, action-space, adk, mcp, function-calling, observations, error-recovery"
---

# Agent tool design

Agent output quality is constrained by four things: action space quality, observation quality,
recovery quality and context budget quality. Most "the model is dumb" problems are tool problems.

## Action space
1. Stable, explicit tool names that say what happens (`get_invoice_status`, not `query`).
2. Schema-first, narrow inputs; enums instead of free text where the domain is closed.
3. Deterministic output shapes.
4. No catch-all tools (`run_sql`, `call_api`) unless isolation is impossible; when unavoidable,
   wrap them read-only with limits.
5. Few tools with non-overlapping semantics. Overlap makes the model guess.

## Granularity
- Micro-tools for high-risk operations (writes, deploys, permissions), each with its own
  authorization and confirmation (`ia-agent-security-hardening`).
- Medium tools for common read/search loops.
- Macro-tools only when round-trip overhead dominates cost or latency.

## Observations
Every tool response carries:
- `status`: success | warning | error
- `summary`: one-line result the model can quote
- `next_actions`: actionable follow-ups when relevant
- `artifacts`: IDs, file paths, record keys

Return the data the next step needs, not the whole record. Truncate large payloads with an explicit
marker and a way to page.

## Error recovery contract
For every error path return a root-cause hint, a safe retry instruction (or "do not retry"), and an
explicit stop condition. Error text never echoes secrets or personal data.

## Context budget
1. System prompt minimal and invariant (cacheable).
2. Large guidance in skills or retrieval loaded on demand.
3. References to files and records instead of inlining long documents.
4. Compact at phase boundaries, not at arbitrary token thresholds.

## Architecture patterns
- ReAct for exploratory tasks with an uncertain path.
- Function calling for structured deterministic flows.
- Hybrid (usual best): plan with reasoning, execute typed tools; fixed paths go to workflow agents
  or plain code (`ia-agent-design`).

## ADK specifics
- Function tools: the signature's type hints and the docstring become the tool schema the model
  sees. Write the docstring for the model: when to use it, what each argument means, what it
  returns. Use `Literal`/`Enum` and Pydantic models for structured arguments.
- Return a `dict` with the observation fields above; ADK passes it back as the function response.
- `ToolContext` for session state, artifacts and auth instead of hidden globals.
- MCP: `MCPToolset` with `tool_filter` to expose only the tools the agent needs; pin server
  versions (`seg-mcp-dependency-review`).
- Agent-as-tool (`AgentTool`) when a specialist's result comes back to the orchestrator; sub-agent
  transfer when the conversation is handed over.
- Long-running work (approvals, batch jobs): long-running function tools or an async job pattern
  with a status tool, never a blocking call that times out.

## Benchmarking
Track completion rate, retries per task, pass@1 and pass@3, tool-selection accuracy, and cost per
successful task. Compare tool-surface changes on the same eval set (`ia-agent-evaluation`,
`dev-eval-driven-dev`).

## Anti-patterns
- Too many tools with overlapping semantics.
- Opaque output with no recovery hints; error-only output without next steps.
- Raw database rows or full API payloads as observations.
- Context overloaded with irrelevant references.
- Validation that exists only in the tool description.

Review agent: `agent-reviewer`.
