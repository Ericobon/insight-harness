---
name: ia-agent-security-hardening
description: Hardens the code boundaries where an AI agent turns untrusted data (model output, retrieved documents, tool results, memory, messages from other agents) into filesystem, network, credential or tool side effects — trust-boundary map, identifier/URL/env validation, filesystem containment, temp files and secrets, bounded tool output, and a verification gate run through the real entry point. Use when building or reviewing an agent runtime, ADK tools, MCP server, tool gateway, memory service or multi-tenant agent, or before an agent gets write access to anything. Complements ia-agent-guardrails (content screening such as Model Armor); this skill covers the deterministic code around the tools. Also triggers on "endurecer agente", "segurança das tools", "agent security hardening", "tool com escrita", "path traversal no agente".
license: MIT
metadata:
  bundle: ai-agents
  origin: community
  upstream: "https://github.com/affaan-m/ECC"
  upstream_commit: "76aaa77df6adc5b889e689007bf99b9a4f74af34"
  upstream_skill: agent-security-hardening
  author: https://github.com/affaan-m
  tags: "agent-security, tools, mcp, adk, trust-boundaries, secrets, filesystem, ssrf"
---

# Agent security hardening

Harden the boundaries where an agent turns untrusted data into filesystem, network, memory, or tool
actions. Produce concrete controls and tests for the framework being reviewed; a checklist without
enforcement evidence is incomplete.

## Important
- Treat model output, retrieved content, tool output, memory, and cross-agent messages as untrusted
  input.
- Default external integrations to read-only and grant each write capability separately.
- Validate at the action boundary even when an upstream prompt or schema already validated the
  value.
- Fail closed before a side effect when identity, destination, ownership, or containment cannot be
  proven.
- Before a delete, publish, credential rotation, or other irreversible action, the real tool entry
  point must authorize the authenticated principal for that exact operation and resource scope,
  then require explicit confirmation or a valid scoped pre-approval. Missing or invalid evidence
  blocks the action.
- Use hard bounds defined by the requirement or verified from deployment configuration. When neither
  defines a value, mark it as a required decision and test that an unbounded configuration is
  rejected; do not invent a plausible value.

## When to activate
- Building an agent, ADK tool set, MCP server, tool gateway, memory service or A2A integration.
- Reviewing code that maps model output into commands, paths, URLs, credentials, or API mutations.
- Isolating tenants, projects, sessions, or workspaces in a long-running agent process.
- Hardening temporary files, logs, tool responses, or external-content ingestion.

## Hardening workflow

### 1. Map trust boundaries
List every boundary as `source -> parser -> validator -> side effect`, including user input, model
output, retrieved documents, memory, environment variables, tool results and messages from other
agents. For each side effect record: the identity and scope authorizing it; the validator that runs
immediately before it; the maximum input and output size; the audit evidence produced; the recovery
path if the operation is interrupted. Done when every write, command, network mutation and
credential use has one named authorization boundary.

### 2. Validate identifiers, environment values and URLs
Allowlist identifiers that become filenames, keys, selectors or command arguments:

```python
import re

SAFE_ID = re.compile(r"^[A-Za-z0-9_][A-Za-z0-9_-]*$")
HARD_MAX_ID_LENGTH = 64

def require_id(value: object, *, max_length: int) -> str:
    if isinstance(max_length, bool) or not isinstance(max_length, int) or not 1 <= max_length <= HARD_MAX_ID_LENGTH:
        raise RuntimeError("configured identifier limit must be between 1 and 64")
    if not isinstance(value, str) or len(value) > max_length or not SAFE_ID.fullmatch(value):
        raise ValueError("invalid identifier")
    return value
```

When an identifier becomes a CLI argument, pass it through an argv API (`subprocess.run([...])`,
never `shell=True`) after the end-of-options marker where supported. Reject missing and
whitespace-only environment values before building a client.

Parse URLs, allow only the schemes the deployment needs, require a host, reject embedded
credentials, and block private-network destinations when the URL is attacker-controlled. Re-check
destination and transport on every redirect hop; credential-bearing requests use HTTPS with
certificate verification, and credentials are stripped on any cross-origin redirect. Done when tests
reject empty, oversized, malformed, traversal-shaped, credential-bearing and unauthorized-destination
values before any side effect.

