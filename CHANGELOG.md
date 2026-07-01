# Changelog — InsightEsfera Universal Harness

Todas as mudanças notáveis neste harness serão documentadas aqui.

---

## [2.0.0] - 2026-06-30

### 🎉 Adicionado — Padrões Ouro

#### Graphify (Economia de Tokens)
- **Novo arquivo**: `global/GRAPHIFY.md` — documentação completa do padrão
- **Regra obrigatória**: SEMPRE usar `graphify explain` ANTES de Read em código TypeScript/JavaScript
- **Economia comprovada**: 77-99% de tokens (medido em 6 testes práticos)
- **Comandos principais**:
  - `graphify explain "Componente"` — entender o que faz
  - `graphify path "A" "B"` — impact analysis
  - `cat graphify-out/GRAPH_REPORT.md` — god nodes, cycles, métricas
- **Template de projeto** atualizado para incluir seção Graphify

#### Obsidian (Knowledge Management)
- **Novo arquivo**: `global/OBSIDIAN.md` — documentação completa do padrão
- **Regra obrigatória**: Documentar sessões relevantes no vault Obsidian ao final
- **Nomenclatura**: Tema/Assunto (NUNCA data/dia) — ex: `Arquitetura Multi-tenant.md`
- **Template**: `templates/obsidian-note.md.template` com frontmatter + estrutura padrão
- **Vault**: `C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\`
- **Benefícios**: wikilinks, tags, graph view, busca full-text, local-first

### 📝 Atualizado

#### `global/CLAUDE.md`
- Adicionada seção "Economia de Tokens (Graphify)" no topo (após Regras de Comportamento)
- Adicionada seção "Knowledge Management (Obsidian)" com auto-trigger
- Referências a `@GRAPHIFY.md` e `@OBSIDIAN.md` para docs completas

#### `README.md`
- Adicionados Graphify e Obsidian na lista de capacidades do harness
- Estrutura de diretórios atualizada mostrando novos arquivos em `global/`
- Nova seção "Padrões Ouro" explicando Graphify e Obsidian
- Filosofia atualizada com princípios 6 e 7 (Graphify e Obsidian)
- Quickstart simplificado com link para QUICKSTART.md

#### Templates
- **Novo**: `templates/CLAUDE.md.template` — template para CLAUDE.md de novos projetos
  - Já inclui seção Graphify no topo
  - Já inclui seção Obsidian
  - Placeholders {{PROJECT_NAME}}, {{STACK}}, etc.
- **Novo**: `templates/obsidian-note.md.template` — template para notas Obsidian
  - Frontmatter com tags, created, updated, project, status
  - Seções: Objetivo, O Que Foi Feito, Decisões, Links, Referências, Próximos Passos

### 📚 Documentação

- **Novo**: `QUICKSTART.md` — guia de setup de projeto novo em < 5 minutos
  - Setup inicial (copiar template, criar PROJECT.md, graphify, Obsidian)
  - Workflow diário (graphify primeiro, Obsidian ao final)
  - Práticas obrigatórias (sempre/nunca)
  - Cheatsheet de comandos
  - Exemplo completo (EsferaZap)
  - Troubleshooting

### 🔄 Impacto em Projetos Existentes

Projetos já usando o harness (EsferaZap, ECC, app, cnpj_rfb_etl, insight-assistant):

1. **Graphify**: adicionar ao CLAUDE.md do projeto
   ```bash
   cd <projeto>/src && graphify scan .
   ```

2. **Obsidian**: criar pasta no vault
   ```powershell
   mkdir "C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\Projects\<NomeDoProjeto>"
   ```

3. **CLAUDE.md**: adicionar seções Graphify e Obsidian (copiar de `templates/CLAUDE.md.template`)

---

## [1.0.0] - 2026-06-15 (Baseline)

### Inicial
- `global/CLAUDE.md` — constituição global base
- `global/AGENTS.md` — pool de agentes universal
- `agents/` — agentes reutilizáveis (tech-lead, security-sentinel, etc.)
- `rules/` — regras por linguagem/domínio (TypeScript, GCP)
- `skills/` — skills reutilizáveis (cloud-run-deploy, git-workflow, etc.)
- `design/` — módulo de design (craft, design-systems)
- `model-router/` — pool multi-LLM com roteamento 3-tier
- Hooks de damage-control
- Pool multi-LLM (delegação ao GLM/Kimi/DeepSeek)

---

## Convenções

- **[MAJOR.MINOR.PATCH]** — semver
- **MAJOR**: mudança breaking (requer ação em projetos existentes)
- **MINOR**: nova feature (backward-compatible)
- **PATCH**: bugfix ou doc (sem impacto)

### Categorias

- 🎉 **Adicionado** — novas features
- 📝 **Atualizado** — mudanças em features existentes
- 🗑️ **Removido** — features deprecadas/removidas
- 🐛 **Corrigido** — bugfixes
- 📚 **Documentação** — mudanças em docs
- 🔄 **Impacto** — ações necessárias em projetos existentes
