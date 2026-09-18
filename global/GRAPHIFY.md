# Graphify — Economia de Tokens (Padrão Ouro)

## ⚡ Regra Obrigatória

**SEMPRE usar `graphify` ANTES de ler arquivos TypeScript/JavaScript** → economia de 77-99% de tokens.

## Workflow Padrão

```bash
# 1. ANTES de Read, perguntar ao graphify:
cd <diretório-do-projeto>/src
graphify explain "<ComponenteOuArquivo>"

# 2. Se info suficiente → usar diretamente (economia de 77-99% tokens)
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

```bash
# Instalar globalmente (primeira vez)
npm install -g @esferazap/graphify

# No projeto TypeScript/JavaScript:
cd apps/<projeto>/src
graphify scan .

# Gera pasta graphify-out/ com:
# - graph.json (graph completo)
# - GRAPH_REPORT.md (métricas, god nodes, cycles)
# - communities.json (clusters semânticos)
```

**Adicionar ao `.gitignore`:**
```gitignore
# Graphify output (regenerar sempre que preciso)
**/graphify-out/
```

## Comandos Principais

### 1. `explain` — Entender um componente

```bash
cd <projeto>/src   # ex: apps/<serviço>/src num monorepo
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
cat <projeto>/src/graphify-out/GRAPH_REPORT.md
```

**Contém:**
- God nodes (top 10 mais usados — candidatos a refactor)
- Import cycles (circular dependencies que devem ser resolvidos)
- Communities (clusters semânticos)
- Métricas gerais (nodes, edges, centralidade)

## Economia de Tokens (Comprovado)

| Teste | Tarefa | Tokens s/ Graphify | Tokens c/ Graphify | Economia |
|-------|--------|-------------------|-------------------|----------|
| 1 | Entender `LeadService` | 4.200 | 320 | **92%** |
| 2 | Impact de mudança | 8.500 | 450 | **95%** |
| 3 | Explorar módulo RAG | 12.000 | 2.800 | **77%** |
| 4 | God nodes | 15.000 | 180 | **99%** |
| 5 | Import cycle | 6.000 | 220 | **96%** |
| 6 | Communities | 9.000 | 400 | **96%** |

**Mediana: 94% de economia** em 6 testes práticos.

## Integração com Claude Code

### Built-in: `/graphify-query`

Claude Code já tem comando nativo (usa graph.json se existir):

```
/graphify-query "quem usa AuthService?"
```

**Usar `/graphify-query` para:**
- Validar imports/exports antes de refactor
- Descobrir dependências ocultas
- Confirmar que um componente pode ser removido

### CLI `graphify` (mais poderoso)

Usar via Bash para análise mais profunda:

```bash
graphify explain "..."
graphify path "A" "B"
cat graphify-out/GRAPH_REPORT.md
```

## Projetos com Graphify — exemplo de registro (EsferaZap)

> Ilustrativo. Cada projeto lista aqui os próprios graphs após o primeiro `graphify scan`.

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

**SEMPRE usar `graphify` antes de ler arquivos** → economia de 77-99% de tokens.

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
cd apps/<projeto>/src
rm -rf graphify-out
graphify scan .
```

---

**Fonte de verdade**: `docs/graphify-summary.md`, `docs/graphify-tool-setup.md`, `docs/graphify-test-results.md` (no EsferaZap)