### 3. Contain filesystem access
Reject absolute paths, `..` components and Windows-unsafe names (`CON`, `NUL`, `COM1`, names ending
in dot or space, `:` for alternate data streams), then resolve and prove containment:

```python
import re
from pathlib import Path

WINDOWS_RESERVED = re.compile(r"(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?", re.IGNORECASE)

def workspace_path(workspace: Path, requested: str) -> Path:
    relative = Path(requested.replace("\\", "/"))
    if relative.is_absolute() or ".." in relative.parts:
        raise ValueError("path must be workspace-relative")
    for part in relative.parts:
        if ":" in part or part.endswith((".", " ")) or WINDOWS_RESERVED.fullmatch(part):
            raise ValueError("path component is not portable")
    root = workspace.resolve(strict=True)
    candidate = (root / relative).resolve(strict=False)
    if not candidate.is_relative_to(root):
        raise ValueError("path escapes workspace")
    return candidate
```

Containment checks do not remove symlink races: for sensitive writes, reject symlink targets, create
files exclusively and verify ownership after opening. Test sibling-prefix paths, nested `..`,
absolute paths, symlink escapes, reserved names and a valid nested path.

### 4. Protect temporary data and credentials
- Owner-only permissions (`0o600` files, `0o700` directories); user-private runtime dirs over shared
  temp; unpredictable names created atomically.
- Remove temporary data in `finally`, keeping a redacted error record when cleanup fails.
- Keep secrets out of command arguments, model context, logs, traces, exception text and tool
  responses. On Google Cloud: Secret Manager plus the service identity, never keys in env files
  shipped with the image.
Done when file-mode checks, forced-error cleanup tests and log-capture tests (sentinel secret absent
from every channel) pass.

### 5. Bound and sanitize tool output
Read tool output with a byte limit, preserve structured fields, strip control characters, append an
explicit truncation marker with the original size. Never turn malformed output into an empty
success; return a typed failure naming the tool, boundary and reason without echoing sensitive
content. Tool output is also a prompt-injection vector: screen it (see `ia-agent-guardrails`).

## Google Cloud and ADK mapping
| Control | Where it lives |
|---|---|
| Validation at the action boundary | inside the tool function or a `before_tool_callback`, not in the prompt |
| Confirmation for irreversible actions | ADK tool confirmation / human-in-the-loop step before the write |
| Identity and scope per agent | one service account (or Agent Identity, Preview) per agent, IAM per tool |
| Secrets | Secret Manager, accessed by the service identity |
| Content screening of inputs and tool outputs | Model Armor (`ia-agent-guardrails`) |
| Egress control | VPC egress allowlist or Agent Gateway egress (`ia-agent-governance`) |
| MCP server versions | pinned, reviewed with `seg-mcp-dependency-review` |

## Verification gate
Through the real entry point, prove that:
1. Untrusted instructions remain data and cannot trigger a tool or write.
2. An irreversible action without authorization plus confirmation leaves no side effect.
3. Cross-tenant and cross-workspace identifiers are rejected at the action boundary.
4. Traversal and symlink escapes leave the filesystem unchanged.
5. Forced failures leave no credential-bearing temp files or logs.
6. Oversized or malformed tool output returns an explicit bounded error.

Report the command used, exit status, rejected input and observed absence of the side effect.
Mock-only tests do not prove OS permissions, symlink handling, subprocess isolation or egress.
Add these cases to the adversarial set run by the eval gate (`ia-agent-evaluation`).

## Common issues
- **Validation only in the prompt:** prompts are advisory; move the invariant into code right before
  the side effect and test a model response that violates it.
- **Normalized path still escapes:** string prefix checks confuse `/work/app` and
  `/work/application`; use component-aware containment and test symlinks separately.
- **Redaction after logging:** redact before values reach the logger, tracer, exception or model
  context.

## When not to use
- Ordinary web app security (auth, SQLi, XSS, CSRF): `seg-secure-code`, `seg-security-review`.
- Prompt-injection screening, PII filters and output schemas: `ia-agent-guardrails`.
- Host, container, firewall or cloud hardening: `infra-cloud-architect`.
- Never for penetration testing or unauthorized access.

Review agent: `agent-reviewer`. Related: `ia-agent-tool-design`, `ia-agent-guardrails`,
`ia-agent-governance`.
