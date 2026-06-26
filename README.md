# insight-harness — Universal AI Agent Harness

Repositório de setup padrão para todos os projetos InsightEsfera. Clone, personalize e inicialize novos projetos em minutos.

## O que é este harness?

Um harness é a "constituição" que governa como agentes de IA (Claude, Gemini, Codex, Cursor, etc.) se comportam dentro de um projeto. Ele define:

- **Regras de comportamento** — o que o agente pode/não pode fazer
- **Agentes especializados** — papéis como tech-lead, security-sentinel, planner
- **Skills reutilizáveis** — workflows encapsulados por domínio
- **Hooks automáticos** — guardrails que interceptam operações perigosas
- **Pool multi-LLM** — roteamento inteligente entre modelos por complexidade
- **Módulo de design** — sistema de design visual ativável por projeto

## Estrutura

```
insight-harness/
├── global/          ← Camada global (link para ~/.claude/ ou use diretamente)
├── agents/          ← Agentes reutilizáveis cross-projeto
├── rules/           ← Regras por linguagem/domínio
├── skills/          ← Skills reutilizáveis
├── design/          ← Módulo de design (ativar quando necessário)
├── model-router/    ← Pool multi-LLM com roteamento 3-tier
└── templates/       ← Templates para novos projetos
```

## Como usar em um novo projeto

```powershell
# 1. Clone o harness
git clone . C:\Users\Erico\Desktop\Insight-esfera\insight-harness

# 2. Rode o setup para um novo projeto
.\insight-harness\templates\setup.ps1 -ProjectPath "C:\...\meu-projeto" -ProjectName "MeuProjeto" -Stack "typescript,gcp"

# 3. O setup vai criar automaticamente:
#    - CLAUDE.md (customizado)
#    - AGENTS.md (universal)
#    - PROJECT.md (template)
#    - .claude/ (skills, agents, settings.json com hooks)
#    - damage-control-rules.yaml
```

## Camadas do Harness

```
~/.claude/CLAUDE.md          ← Camada 1: Global (comportamento base de toda sessão)
insight-harness/global/      ← Camada 2: Harness (este repo — regras compartilhadas)
{projeto}/CLAUDE.md          ← Camada 3: Projeto (constituição específica)
{projeto}/.claude/skills/    ← Camada 4: Local (skills e agentes do projeto)
```

## Pool Multi-LLM

O harness suporta múltiplos executores via `model-router/config.toml`:

| Executor | Uso ideal |
|---|---|
| Claude Code | Raciocínio complexo, arquitetura, debug |
| Gemini/Antigravity | IDE integration, pair programming |
| OpenAI Codex CLI | Execução rápida de código, automações |
| Cursor Agent | Edições contextuais no editor |

Roteamento 3-tier (inspirado ruflo ADR-026):
- **Tier 1** — Determinístico/codemod: $0, < 1ms
- **Tier 2** — Modelo leve (Flash/Haiku): baixa complexidade
- **Tier 3** — Modelo pesado (Sonnet/Opus/Pro): raciocínio, arquitetura

## Módulo de Design

Para ativar o módulo de design em qualquer projeto:

```markdown
<!-- No CLAUDE.md do projeto, adicione: -->
## Design
Quando tarefas de UI/UX forem solicitadas, ative o módulo de design:
@design/craft/RULES.md
@design/design-systems/insight-esfera/DESIGN.md
```

## Filosofia

1. **Skills-first** — Skills são a superfície canônica de workflows. Commands são legacy.
2. **Damage-control sempre ativo** — Hooks automáticos em todo projeto.
3. **Projeto > Global** — Regras locais sempre vencem regras globais quando há conflito.
4. **PROJECT.md como bíblia** — Fonte de verdade de cada projeto, nunca substituída pelo agente.
5. **Segredos nunca no repo** — Sem hardcoded keys, sempre Secret Manager / `.env` local.
