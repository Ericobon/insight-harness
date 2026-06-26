# AGENTS.md — {{PROJECT_NAME}}

> Leia `CLAUDE.md` para a constituição do projeto e `PROJECT.md` para a fonte de verdade.
> Este arquivo guia qualquer executor de agente (Claude, Gemini, Codex, Cursor, etc.).

## Regras Rápidas

```
╔═══════════════════════════════════════════════════════╗
║  1. Leia PROJECT.md antes de qualquer ação relevante  ║
║  2. Nunca comite .env, secrets ou credenciais         ║
║  3. Damage-control ativo — respeite os hooks          ║
║  4. Consulte .claude/skills/ antes de reinventar      ║
╚═══════════════════════════════════════════════════════╝
```

## Agentes Disponíveis

### Locais (`.claude/agents/`)
{{LOCAL_AGENTS_TABLE}}

### Harness (cross-projeto)
Ver `insight-harness/agents/` para agentes reutilizáveis.

## Skills Disponíveis

### Locais (`.claude/skills/`)
{{LOCAL_SKILLS_TABLE}}

## Segurança

Antes de qualquer commit:
- Sem hardcoded secrets
- Inputs validados
- Rules Firestore testadas no emulador
- Secrets rotacionados se expostos

## Stack e Contexto

{{STACK_CONTEXT}}
