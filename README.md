# insight-harness — Universal AI Agent Harness

Repositório de setup padrão para todos os projetos InsightEsfera. Clone, personalize e inicialize novos projetos em minutos.

## O que é este harness?

Um harness é a "constituição" que governa como agentes de IA (Claude, Gemini, Codex, Cursor, etc.) se comportam dentro de um projeto. Ele define:

- **Regras de comportamento** — o que o agente pode/não pode fazer
- **Agentes especializados** — papéis como tech-lead, security-sentinel, planner, antagonist-reviewer (advogado do diabo) e revisores dedicados (agent-reviewer, python-reviewer, mle-reviewer, analytics-reviewer) e o `haiku-worker`, que roda tarefas mecânicas em Haiku
- **Gatilhos** — hook `.claude/harness/triggers.mjs` que, pelo pedido ou pelo arquivo editado, sugere a skill, o agente (só o que está instalado) ou o comando nativo certo, uma vez por sessão; regras do projeto em `.claude/triggers.json`
- **Skills reutilizáveis** — workflows encapsulados por domínio
- **Hooks automáticos** — guardrails que interceptam operações perigosas
- **Pool multi-LLM** — roteamento inteligente entre modelos por complexidade
- **Módulo de design** — sistema de design visual ativável por projeto
- **Graphify (economia de tokens)** — uso obrigatório de graphs antes de Read (economia escala com o codebase: ~2-3x pequeno, 90%+ grande)
- **Obsidian (knowledge management)** — documentação persistente entre sessões
- **Recursos nativos do Claude Code** — Plan Mode, memória file-based, task tracking, orquestração de subagentes (`Agent`/fork/worktree) e `/code-review`

## Arquitetura do Harness

Abaixo está o fluxo e organização dos componentes do **Insight-Harness** e como o agente de IA interage com a governança, as ferramentas de otimização de custo, execução e entrega final:

```mermaid
graph TD
    %% Cores & Definições do Sistema
    classDef layer fill:#2A2B3D,stroke:#89B4FA,stroke-width:2px,color:#89B4FA,rx:8px,ry:8px;
    classDef agent fill:#1E2D3D,stroke:#A6E3A1,stroke-width:2px,color:#A6E3A1,rx:8px,ry:8px;
    classDef tool fill:#2D1E2D,stroke:#F5C2E7,stroke-width:2px,color:#F5C2E7,rx:8px,ry:8px;
    classDef nim fill:#2D2D1E,stroke:#F9E2AF,stroke-width:2px,color:#F9E2AF,rx:8px,ry:8px;
    classDef flow fill:#1E2E2E,stroke:#94E2D5,stroke-width:2px,color:#94E2D5,rx:8px,ry:8px;

    %% 1. Governança e Constituição
    subgraph Gov["Governança (Hierarquia de Constituição)"]
        C1["Camada 1: Global Base<br>(~/.claude/CLAUDE.md)"]
        C2["Camada 2: Harness Global<br>(insight-harness/global/)"]
        C3["Camada 3: Projeto Local<br>({projeto}/CLAUDE.md)"]
        C4["Camada 4: Sessão/Skills<br>({projeto}/.claude/skills/)"]
        C1 --> C2 --> C3 --> C4
    end

    %% 2. Pool de Agentes Reutilizáveis
    subgraph Agentes["Pool de Agentes (agents/)"]
        PL["Planner<br>(Planejamento & Tasks)"]
        TL["Tech Lead<br>(Arquitetura & Bounded Contexts)"]
        SS["Security Sentinel<br>(Vulnerabilidades & LGPD)"]
        CR["Code Reviewer<br>(Qualidade & Padrões)"]
        DE["Deploy Engineer<br>(Cloud Run & Deploy GCP)"]
        AR["Antagonist Reviewer<br>(Ceticismo & Parecer Independente)"]
        MR["Market Researcher<br>(Pesquisa & ICP)"]
        CM["Campaign Manager<br>(Outbound B2B)"]
        CW["Copywriter<br>(Marketing & Landing Pages)"]
    end

    %% 3. Ferramentas Integradas
    subgraph Ferramentas["Otimização & Guardrails"]
        GF["Graphify CLI<br>(Análise AST - Economia escala c/ tamanho)"]
        DC["Damage Control Guard<br>(Prevenção contra Perda de Dados)"]
        OB["Obsidian Vault<br>(Knowledge Management Persistente)"]
        DS["Módulo de Design<br>(Craft & Design Systems)"]
    end

    %% 4. Roteamento Multi-LLM
    subgraph Roteador["Model Router (NVIDIA NIM & Executores)"]
        subgraph Executores["Executores Principais (Tier 3)"]
            CC["Claude Code (Sonnet/Opus)"]
            GA["Gemini / Antigravity (Pro/Flash)"]
            CX["OpenAI Codex CLI"]
            CU["Cursor Agent"]
        end
        subgraph NIM["Delegação Autônoma (NVIDIA NIM - Tier 2)"]
            NEM["nemotron-3.5-lightning<br>(Workhorse 0.7-2.6s)"]
            GLM["glm-5.3<br>(Segunda escolha)"]
            DSK["kimi-k3 / deepseek-flash<br>(Long-context, Lento)"]
        end
    end

    %% 5. Setup & Inicialização
    subgraph Setup["Templates & Setup (templates/)"]
        ST["harness CLI<br>(init / update / doctor)"]
        TMP["Templates (.claude, rules, rules.yaml)"]
    end

    %% Relacionamentos e Fluxo
    C3 -->|Configura| Executores
    Executores -->|Delega Subtarefas| NIM
    Executores -->|Usa Agentes| Agentes
    Executores -->|Consulta AST| GF
    Executores -->|Interceptado por| DC
    Executores -->|Gera Artefatos UI| DS
    Executores -->|Documenta no final| OB
    ST -->|Cria Estrutura do| C3
    TMP -->|Gera base do| C4

    %% Aplicando Estilos
    class C1,C2,C3,C4 layer;
    class PL,TL,SS,CR,DE,AR,MR,CM,CW agent;
    class GF,DC,OB,DS tool;
    class NEM,GLM,DSK nim;
    class CC,GA,CX,CU,ST,TMP flow;
```

