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
- **Graphify (economia de tokens)** — uso obrigatório de graphs antes de Read (economia 77-99%)
- **Obsidian (knowledge management)** — documentação persistente entre sessões

## Arquitetura do Harness

Abaixo está o fluxo e organização dos componentes do **Insight-Harness** e como o agente de IA interage com a governança, as ferramentas de otimização de custo, execução e entrega final:

```mermaid
graph TD
    %% Grupos e Áreas do Harness
    subgraph Governança["Governança & Regras"]
        C1["Camada 1: Global Base<br>(~/.claude/CLAUDE.md)"]
        C2["Camada 2: Harness Global<br>(insight-harness/global)"]
        C3["Camada 3: Projeto Local<br>({projeto}/CLAUDE.md)"]
        C4["Camada 4: Sessão/Skills<br>({projeto}/.claude/skills)"]
        
        C1 --> C2 --> C3 --> C4
    end

    subgraph Otimizacao["Otimização & Custos"]
        GF["Graphify<br>(Economia de Tokens 77-99%)"]
        MR["Model Router<br>(Pool Multi-LLM 3-Tier)"]
    end

    subgraph Execucao["Execução & Segurança"]
        SK["Skills Motor<br>(Intent-Based Discovery)"]
        DC["Damage Control Guard<br>(Hooks de Proteção Ativa)"]
    end

    subgraph Outputs["Saídas & Artefatos"]
        DS["Módulo de Design<br>(Craft & Design Systems)"]
        OB["Obsidian Vault<br>(Knowledge Management)"]
    end

    %% Fluxo de Trabalho do Agente de IA
    AI[("Agente de IA<br>(Claude/Gemini/Codex)")]
    
    %% Conexões de Controle
    Governança -.->|Governa o comportamento| AI
    
    %% Conexões de Fluxo
    AI -->|1. Scan AST| GF
    AI -->|2. Roteamento de Modelo| MR
    AI -->|3. Executa Ações| SK
    AI -->|4. Valida Execução| DC
    AI -->|5. Cria UI Ricas| DS
    AI -->|6. Salva Conhecimento| OB

    %% Estilização Avançada (Tema Dracula/Cyberpunk)
    classDef default fill:#1E1E2E,stroke:#CDD6F4,stroke-width:2px,color:#CDD6F4,rx:8px,ry:8px;
    classDef layer fill:#2A2B3D,stroke:#89B4FA,stroke-width:2px,color:#89B4FA,rx:8px,ry:8px;
    classDef agent fill:#A6E3A1,stroke:#A6E3A1,stroke-width:3px,color:#11111B,font-weight:bold,rx:12px,ry:12px;
    classDef tool fill:#1E1E2E,stroke:#FAB387,stroke-width:2px,color:#FAB387,rx:8px,ry:8px;
    
    class C1,C2,C3,C4 layer;
    class AI agent;
    class GF,MR,SK,DC,DS,OB tool;
```

## Estrutura

```
insight-harness/
├── global/
│   ├── CLAUDE.md      ← Constituição global base
│   ├── GRAPHIFY.md    ← Economia de tokens (uso obrigatório)
│   ├── OBSIDIAN.md    ← Knowledge management (padrão ouro)
│   └── AGENTS.md      ← Pool de agentes universal
├── agents/            ← Agentes reutilizáveis cross-projeto
├── rules/             ← Regras por linguagem/domínio
├── skills/            ← Skills reutilizáveis
├── design/            ← Módulo de design (ativar quando necessário)
├── model-router/      ← Pool multi-LLM com roteamento 3-tier
└── templates/         ← Templates para novos projetos
```

## Como usar em um novo projeto

### Setup Rápido (< 5 minutos)

Ver **[QUICKSTART.md](./QUICKSTART.md)** para guia completo.

**TL;DR**:

```powershell
# 1. Copiar template
cp insight-harness/templates/CLAUDE.md.template ./CLAUDE.md

# 2. Setup Graphify (projetos TypeScript/JS)
cd src && graphify scan .

# 3. Criar pasta Obsidian
mkdir "C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\Projects\{{PROJECT_NAME}}"
```

### Setup Automatizado (Futuro)

```powershell
# (Em desenvolvimento)
.\insight-harness\templates\setup.ps1 -ProjectPath "C:\...\meu-projeto" -ProjectName "MeuProjeto" -Stack "typescript,gcp"
```

## Camadas do Harness

```
~/.claude/CLAUDE.md          ← Camada 1: Global (comportamento base de toda sessão)
insight-harness/global/      ← Camada 2: Harness (este repo — regras compartilhadas)
{projeto}/CLAUDE.md          ← Camada 3: Projeto (constituição específica)
{projeto}/.claude/skills/    ← Camada 4: Local (skills e agentes do projeto)
```

## Pool Multi-LLM & Delegação Autônoma

O harness suporta múltiplos executores e modelos. A escolha do modelo certo otimiza custo e qualidade:

### 1. Executores Suportados (via `model-router/config.toml`)

| Executor | Uso ideal |
|---|---|
| Claude Code | Raciocínio complexo, arquitetura, debug |
| Gemini/Antigravity | IDE integration, pair programming |
| OpenAI Codex CLI | Execução rápida de código, automações |
| Cursor Agent | Edições contextuais no editor |

### 2. Roteamento 3-Tier
- **Tier 1 — Determinístico/codemod**: $0, < 1ms (Prettier, Regex, Scripts).
- **Tier 2 — Modelo Leve**: Baixa complexidade (Flash, Haiku, Kimi).
- **Tier 3 — Modelo Pesado**: Raciocínio complexo (Sonnet, Opus, Pro).

### 3. Delegação Autônoma (NVIDIA NIM — Gratuito)
O agente primário (Claude Code/Antigravity) delega subtarefas sem julgamento a modelos gratuitos no terminal via atalhos rápidos:

| Alias | Modelo NIM | Latência | Papel / Especialidade |
|---|---|---|---|
| `glm` | `z-ai/glm-5.1` | ~3s | **Workhorse padrão** — subtarefas rápidas, boilerplate, resumos |
| `kimi` | `moonshotai/kimi-k2.6` | ~4s | **Long-context** — leitura de logs longos, PDFs e relatórios (temp ≤0.2) |
| `deepseek` | `deepseek-ai/deepseek-v4-pro` | ~90s | **Raciocínio complexo** — código pesado e long-context (lento) |

**Exemplo de uso no terminal:**
```powershell
glm "Resuma este log em 5 bullets: ..."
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

**Resultado**: economia de **77-99% de tokens** (medido em 6 testes práticos).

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
6. **Graphify sempre primeiro** — Ler código só depois de consultar o graph (economia 77-99%).
7. **Obsidian para sessões relevantes** — Knowledge base persistente entre sessões.
