# CLAUDE.md — Constituição: {{PROJECT_NAME}}

## Leitura obrigatória
Antes de qualquer ação, leia `PROJECT.md` (fonte de verdade: objetivos, arquitetura, decisões).

## Missão
{{PROJECT_MISSION}}

## Princípios não negociáveis
1. {{PRINCIPLE_1}}
2. {{PRINCIPLE_2}}
3. **Segredos** — só em Secret Manager / `.env` local. NUNCA commitar `.env`, chaves ou credenciais.
4. **Build verde** antes de qualquer commit.

## Stack
{{TECH_STACK}}

## Identidade Visual (se aplicável)
{{DESIGN_TOKENS}}

## Harness
Regras globais: `~/.claude/CLAUDE.md` ou `insight-harness/global/CLAUDE.md`.
Damage-control ativo via hook. Política: `.claude/damage-control-rules.yaml`.
Skills locais em `.claude/skills/`. Agentes locais em `.claude/agents/`.

## SLAs
- Build verde antes de commit.
- {{PROJECT_SLAS}}