## Estrutura

```
insight-harness/
├── global/
│   ├── CLAUDE.md      ← Constituição global base
│   ├── GRAPHIFY.md    ← Economia de tokens (uso obrigatório)
│   ├── OBSIDIAN.md    ← Knowledge management (padrão ouro)
│   ├── LEARNING.md    ← Como o harness aprende com os projetos
│   └── AGENTS.md      ← Pool de agentes universal
├── agents/            ← Agentes reutilizáveis cross-projeto
├── rules/             ← Regras por linguagem/domínio
├── skills/            ← Skills reutilizáveis (padrão agentskills.io — SKILL.md)
├── bundles.yaml       ← Catálogo: quais skills, por bundle, quando usar + terceiros aprovados
├── LEARNINGS.md       ← Inbox: descobertas dos projetos esperando virar padrão (global/LEARNING.md)
├── IDEAS.md           ← Backlog de melhorias do harness e do assistente, com o porquê
├── bin/harness.mjs    ← CLI: init / update / doctor / list
├── lib/  test/        ← implementação e testes do CLI (npm test)
├── design/            ← Módulo de design (ativar quando necessário)
├── model-router/      ← Pool multi-LLM com roteamento 3-tier
└── templates/         ← templates de projeto (.claude, .codex, AGENTS/CLAUDE/PROJECT) + setup.ps1 (atalho)
```

## Como usar em um projeto

Guia completo: **[QUICKSTART.md](./QUICKSTART.md)**. Uma vez por máquina: `npm install` (e, se quiser
o comando global, `npm link`) na pasta do harness.

```powershell
cd C:\...\meu-projeto
harness init      # detecta a stack (Firebase, BigQuery, Remotion…), sugere bundles e instala
harness doctor    # diagnostica: acentos corrompidos, skills fora do padrão, hooks, legado…
harness update    # traz a versão nova do harness sem pisar no que o projeto editou
```

O `init` cria `AGENTS.md` (constituição única), `CLAUDE.md` (`@AGENTS.md`), `PROJECT.md`, `.claude/`
(hooks + permissões) e `.codex/config.toml`. Ele também instala as skills dos bundles em
`.agents/skills/` (lida pelo Codex) e em `.claude/skills/` (cópia lida pelo Claude Code). O
`.harness.json` guarda o hash de cada arquivo copiado do harness, e é isso que deixa o `update` saber
o que pode substituir.

## Camadas do Harness

```
~/.claude/CLAUDE.md          ← Camada 1: Global (comportamento base de toda sessão)
insight-harness/global/      ← Camada 2: Harness (este repo — regras compartilhadas)
{projeto}/AGENTS.md          ← Camada 3: Projeto (constituição — Codex lê, CLAUDE.md importa)
{projeto}/.agents/skills/    ← Camada 4: Local (skills — fonte única; .claude/skills é cópia)
```

## Pool Multi-LLM & Delegação Autônoma

O harness suporta múltiplos executores e modelos. A escolha do modelo certo otimiza custo e qualidade:

### 1. Executores Suportados (Claude Code: `.claude/settings.json` · Codex: `templates/.codex-template/config.toml`)

| Executor | Uso ideal |
|---|---|
| Claude Code | Raciocínio complexo, arquitetura, debug |
| Gemini/Antigravity | IDE integration, pair programming |
| OpenAI Codex CLI | Execução rápida de código, automações |
| Cursor Agent | Edições contextuais no editor |

### 2. Roteamento 3-Tier
- **Tier 1 — Determinístico/codemod**: $0, < 1ms (Prettier, Regex, Scripts).
- **Tier 2 — Modelo Leve**: Baixa complexidade (Flash, Haiku, Kimi). No Claude Code, o agente `haiku-worker` (bundle core) cobre esse tier, inclusive em projeto de cliente que proíbe NIM.
- **Tier 3 — Modelo Pesado**: Raciocínio complexo (Sonnet, Opus, Pro).

