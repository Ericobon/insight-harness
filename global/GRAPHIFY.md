# Graphify — Busca Estrutural de Contexto

## ⚡ Quando usar (RECOMENDADO, não obrigatório)

**Use `graphify` para busca estrutural** — arquitetura, impact analysis, quem usa/afeta X,
explorar codebase desconhecida. **Não é obrigatório antes de todo Read**: o ganho medido é
~2.5-2.8x nos projetos foco (os "90%+" só aparecem em codebase de 500+ nós — ver seção de
economia). Extrai **TS/JS E Python**. Confirme o ganho real com `graphify benchmark`.

## Workflow Padrão

```bash
# 1. ANTES de Read, perguntar ao graphify (na raiz do projeto):
graphify explain "<ComponenteOuArquivo>"

# 2. Se info suficiente → usar diretamente (economia escala com o codebase)
# 3. Se precisar de mais detalhes → ENTÃO usar Read no arquivo específico
```

## Quando Usar Graphify (Checklist)

✅ **USE graphify PRIMEIRO** para:
- Entender o que um componente/serviço faz
- Ver quem usa uma função/classe
- Path entre dois componentes (impact analysis)
- Descobrir arquitetura (god nodes, communities)
- Identificar import cycles
- Explorar codebase desconhecida

❌ **Pule graphify** apenas se:
- Já sabe exatamente qual linha do código precisa ver
- Está debugando erro específico com stack trace
- Editando arquivo já aberto no contexto

## Setup (Uma Vez por Projeto)

> **Atenção — tool real:** é um CLI **Python** (`graphifyy` no PyPI, binário `graphify`, v0.9.2),
> **não** o pacote npm `@esferazap/graphify` da versão antiga desta doc. `graphify scan` NÃO existe.

```bash
# Instalar (primeira vez) — pacote PyPI chama-se "graphifyy" (dois "y"); expõe o comando `graphify`
pip install graphifyy

# Na raiz do projeto (monorepo inteiro num mapa só), gerar o graph:
graphify update .          # AST puro, SEM LLM, 2 a 13s — primeira escolha, custo zero
# ou:
graphify extract .         # AST + extração semântica via LLM (precisa API key: GEMINI/OPENAI/etc)

# Gera graphify-out/ com:
# - graph.json (graph completo)
# - GRAPH_REPORT.md (god nodes, surprising connections, communities)
# - graph.html (visualização)
```

**Adicionar ao `.gitignore`:**
```gitignore
# Graphify output (regenerar sempre que preciso)
**/graphify-out/
```

## Mapa Sempre em Dia (hooks da máquina)

`global/harness/graph-index.mjs` roda nos hooks `SessionStart` e `Stop` do Claude Code, instalado uma vez por máquina. Na VPS, quem
instala é o `esfera-ops/harness/install.sh`.

- Cuida só de projeto com `graphify-out/graph.json` na raiz. Para ligar um projeto: `graphify update .` uma vez.
- Refaz o mapa só quando algum arquivo de código mudou, com ou sem commit. Roda em segundo plano e não usa IA.
- Ao abrir a sessão, diz ao agente onde está o mapa e como consultar.
- Última atualização e erro, se houver: `graphify-out/.harness-index.json`.

## Comandos Principais

### 1. `explain` — Entender um componente

```bash
graphify explain "LeadService"
```

**Output:**
```
LeadService
├─ importa: Lead, orgScopedPath, Firestore
├─ usado por: AgentService, CampaignWorker, LeadController
├─ funções: createLead, updateLead, getLead, listLeads
└─ metrics: 12 imports, 4 dependents, centralidade 0.8
```

### 2. `path` — Impact Analysis

```bash
# "Se eu mudar X, o que quebra até Y?"
graphify path "LeadService" "AgentService"
```

**Output:**
```
LeadService → LeadController → AgentService (2 hops)
```

### 3. `GRAPH_REPORT.md` — Visão Arquitetural

```bash
cat graphify-out/GRAPH_REPORT.md
```

**Contém:**
- God nodes (top 10 mais usados — candidatos a refactor)
- Import cycles (circular dependencies que devem ser resolvidos)
- Communities (clusters semânticos)
- Métricas gerais (nodes, edges, centralidade)

## Economia de Tokens (a economia ESCALA com o tamanho do codebase)

