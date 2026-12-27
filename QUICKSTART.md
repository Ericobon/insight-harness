# Quickstart — Setup de Projeto com Harness InsightEsfera

Projeto novo (ou existente) pronto para **Claude Code + Codex** em ~5 minutos.

---

## 0. Pré-requisitos (uma vez por máquina)

| Ferramenta | Para quê | Checar |
|---|---|---|
| Node 20+ | CLI `harness` e `npx skills` | `node --version` |
| Git + `gh` logado | ler o repo privado do harness | `gh auth status` |
| Claude Code e/ou Codex CLI | executores | `claude --version` / `codex --version` |
| Este repo clonado | catálogo, templates, CLI | `C:\Users\Boni\Desktop\projects\Insight-esfera\insight-harness` |

```powershell
cd C:\Users\Boni\Desktop\projects\Insight-esfera\insight-harness
npm install          # uma vez: dependência do CLI (parser YAML)
npm link             # opcional: deixa o comando `harness` disponível em qualquer pasta
```

Sem `npm link`, use `node <harness>\bin\harness.mjs` no lugar de `harness` nos exemplos abaixo.

> O repo `Ericobon/insight-harness` é **privado**: só funciona para quem tem acesso a ele no GitHub.

---

## 1. Projeto novo

### 1.1. `harness init`

```powershell
cd C:\...\meu-projeto
harness init                 # detecta a stack, mostra os bundles e pergunta quais instalar
harness init --dry-run       # só mostra o que faria
harness init --yes --stack "Next.js, Firebase" --gcp-project meu-gcp   # sem perguntas
harness init --bundles gcp-firebase,data --agents tech-lead            # escolha explícita
```

Exemplo de detecção:

```
  [x] core              Base de qualquer projeto…              ← sempre incluído
  [x] gcp-firebase      Deploy no Cloud Run, Firebase Hosting…  ← arquivo firebase.json
  [ ] marketing         Pesquisa de mercado, copy…
  [x] data              Coleta (scraping) e análise de dados…   ← dependência @google-cloud/bigquery
```

O `init` cria os arquivos que faltam (**nunca sobrescreve** sem `--force`), instala as skills e os
agentes dos bundles, inclusive skills de terceiros na versão revisada (`pin`), confere se cada skill
foi mesmo instalada e grava o `.harness.json`. Para ver o catálogo: `harness list`.

O que ele cria:

```
meu-projeto/
├── AGENTS.md              ← constituição ÚNICA (Codex lê direto)
├── CLAUDE.md              ← só "@AGENTS.md" + o que é exclusivo do Claude Code
├── PROJECT.md             ← fonte de verdade (objetivos, decisões, dados)
├── .harness.json          ← bundles instalados + hash dos arquivos gerenciados (versionar!)
├── skills-lock.json       ← origem e versão de cada skill instalada
├── .agents/skills/        ← skills — FONTE ÚNICA (Codex lê direto)
├── .claude/
│   ├── skills/            ← cópia de .agents/skills (sincronizada no início de cada sessão)
│   ├── agents/            ← subagentes
│   ├── settings.json      ← permissões + hooks (damage-control, sync de skills)
│   ├── harness/           ← guard.mjs (Claude Code E Codex) + sync-skills.mjs
│   └── damage-control-rules.json   ← regras do projeto, aplicadas pelo guard
├── .codex/
│   ├── config.toml        ← sandbox, aprovação, hook do guard
│   └── agents/            ← os mesmos agentes no formato do Codex (gerados do .md)
└── .github/workflows/harness-doctor.yml   ← só com --ci
```

Os hooks são Node, sem dependências: funcionam no Windows, Linux, macOS e em sessões na nuvem.
Os agentes do harness são gerados nos dois formatos: `.claude/agents/<nome>.md` e
`.codex/agents/<nome>.toml`. Agente sem ferramenta de escrita nem shell roda no Codex com
`sandbox_mode = "read-only"`. O modelo não é traduzido, então o Codex usa o modelo da sessão.

> `templates/setup.ps1` continua funcionando: hoje é um atalho para `harness init --yes`.

### 1.2. Preencher, conferir e commitar

1. `PROJECT.md` — missão, arquitetura, decisões, fontes de dados.
2. `AGENTS.md` — missão e princípios não negociáveis.
3. `harness doctor` — tem que terminar com **0 erro(s)**.
4. `git add . && git commit -m "chore: setup insight-harness"`.

### 1.3. Primeira sessão em cada executor

- **Claude Code:** abra no projeto. O hook `SessionStart` sincroniza `.agents/skills` → `.claude/skills`.
- **Codex:** na primeira execução, **aprove o projeto e os hooks** quando o Codex pedir. Sem isso ele
  ignora `.codex/config.toml` e o damage-control não roda.

---

## 2. Manter atualizado

