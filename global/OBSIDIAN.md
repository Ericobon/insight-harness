# Obsidian — Knowledge Management (Padrão Ouro)

## 🧠 Regra Obrigatória

**Ao final de cada sessão relevante**, documentar no vault Obsidian do usuário.

## Configuração

- **Vault**: `C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\`
- **Pasta de projetos**: `Projects/`
- **Pasta do projeto atual**: definida no `CLAUDE.md` do projeto (ex: `Projects/EsferaSaaS/`)

## Regras de Nomenclatura

### ✅ SEMPRE usar tema/assunto

```
Arquitetura Multi-tenant EsferaZap.md
Integração Meta WhatsApp Cloud API.md
Pipeline de Leads B2B.md
Obsidian Integration Pattern.md
```

### ❌ NUNCA usar data/dia

```
Sessão 2026-06-30.md          ← ERRADO
Reunião 30 de Junho.md        ← ERRADO
Log do Dia.md                 ← ERRADO
```

**Razão**: buscar por "quando foi aquela sessão sobre multi-tenant?" é impossível. Buscar por "multi-tenant" funciona.

## Template Obrigatório

Todo arquivo no Obsidian deve seguir este template:

```markdown
---
tags: [<projeto>, <domínio>, <tipo>]
created: <data-iso>
updated: <data-iso>
project: <nome-do-projeto>
status: <ativo|arquivado|planejado>
---

# <Título Descritivo>

## 🎯 Objetivo
[Por que esta sessão aconteceu? Qual problema foi resolvido?]

## 📋 O Que Foi Feito
[Lista objetiva de entregas/mudanças]

- Item 1
- Item 2
- ...

## 🧭 Decisões Técnicas
[Decisões relevantes tomadas e suas justificativas]

### Decisão 1: [Título]
**Contexto**: [Por quê?]  
**Solução**: [O quê?]  
**Trade-offs**: [Quais alternativas foram descartadas e por quê?]

## 🔗 Links Relacionados
[Wikilinks para outras notas do vault]

- [[Nota Relacionada 1]]
- [[Nota Relacionada 2]]

## 📎 Referências
[Links externos, PRs, commits, docs]

- PR #123
- Commit abc123
- Doc: https://...

## ⏭️ Próximos Passos
[O que ficou pendente ou próximo trabalho planejado]

- [ ] Tarefa 1
- [ ] Tarefa 2
```

## Quando Documentar

### ✅ Sessões RELEVANTES (documentar)

- Decisões de arquitetura
- Resolução de bugs complexos
- Integrações com serviços externos
- Mudanças de schema/database
- Deploys relevantes
- Refactorings grandes
- Descobertas técnicas importantes
- Setup de ferramentas/workflows

### ❌ Sessões TRIVIAIS (pular)

- Typo fixes
- Mudanças de copy/texto
- Ajustes de estilo/CSS simples
- Comandos pontuais (ex: "me mostra o status git")
- Perguntas respondidas sem código

**Regra de ouro**: Se você não consultaria esta sessão daqui 1 mês, não vale documentar.

## Fluxo de Documentação

### 1. No Final da Sessão

```bash
# Claude cria o arquivo seguindo o template
Write: C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\Projects\<Projeto>\<Tema>.md
```

### 2. Usar Wikilinks

```markdown
Esta decisão complementa [[Arquitetura Multi-tenant EsferaZap]].
Ver também [[Pipeline de Leads B2B]] para contexto de funil.
```

**Obsidian resolve wikilinks automaticamente** — não precisa path completo, só `[[Título]]`.

### 3. Tags Consistentes

```yaml
tags: [esferazap, backend, arquitetura, multi-tenant]
tags: [esferazap, frontend, ui, dashboard]
tags: [harness, tooling, graphify]
```

**Hierarquia de tags:**
- Nível 1: projeto (`esferazap`, `harness`, `cnpj_etl`)
- Nível 2: camada (`backend`, `frontend`, `infra`, `tooling`)
- Nível 3: domínio (`arquitetura`, `segurança`, `billing`, `auth`)
- Nível 4: específico (`multi-tenant`, `graphify`, `obsidian`)

## Exemplo Real (EsferaZap)

**Arquivo**: `Projects/EsferaSaaS/Obsidian Integration Pattern.md`

```markdown
---
tags: [esferazap, harness, tooling, knowledge-management]
created: 2026-06-30
updated: 2026-06-30
project: EsferaZap
status: ativo
---

# Obsidian Integration Pattern

