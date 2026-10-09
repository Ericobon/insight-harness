# `.claude/` — Tooling local de {{PROJECT_NAME}}

Skills e agentes **específicos deste projeto**. Complementam — não substituem —
o harness global (`insight-harness/global/`).

## Skills

`.claude/skills/` é **cópia gerada** de `.agents/skills/` (fonte única, lida também pelo Codex).
Crie e edite skills só em `.agents/skills/<nome>/SKILL.md`. As que vieram do harness estão
listadas em `skills-lock.json` (`harness update` para atualizar).

## Agentes (`agents/<nome>.md`)

| Agente | Papel |
|--------|-------|
| *(adicionar agentes específicos do projeto)* | |

## Hooks e Damage-Control

O hook de damage-control está em `harness/guard.mjs` (gerenciado pelo harness: `harness update`).
Regras específicas do projeto em `damage-control-rules.json` (aplicadas pelo guard, somadas às embutidas).

## Convenção de arquivos

- Skills: `skills/<nome>/SKILL.md` com YAML frontmatter (name, description)
- Agentes: `agents/<nome>.md` com YAML frontmatter (name, description, tools, model)
- Commands: `commands/<nome>.md` (apenas para shortcuts frequentes)
