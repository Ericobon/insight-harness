# AGENTS.md — {{PROJECT_NAME}}

> Constituição do projeto. Lida automaticamente pelo **Codex** e importada pelo `CLAUDE.md`
> (Claude Code). Vale para qualquer executor — edite AQUI, não em cópias.

## Leitura obrigatória
Antes de qualquer ação relevante, leia `PROJECT.md` (fonte de verdade: objetivos, arquitetura, decisões).

## Missão
{{PROJECT_MISSION}}

## Princípios não negociáveis
1. {{PRINCIPLE_1}}
2. {{PRINCIPLE_2}}
3. **Segredos** — só em Secret Manager / `.env` local. NUNCA commitar `.env`, chaves ou credenciais.
4. **Build verde** antes de qualquer commit.

## Stack
{{STACK_CONTEXT}}

## Skills e agentes
- **Skills:** `.agents/skills/<nome>/SKILL.md` — fonte única (Codex lê direto; `.claude/skills/` é cópia
  gerada pelo `npx skills --copy`). **Edite só em `.agents/skills/`.** Skills vindas do harness estão
  em `skills-lock.json`; para atualizar skills e arquivos do harness: `harness update`.
- **Agentes:** `.claude/agents/`. Pool cross-projeto em `insight-harness/agents/`.
- Consulte as skills antes de reinventar um fluxo.

## Damage-control
Hook `.claude/harness/guard.mjs` (Node, qualquer SO) roda nos dois executores (Claude Code via `.claude/settings.json`,
Codex via `.codex/config.toml`). Ele bloqueia `rm -rf`, force push e DROP/TRUNCATE e pede confirmação
antes de deploy em produção. Regras do projeto (aplicadas pelo guard): `.claude/damage-control-rules.json`.
Se o guard bloquear algo, **não contorne** — explique ao usuário e peça decisão.

## Economia de tokens
- **Graphify antes de Read** (TS/JS e Python): `graphify update .` na raiz e `graphify explain "Componente"`.
  Docs: `insight-harness/global/GRAPHIFY.md`.
- **Delegação NIM** para tarefas mecânicas (resumo, boilerplate, copy, tradução):
  `python "{{NVIDIA_CLI_PATH}}" --model nemotron -n 2000 "<prompt>"`.
  Nunca delegar arquitetura, segurança ou código de produção. Roteamento: `insight-harness/model-router/router.md`.
- **Contexto:** perto do limite, o executor resume a conversa e segue sozinho. Grave na hora, em arquivo do projeto, decisão do
  dono, etapa concluída e próximo passo.

## Knowledge management
Ao final de sessão relevante, documentar em `{{OBSIDIAN_VAULT}}\Projects\{{PROJECT_NAME}}\` (nome por
tema, nunca por data). Docs: `insight-harness/global/OBSIDIAN.md`.

## Segurança — antes de qualquer commit
- Sem secrets hardcoded; inputs validados nas fronteiras.
- Multi-tenant (se aplicável): toda query/rule afirma `orgs/{orgId}`; rules testadas no emulador.
- Secret exposto → rotacionar antes de qualquer outra coisa.

## SLAs
- Build verde antes de commit.
- {{PROJECT_SLAS}}