## 🎯 Objetivo
Estabelecer padrão de documentação persistente entre sessões via Obsidian vault, substituindo docs temporários em /docs/*.md por knowledge base estruturado com wikilinks e tags.

## 📋 O Que Foi Feito

- Criado template Obsidian obrigatório com frontmatter
- Definida regra de nomenclatura (tema/assunto, nunca data)
- Adicionada seção no CLAUDE.md com auto-trigger
- Documentado em `docs/obsidian-integration.md` (fonte de verdade)

## 🧭 Decisões Técnicas

### Decisão 1: Tema/Assunto em vez de Data
**Contexto**: Buscar "quando foi aquela sessão?" é impossível; buscar "multi-tenant" funciona.  
**Solução**: Nomenclatura por assunto (`Arquitetura Multi-tenant.md`), nunca data (`Sessão 2026-06-30.md`).  
**Trade-offs**: Exige pensar no título; não permite cronologia imediata (mas frontmatter `created` resolve).

### Decisão 2: Template Obrigatório
**Contexto**: Docs sem estrutura viram dump de texto impossível de reusar.  
**Solução**: Template com Objetivo, O Que Foi Feito, Decisões, Links, Próximos Passos.  
**Trade-offs**: Mais upfront (30s extras), mas retorno eterno (buscar/linkar/reusar).

## 🔗 Links Relacionados

- [[CLAUDE.md Padrão Ouro]] — referencia esta integração
- [[Graphify Pattern]] — outro padrão de economia de tokens

## 📎 Referências

- Doc fonte: `saas_ambiente/docs/obsidian-integration.md`
- Vault: `C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\`

## ⏭️ Próximos Passos

- [ ] Adicionar ao harness universal (insight-harness)
- [ ] Template automático em `templates/obsidian-note.md`
- [ ] Script PowerShell para criar nota via CLI
```

## Integração com Claude Code

### Auto-trigger no CLAUDE.md

Adicionar ao `CLAUDE.md` de cada projeto:

```markdown
## Knowledge Management (Obsidian)

**OBRIGATÓRIO**: Ao final de cada sessão relevante, documentar no vault Obsidian.

- **Vault**: `C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\`
- **Projeto**: `Projects/<NomeDoProjeto>/`
- **Regra de nomenclatura**: Tema/Assunto (NUNCA data/dia). Ex: `Arquitetura Multi-tenant.md`, não `Sessão 2026-06-30.md`.
- **Template**: Frontmatter + Objetivo + O Que Foi Feito + Decisões + Wikilinks + Tags.
- **Documentação completa**: `@insight-harness/global/OBSIDIAN.md`
```

### Workflow Automático

Claude deve:

1. Ao final da sessão, perguntar: "Esta sessão foi relevante para documentar?"
2. Se sim → criar arquivo seguindo o template
3. Usar wikilinks para conectar com notas existentes
4. Tags consistentes

**Não precisa pedir permissão ao usuário** — é obrigatório se a sessão foi relevante.

## Vault do Usuário (Érico)

```
C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\
├── Projects/
│   ├── EsferaSaaS/          ← EsferaZap (este projeto)
│   ├── InsightAssistant/    ← Assistente pessoal
│   ├── CNPJ_ETL/            ← Pipeline dados públicos
│   └── Harness/             ← insight-harness
├── Areas/                   ← Temas recorrentes (ex: GCP, Multi-tenant)
├── Resources/               ← Referências externas (papers, docs)
└── Archive/                 ← Notas obsoletas
```

**Estrutura PARA (Projects, Areas, Resources, Archive)** — Obsidian segue este padrão.

## Benefícios (Por Que Obsidian?)

1. **Wikilinks** → conectar decisões de diferentes sessões
2. **Tags** → filtrar por projeto/domínio/tipo
3. **Graph view** → visualizar dependências entre decisões
4. **Busca full-text** → "onde decidimos usar Baileys?" → acha em segundos
5. **Markdown puro** → versionável, portável, grep-ável
6. **Local-first** → zero vendor lock-in

## Exemplo de Query (Obsidian Search)

```
# Todas as decisões de arquitetura do EsferaZap
tag:#esferazap tag:#arquitetura

# Tudo relacionado a multi-tenant
[[Multi-tenant]]

# Pendências de todas as sessões
file:Projects/EsferaSaaS/ "Próximos Passos"
```

---

**Fonte de verdade**: `saas_ambiente/docs/obsidian-integration.md` (EsferaZap)
