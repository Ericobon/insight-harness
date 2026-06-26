# `.claude/` — Tooling local de {{PROJECT_NAME}}

Skills e agentes **específicos deste projeto**. Complementam — não substituem —
o harness global (`insight-harness/global/`).

## Skills (`skills/<nome>/SKILL.md`)

| Skill | Quando usar |
|-------|-------------|
| *(adicionar skills específicas do projeto)* | |

## Agentes (`agents/<nome>.md`)

| Agente | Papel |
|--------|-------|
| *(adicionar agentes específicos do projeto)* | |

## Hooks e Damage-Control

O hook de damage-control está em `harness/guard.ps1` (copiado do harness global).
Patterns específicos do projeto em `damage-control-rules.yaml`.

## Convenção de arquivos

- Skills: `skills/<nome>/SKILL.md` com YAML frontmatter (name, description)
- Agentes: `agents/<nome>.md` com YAML frontmatter (name, description, tools, model)
- Commands: `commands/<nome>.md` (apenas para shortcuts frequentes)
