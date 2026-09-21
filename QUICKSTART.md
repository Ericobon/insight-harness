# Quickstart — Setup de Projeto com Harness InsightEsfera

Configuração de projeto novo em **< 5 minutos** com todos os padrões ouro.

---

## 1. Setup Inicial (Uma Vez por Projeto)

### 1.1. Copiar Template do CLAUDE.md

```powershell
# No diretório do seu projeto
cp "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-harness\templates\CLAUDE.md.template" ./CLAUDE.md
```

**Editar placeholders**:
- `{{PROJECT_NAME}}` → nome do projeto
- `{{PROJECT_PATH}}` → caminho do projeto
- `{{STACK}}` → ex: "Next.js, TypeScript, Firebase"
- `{{CLOUD_PROVIDER}}` → ex: "GCP"
- `{{DATABASE}}` → ex: "Firestore"
- `{{AUTH_PROVIDER}}` → ex: "Firebase Auth"
- `{{NVIDIA_CLI_PATH}}` → caminho do `nvidia_cli.py` nesta máquina (ex: `C:\...\insight-assistant\scripts\nvidia_cli.py`)

### 1.2. Criar PROJECT.md

```markdown
# PROJECT.md — {{PROJECT_NAME}}

## Missão
[Descrever em 2-3 frases]

## Status Atual
- **Fase**: [MVP | Beta | Produção]
- **Usuários**: [quantidade ou "não lançado"]
- **Deploy**: [URL ou "local-only"]

## Arquitetura
[Diagrama ou descrição de componentes]

## Decisões Relevantes
[Lista cronológica de decisões tomadas]

## Roadmap
[Próximos passos planejados]
```

### 1.3. Setup do Graphify (Projetos TypeScript/JavaScript)

```bash
# Instalar (primeira vez) — pacote PyPI "graphifyy" (dois "y"); expõe o comando `graphify`
pip install graphifyy

# No projeto (AST puro, sem LLM, ~1s)
graphify update src

# Adicionar ao .gitignore
echo "**/graphify-out/" >> .gitignore
```

**Resultado**: pasta `src/graphify-out/` com graph.json e GRAPH_REPORT.md.

### 1.4. Criar Pasta no Obsidian Vault

```powershell
# Criar pasta do projeto no vault
mkdir "C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\Projects\{{PROJECT_NAME}}"
```

---

## 2. Workflow Diário (Sempre)

### 2.1. Antes de Ler Código → Graphify

```bash
cd src
graphify explain "NomeDoComponente"
```

**Só fazer `Read` se graphify não for suficiente.**

### 2.2. Ao Final de Sessão Relevante → Obsidian

```powershell
# Claude cria arquivo seguindo o template
cp "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-harness\templates\obsidian-note.md.template" "C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\Projects\{{PROJECT_NAME}}/{{TEMA}}.md"
```

**Editar placeholders**:
- `{{TITLE}}` → tema/assunto (nunca data)
- `{{PROJECT_TAG}}` → ex: "esferazap"
- `{{LAYER_TAG}}` → ex: "backend" | "frontend" | "infra"
- `{{DOMAIN_TAG}}` → ex: "arquitetura" | "segurança" | "billing"
- `{{DATE_ISO}}` → ex: "2026-06-30"

---

## 3. Práticas Obrigatórias

### ✅ Sempre

1. **Ler PROJECT.md** antes de qualquer ação relevante
2. **Usar graphify** antes de Read em código TypeScript/JavaScript
3. **Documentar no Obsidian** ao final de sessão relevante
4. **Delegar ao NIM** (`nemotron`) subtarefas de baixa complexidade (copy, resumo, boilerplate)
5. **Nunca commitar segredos** (.env, chaves, credenciais)

### ❌ Nunca

1. Criar documentação proativamente (só se explicitamente pedido)
2. Ler código sem consultar graphify primeiro (desperdício de tokens)
3. Usar data/dia em nome de arquivo Obsidian (usar tema/assunto)
4. Hardcode de secrets (sempre Secret Manager ou `.env` local)
5. Delegar decisões técnicas ao NIM (arquitetura, segurança, refactor)

---

## 4. Cheatsheet de Comandos

### Graphify

```bash
# Explicar componente
cd src && graphify explain "ComponenteOuServiço"

# Path entre componentes (impact analysis)
graphify path "ComponenteA" "ComponenteB"

# Ver métricas e god nodes
cat src/graphify-out/GRAPH_REPORT.md

# Regenerar graph (após mudanças grandes)
graphify update src          # incremental; use --force se um refactor deletou código
```