| Quero… | Comando / ação |
|---|---|
| Trazer a versão nova do harness para o projeto | `harness update` |
| Ver se o projeto está saudável / desatualizado | `harness doctor` (exit 1 se houver erro — serve para CI) |
| Rodar o doctor em todo PR (GitHub Actions) | `harness init --ci` + secret `HARNESS_TOKEN` (token só-leitura do insight-harness) |
| Adicionar um bundle depois | `harness init --bundles <nome>` |
| Adicionar uma skill ao harness | criar `skills/<nome>/SKILL.md`, listar no bundle em `bundles.yaml`, `npm test`, push |
| Mudar a `description` de uma skill do `core` | `npm run eval:skills` antes e depois: mede se ela dispara quando deve. Gasta a assinatura |
| Criar skill **só deste projeto** | criar em `.agents/skills/<nome>/SKILL.md` (nunca em `.claude/skills`) |
| Aprovar skill de terceiro | revisar scripts/rede/segredos, adicionar em `external` no `bundles.yaml` com `pin` |

**Como o `update` decide** o que substituir. Vale para os arquivos copiados do harness: `guard.mjs`,
`sync-skills.mjs` e agentes (`.claude/agents/*.md` e a versão Codex `.codex/agents/*.toml`). O `.harness.json` guarda o hash de cada um no momento da cópia.

| Situação do arquivo no projeto | O que acontece |
|---|---|
| Não existe | é criado |
| Igual ao harness | nada |
| Intacto desde a última cópia, e o harness mudou | **atualizado** |
| Editado no projeto | **mantido**, com aviso (`--force` substitui; revise o diff) |

Templates (`AGENTS.md`, `settings.json`, `.codex/config.toml`…) pertencem ao projeto depois de criados.
O `update` nunca toca neles, com uma exceção: se o hook ainda chama `guard.ps1`/`sync-skills.ps1` (versão
antiga, só Windows), o `update` troca só essa linha para a versão Node e apaga o `.ps1`, se ele estava
intacto. Quem aponta o que falta neles é o `doctor`. As skills são atualizadas
pelo `npx skills update`, que roda dentro do `harness update` (pule com `--no-skills`).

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
e sem frontmatter a skill nunca dispara. O `npm test` do harness confere que todo item do
`bundles.yaml` existe.

### 2.1. Migrar um projeto que já tem harness antigo

Comece pelo diagnóstico, num branch próprio (`git switch -c chore/harness-v3`):

```powershell
harness doctor        # lista tudo que está fora do padrão, com a correção sugerida
```

O `doctor` aponta problemas que exigem decisão humana, e por isso a correção é manual:
1. **Acentos corrompidos (`encoding`).** Projetos antigos têm `.claude/` e `.agents/` duplicados, e
   cópias geradas pelo PowerShell 5.1 ficam com `Ã§`, `Ã£`, `â€”`. A cópia sem corrupção é a fonte.
2. **Skills (`skills`, `paridade`).** A fonte boa vai para `.agents/skills/` (só `SKILL.md`
   maiúsculo, com frontmatter). Skills idênticas às do harness: apague e reinstale com
   `harness init --bundles …`, assim elas passam a receber atualizações.
3. **Legado (`legado`).** Apague `.agents/agents/`, `.agents/harness/` e `.agents/config.toml`
   (porte MCPs e `network_access` para `.codex/config.toml`).
4. **Constituição (`constituicao`).** A parte universal do `CLAUDE.md` vai para o `AGENTS.md`. O
   `CLAUDE.md` fica `@AGENTS.md` + o que é exclusivo do Claude Code.
5. **`settings.json` (`claude`).** Mantenha as regras específicas do projeto e acrescente o que o
   doctor apontar (SessionStart, timeouts em segundos, git restrito).

Depois:

```powershell
harness init --bundles <os do projeto> --no-skills   # completa arquivos faltantes e registra os bundles
harness update --no-skills                           # passa a gerenciar guard/sync/agentes idênticos ao harness
harness doctor                                       # 0 erro(s)
```

Agentes que o projeto personalizou (diferentes do harness) **não** passam a ser gerenciados: o
harness nunca mexe neles. Exemplo real: a migração do saas_ambiente (`chore/harness-v3`).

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
4. **Delegar** subtarefas sem julgamento: texto público ao NIM (`nemotron`), o resto ao `haiku-worker`
5. **Nunca commitar segredos** (.env, chaves, credenciais)

### ❌ Nunca

1. Criar documentação proativamente (só se explicitamente pedido)
2. Ler código sem consultar graphify primeiro (desperdício de tokens)
3. Usar data/dia em nome de arquivo Obsidian (usar tema/assunto)
4. Hardcode de secrets (sempre Secret Manager ou `.env` local)
5. Delegar decisões técnicas ao NIM (arquitetura, segurança, refactor)
6. Mandar ao NIM código privado, dado do dono, de cliente ou lead, e-mail, conta, chave ou estudo próprio: a NVIDIA guarda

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
python "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\scripts\nvidia_cli.py" --model nemotron -n 2000 "resuma este artigo público: ..."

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
