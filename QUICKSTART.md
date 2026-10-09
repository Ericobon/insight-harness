# Quickstart — Setup de Projeto com Harness InsightEsfera

Projeto novo (ou existente) pronto para **Claude Code + Codex** em ~5 minutos.

---

## 0. Pré-requisitos (uma vez por máquina)

| Ferramenta | Para quê | Checar |
|---|---|---|
| Node 20+ | `npx skills` (instalador de skills) | `node --version` |
| Git + `gh` logado | ler o repo privado do harness | `gh auth status` |
| Claude Code e/ou Codex CLI | executores | `claude --version` / `codex --version` |
| Este repo clonado | templates e `setup.ps1` | `C:\Users\Boni\Desktop\projects\Insight-esfera\insight-harness` |

> O repo `Ericobon/insight-harness` é **privado**: só funciona para quem tem acesso a ele no GitHub.

---

## 1. Setup Inicial (Uma Vez por Projeto)

### 1.1. Rodar o setup

```powershell
$H = "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-harness"

# Ver o que seria criado, sem gravar nada
& "$H\templates\setup.ps1" -ProjectPath "C:\...\meu-projeto" -ProjectName "MeuProjeto" -DryRun

# Rodar de verdade (core = git-workflow + security-review entra sempre)
& "$H\templates\setup.ps1" -ProjectPath "C:\...\meu-projeto" -ProjectName "MeuProjeto" `
    -Stack "Next.js, TypeScript, Firebase" -GcpProject "meu-projeto-gcp" `
    -Skills cloud-run-deploy,firebase-custom-domain
```

**Nunca sobrescreve** arquivo existente (`-Force` para forçar), então pode rodar em projeto já
configurado para completar o que falta. `-NoSkills` pula a instalação de skills.

O que ele cria:

```
meu-projeto/
├── AGENTS.md              ← constituição ÚNICA (Codex lê direto)
├── CLAUDE.md              ← só "@AGENTS.md" + o que é exclusivo do Claude Code
├── PROJECT.md             ← fonte de verdade (objetivos, decisões, roadmap)
├── skills-lock.json       ← quais skills vieram do harness e em que versão (hash)
├── .agents/skills/        ← skills — FONTE ÚNICA (Codex lê direto)
├── .claude/
│   ├── skills/            ← cópia de .agents/skills (sincronizada no início de cada sessão)
│   ├── agents/            ← subagentes do projeto
│   ├── settings.json      ← permissões + hooks (damage-control, sync de skills)
│   ├── harness/guard.ps1  ← damage-control (usado pelo Claude Code E pelo Codex)
│   └── damage-control-rules.yaml
└── .codex/config.toml     ← sandbox, aprovação, hook do guard
```

### 1.2. Escolher as skills

Consulte `bundles.yaml` no harness: cada bundle diz **quando** faz sentido (`detect`) e quais skills
traz. Instale só o que o projeto usa:

```powershell
# Ver tudo que o harness oferece
npx skills add Ericobon/insight-harness --list

# Instalar skills do harness (no diretório do projeto)
npx skills add Ericobon/insight-harness -a claude-code -a codex --copy -y -s web-scraping -s porkbun-dns

# Skills de terceiros aprovadas (ver "external" no bundles.yaml), ex.: marketing → LinkedIn
npx skills add Jakeschincariol/linkedin-agent-skill -a claude-code -a codex --copy -y -s li-post -s li-human
```

- **`--copy` é obrigatório no Windows.** Sem ele, o instalador cria uma *junction* com caminho
  absoluto e o git grava uma segunda cópia, que diverge quando alguém clona o projeto.
- O instalador **ignora nome errado sem avisar**. Confira com `npx skills list`.
- Skill de terceiro só entra no projeto se estiver no `bundles.yaml` (já revisada).

### 1.3. Preencher e commitar

1. `PROJECT.md` — missão, arquitetura, decisões.
2. `AGENTS.md` — missão e princípios não negociáveis (placeholders em português).
3. `git add . && git commit -m "chore: setup insight-harness"`.

### 1.4. Primeira sessão em cada executor

- **Claude Code:** abra no projeto. O hook `SessionStart` sincroniza `.agents/skills` → `.claude/skills`.
- **Codex:** na primeira execução, **aprove o projeto e os hooks** quando o Codex pedir. Sem isso ele
  ignora `.codex/config.toml` e o damage-control não roda.

---

## 2. Manter atualizado

| Quero… | Comando / ação |
|---|---|
| Atualizar as skills do projeto com a versão nova do harness | `npx skills update -p -y` |
| Adicionar uma skill ao harness | criar `skills/<nome>/SKILL.md` com `metadata.bundle` + `tags`, listar em `bundles.yaml`, push |
| Criar skill **só deste projeto** | criar em `.agents/skills/<nome>/SKILL.md` (nunca em `.claude/skills`) |
| Aprovar skill de terceiro | revisar scripts/rede/segredos, adicionar em `external` no `bundles.yaml` com `pin` (commit) |
| Atualizar guard/settings num projeto existente | `setup.ps1 ... -NoSkills -Force` (⚠ sobrescreve; revise o diff antes de commitar) |