### 3. Delegação Autônoma (NVIDIA NIM — Gratuito)
O agente primário (Claude Code/Antigravity) delega subtarefas sem julgamento sobre texto público a modelos gratuitos no terminal via atalhos rápidos. A NVIDIA guarda o que recebe: nunca mande código de repositório privado, dado do dono, de cliente ou lead, e-mail, conta, chave ou estudo próprio:

| Alias | Modelo NIM | Latência (quente) | Papel / Especialidade |
|---|---|---|---|
| `nemotron` | `nvidia/nemotron-3.5-lightning-30b-a3b` | ~0.7-2.6s | **Workhorse padrão** — subtarefas rápidas, boilerplate, resumos |
| `glm` | `z-ai/glm-5.3` | ~1-4s | **Segunda escolha** — saída limpa, mais capaz |
| `gpt` | `openai/gpt-oss-20b` | ~0.8-1s | Alternativa mais rápida/consistente |
| `kimi` | `moonshotai/kimi-k3` | lento (cold ~65s) | **Long-context / reasoning** |
| `deepseek` | `deepseek-ai/deepseek-v4-flash-0731` | lento (cold ~142s) | Família deepseek / código |

> ⚠️ **Mortos nesta chave (não usar):** `deepseek-v4-flash`, `deepseek-v4-pro` (HTTP 410); `glm-5.2`, `kimi-k2.6` (404/gone); `glm-5.3-flash` (timeout). Revalidado ao vivo contra `/v1/models` + ping em 2026-09-18 — o catálogo gira, então revalide com `nvidia_cli.py --list-models` se algo passar a dar 410/404.

**Exemplo de uso no terminal:**
```powershell
python "...\insight-assistant\scripts\nvidia_cli.py" --model nemotron -n 512 "Resuma este artigo público em 5 bullets: ..."
```
*Mais detalhes em [router.md](./model-router/router.md).*

## Módulo de Design

Para ativar o módulo de design em qualquer projeto:

```markdown
<!-- No CLAUDE.md do projeto, adicione: -->
## Design
Quando tarefas de UI/UX forem solicitadas, ative o módulo de design:
@design/craft/RULES.md
@design/design-systems/insight-esfera/DESIGN.md
```

## Padrões Ouro (Práticas Comprovadas)

### ⚡ Graphify — Economia de Tokens

**SEMPRE usar `graphify` ANTES de ler código TypeScript/JavaScript.**

```bash
cd apps/<projeto>/src
graphify explain "ComponenteOuServiço"
```

**Resultado**: economia de tokens que **escala com o tamanho do codebase** — ~2-3x em projeto
pequeno (medido: `app` deu 2.8x), 90%+ em codebase grande. Rode `graphify benchmark` pro número real.

- ✅ Entender o que um componente faz
- ✅ Ver quem usa uma função (impact analysis)
- ✅ Path entre componentes
- ✅ Descobrir god nodes e cycles
- ❌ Só pular se já souber exatamente qual linha precisa ver

**Docs**: `global/GRAPHIFY.md`

### 🧠 Obsidian — Knowledge Management

**Ao final de cada sessão relevante**, documentar no vault Obsidian.

- **Nomenclatura**: Tema/Assunto (nunca data). Ex: `Arquitetura Multi-tenant.md`
- **Template**: Frontmatter + Objetivo + O Que Foi Feito + Decisões + Wikilinks
- **Vault**: `C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\`

**Benefícios**:
- Wikilinks conectam decisões de diferentes sessões
- Tags filtram por projeto/domínio
- Busca full-text funciona entre todas as notas
- Graph view visualiza dependências

**Docs**: `global/OBSIDIAN.md`

## Filosofia

1. **Skills-first** — Skills são a superfície canônica de workflows. Commands são legacy.
2. **Damage-control sempre ativo** — Hooks automáticos em todo projeto.
3. **Projeto > Global** — Regras locais sempre vencem regras globais quando há conflito.
4. **PROJECT.md como bíblia** — Fonte de verdade de cada projeto, nunca substituída pelo agente.
5. **Segredos nunca no repo** — Sem hardcoded keys, sempre Secret Manager / `.env` local.
6. **Graphify sempre primeiro** — Ler código só depois de consultar o graph (economia escala com o codebase).
7. **Obsidian para sessões relevantes** — Knowledge base persistente entre sessões.
8. **Nativo antes de improviso** — Plan Mode, task tracking, subagentes e `/code-review` são recursos nativos do Claude Code; use-os em vez de improvisar com Bash/arquivos soltos.
9. **Delegar o braçal** — Subtarefa sem julgamento (resumo, extração, boilerplate, tradução) vai para o pool NIM gratuito se o texto for público, ou para o `haiku-worker`; o primário guarda o julgamento.
