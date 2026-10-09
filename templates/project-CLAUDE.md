@AGENTS.md

# Claude Code — específico de {{PROJECT_NAME}}

A constituição do projeto está em `AGENTS.md` (importado acima, compartilhado com o Codex).
Aqui fica só o que é exclusivo do Claude Code.

- **Hooks:** `.claude/settings.json` → `.claude/harness/guard.mjs`.
- **Skills:** `.claude/skills/` é cópia de `.agents/skills/`. Nunca edite a cópia.
- **Agentes locais:** `.claude/agents/`.
- **Permissões locais** acumulam em `.claude/settings.local.json` (não versionado).