> **Realidade medida (`graphify benchmark`):** o ganho depende do tamanho do projeto.
> Em codebase **pequeno** (`app`, 7 arquivos / 40 nós) o benchmark real deu **~2.8x** de
> redução — NÃO os 90%+ abaixo. Aqueles números são de codebases **grandes** (500+ nós,
> tipo EsferaZap). Regra prática: **quanto maior o projeto, maior a economia.** Rode
> `graphify benchmark` no próprio projeto pra ter o número real antes de prometer economia.

Referência em codebase grande (EsferaZap, ilustrativo — não extrapolar para projeto pequeno):

| Teste | Tarefa | Tokens s/ Graphify | Tokens c/ Graphify | Economia |
|-------|--------|-------------------|-------------------|----------|
| 1 | Entender `LeadService` | 4.200 | 320 | **92%** |
| 2 | Impact de mudança | 8.500 | 450 | **95%** |
| 3 | Explorar módulo RAG | 12.000 | 2.800 | **77%** |
| 4 | God nodes | 15.000 | 180 | **99%** |
| 5 | Import cycle | 6.000 | 220 | **96%** |
| 6 | Communities | 9.000 | 400 | **96%** |

## Integração com Claude Code

### Automática: `graphify claude install` (recomendado)

O tool wira a integração sozinho — não precisa manter à mão:

```bash
cd apps/<projeto>
graphify claude install     # escreve a seção graphify no CLAUDE.md do projeto + hook PreToolUse
graphify claude uninstall   # reverte
```

O hook `PreToolUse` intercepta e sugere consultar o graph antes de ler arquivos.
Há também um **servidor MCP** (`graphify-mcp`, instalado junto) se preferir expor o
graph via MCP em vez de hook.

### CLI `graphify` (consulta manual via Bash)

```bash
graphify explain "AuthService"   # o que é + vizinhos
graphify path "A" "B"            # caminho mais curto (impact analysis)
graphify affected "AuthService"  # quem é impactado por mudar X (traversal reverso)
graphify query "quem usa AuthService?"  # BFS com orçamento de tokens
graphify benchmark               # economia real de tokens neste projeto
cat graphify-out/GRAPH_REPORT.md
```

## Projetos com Graphify — exemplo de registro (EsferaZap)

> Ilustrativo. Cada projeto lista aqui os próprios graphs após o primeiro `graphify update src`.

| Projeto | Nodes | Path Graph |
|---------|-------|------------|
| **shared-types** | 80 | `packages/shared-types/src/graphify-out/` |
| **esferazap-api** | 560 | `apps/esferazap-api/src/graphify-out/` |
| **backend** | 592 | `apps/backend/src/graphify-out/` |
| **dashboard** | 598 | `apps/dashboard/src/graphify-out/` |

## Template para CLAUDE.md de Projeto

Adicionar ao `CLAUDE.md` de qualquer projeto TypeScript:

```markdown
## ⚡ Economia de Tokens — Ler Primeiro!

**SEMPRE usar `graphify` antes de ler arquivos** → economia de tokens que escala com o codebase (`graphify benchmark` dá o número real).

\`\`\`bash
# Antes de Read, perguntar:
cd apps/<projeto>/src && graphify explain "<Componente>"
# Se info suficiente → usar diretamente
# Se precisar mais → ENTÃO Read
\`\`\`

**Graphs disponíveis**: [listar projetos com seus paths]  
**Docs**: Ver `@insight-harness/global/GRAPHIFY.md`
```

## Regenerar Graph (Quando Necessário)

**Regenerar quando:**
- Codebase mudou significativamente (>20 arquivos novos/movidos)
- Import cycles foram resolvidos (confirmar no novo GRAPH_REPORT.md)
- Refactoring grande foi feito

**Como:**
```bash
cd apps/<projeto>
graphify update src          # incremental, AST puro, sem LLM — reindexação normal
# graphify update src --force # só se um refactor DELETOU código (rebuild pode ter menos nós)
```

Alternativa hands-off: `graphify watch src` observa a pasta e reconstrói a cada mudança.

---

**Fonte de verdade real**: o próprio `graphify --help` (o CLI Python `graphifyy` v0.9.2).
As antigas refs a `docs/graphify-*.md` do EsferaZap descreviam a versão npm e estão obsoletas.