### NIM (Delegação Multi-LLM)

```powershell
# Comando completo (workhorse = nemotron)
python "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\scripts\nvidia_cli.py" --model nemotron -n 2000 "resuma este log: ..."

# Modelos: nemotron (padrão ~0.7-2.6s) | glm (glm-5.3, 2ª) | gpt (gpt-oss-20b, rápido) | kimi/deepseek (long-context, lento)
# Catálogo gira — se der 410/404, rode: nvidia_cli.py --list-models
```

### Obsidian

```powershell
# Criar nota manualmente (ou via Write do Claude)
notepad "C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\Projects\{{PROJECT_NAME}}\{{TEMA}}.md"
```

---

## 5. Exemplo Completo (EsferaZap)

### CLAUDE.md

```markdown
# CLAUDE.md — EsferaZap

## ⚡ Economia de Tokens
**SEMPRE usar `graphify` antes de ler arquivos** → economia de tokens que escala com o codebase (~2-3x pequeno, 90%+ grande; `graphify benchmark` dá o real).

\`\`\`bash
cd apps/esferazap-api/src && graphify explain "LeadService"
\`\`\`

**Graphs disponíveis**: shared-types (80 nodes), esferazap-api (560), backend (592), dashboard (598).

## Missão
SaaS B2B multi-tenant de agentes de IA (WhatsApp/Instagram/web). Painel em nously.insightesfera.io.

## Princípios Não Negociáveis
1. **Isolamento multi-tenant org-scoped** — orgs/{orgId}
2. **Não quebrar o motor live** — backend (assistente pessoal) em produção
3. **Segredos** — só em Secret Manager / .env local
4. **LGPD** — consentimento versionado, opt-out, proveniência

## Knowledge Management (Obsidian)
- **Vault**: C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\
- **Projeto**: Projects/EsferaSaaS/
- **Docs**: @insight-harness/global/OBSIDIAN.md
```

### Obsidian Note (Exemplo)

```markdown
---
tags: [esferazap, backend, arquitetura, multi-tenant]
created: 2026-06-30
updated: 2026-06-30
project: EsferaZap
status: ativo
---

# Arquitetura Multi-tenant EsferaZap

## 🎯 Objetivo
Garantir isolamento org-scoped em todas as queries e rules Firestore.

## 📋 O Que Foi Feito
- Auditadas rules para negar cross-org
- Implementado path orgs/{orgId}/leads
- Adicionado orgId em todos os contratos

## 🧭 Decisões Técnicas

### Decisão 1: Org-of-one para Plano Pessoal
**Contexto**: Motor live usa uid como tenant; B2B usa orgId.
**Solução**: orgId = uid para planos pessoais (compatibilidade).
**Trade-offs**: Requer migração se usuário pessoal virar org multi-user.

## 🔗 Links Relacionados
- [[Firestore Rules Audit Pattern]]
- [[Pipeline de Leads B2B]]
```

---

## 6. Troubleshooting

### Graphify não funciona

```bash
# Reinstalar (pacote PyPI é "graphifyy", com dois "y")
pip install --force-reinstall graphifyy

# Verificar instalação
graphify --version

# Se erro "graphify not found"
which graphify  # ou "where graphify" no Windows
```

### NIM não funciona

```powershell
# Verificar chave NIM
cat "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\.env" | Select-String "NVIDIA_API_KEY"

# Testar diretamente (workhorse)
python "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\scripts\nvidia_cli.py" --model nemotron -n 100 "teste"

# 410/404? o catálogo da chave girou — rode --list-models e valide contra /v1/models.
```

### Obsidian não sincroniza

- Vault é **local-first** (não sincroniza automaticamente)
- Se usar Obsidian Sync: verificar settings do app
- Se usar Git: `cd vault && git pull && git push`

---

## 7. Recursos

- **Harness global**: `C:\Users\Boni\Desktop\projects\Insight-esfera\insight-harness\global\CLAUDE.md`
- **Graphify docs**: `@insight-harness/global/GRAPHIFY.md`
- **Obsidian docs**: `@insight-harness/global/OBSIDIAN.md`
- **Pool Multi-LLM**: `@insight-harness/model-router/router.md`
- **Templates**: `@insight-harness/templates/`

---

**Tempo total de setup**: ~5 minutos para projeto novo.
**ROI**: economia de tokens que escala com o codebase (graphify) + knowledge base persistente (Obsidian).