**Anatomia mínima de uma skill do harness** (padrão aberto [agentskills.io](https://agentskills.io)):

```yaml
---
name: minha-skill                 # = nome da pasta, minúsculas e hífens
description: O que faz e QUANDO usar (é isso que dispara a skill automaticamente).
metadata:
  bundle: gcp-firebase            # deve bater com bundles.yaml
  tags: "deploy, cloud-run"
---
```

O arquivo tem que se chamar exatamente `SKILL.md`. `skill.md` minúsculo não é encontrado no Linux/CI,
e sem frontmatter a skill nunca dispara.

### 2.1. Migrar um projeto que já tem harness antigo

O `setup.ps1` **pula** o que já existe, então num projeto antigo ele só completa o que falta.
O resto é migração manual, sempre num branch próprio (`git switch -c chore/harness-v3`):

1. **Descobrir qual cópia é a boa.** Projetos antigos têm `.claude/` e `.agents/` duplicados. Cópias
   geradas pelo PowerShell 5.1 costumam estar com **acentos corrompidos** (`Ã§`, `Ã£`, `â€”`).
   Procure com `grep -rl "Ã" .agents .claude`. A cópia sem corrupção é a fonte.
2. **Skills:** a fonte boa vai para `.agents/skills/` (só `SKILL.md` maiúsculo, com frontmatter).
   Apague `.claude/skills/<nome>` das skills locais: o hook `sync-skills.ps1` recria a cópia.
3. **Agentes:** ficam só em `.claude/agents/`. Apague `.agents/agents/`, que nenhum executor lê.
4. **Codex:** `.agents/config.toml` → apagar. Rode o setup para criar `.codex/config.toml` e porte
   para ele o que era específico do projeto (MCPs, `network_access`).
5. **Claude Code:** compare `.claude/settings.json` com `templates/.claude-template/settings.json`.
   Mantenha as regras específicas do projeto (deny de serviço protegido, hooks extras) e acrescente
   o `SessionStart`, os timeouts em segundos e o `-NoProfile`.
6. **Constituição:** a parte universal do `CLAUDE.md` (missão, princípios, stack, regras) vai para o
   `AGENTS.md`. O `CLAUDE.md` fica `@AGENTS.md` + o que for exclusivo do Claude Code.
7. **Rodar** `setup.ps1 -ProjectPath . -ProjectName X -NoSkills` para completar o que faltar
   (guard, sync, `.gitignore`).
8. **Validar:** abrir o Claude Code (o sync deve rodar sem aviso de conflito), `npx skills list`,
   `grep -rl "Ã" .agents .claude` (tem que voltar vazio), e no Codex aprovar o projeto e os hooks.

---

## 3. Extras opcionais

### 3.1. Setup do Graphify (Projetos TypeScript/JavaScript)

```bash
# Instalar (primeira vez) — pacote PyPI "graphifyy" (dois "y"); expõe o comando `graphify`
pip install graphifyy

# No projeto (AST puro, sem LLM, ~1s)
graphify update src

# Adicionar ao .gitignore
echo "**/graphify-out/" >> .gitignore
```

**Resultado**: pasta `src/graphify-out/` com graph.json e GRAPH_REPORT.md.

### 3.2. Criar Pasta no Obsidian Vault

```powershell
# Criar pasta do projeto no vault
mkdir "C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\Projects\{{PROJECT_NAME}}"
```

---

## 4. Workflow Diário (Sempre)

### 4.1. Antes de Ler Código → Graphify

```bash
cd src
graphify explain "NomeDoComponente"
```

**Só fazer `Read` se graphify não for suficiente.**

### 4.2. Ao Final de Sessão Relevante → Obsidian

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

## 5. Práticas Obrigatórias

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

## 6. Cheatsheet de Comandos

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

## 7. Exemplo (AGENTS.md do EsferaZap)

### AGENTS.md

```markdown
# AGENTS.md — EsferaZap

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

## 8. Troubleshooting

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

## 9. Recursos

- **Harness global**: `C:\Users\Boni\Desktop\projects\Insight-esfera\insight-harness\global\CLAUDE.md`
- **Graphify docs**: `@insight-harness/global/GRAPHIFY.md`
- **Obsidian docs**: `@insight-harness/global/OBSIDIAN.md`
- **Pool Multi-LLM**: `@insight-harness/model-router/router.md`
- **Templates**: `@insight-harness/templates/`

---

**Tempo total de setup**: ~5 minutos para projeto novo.
**ROI**: economia de tokens que escala com o codebase (graphify) + knowledge base persistente (Obsidian).
