# CLAUDE.md — InsightEsfera Global Harness

> **Camada global**: estas regras valem para TODOS os projetos InsightEsfera.
> Cada projeto complementa com seu próprio `CLAUDE.md` local.

---

## ⚙️ Regras de Comportamento (Sempre Enforçadas)

- **Faça o que foi pedido; nada mais, nada menos.**
- NUNCA crie arquivos a menos que seja absolutamente necessário para o objetivo.
- SEMPRE prefira editar um arquivo existente a criar um novo.
- NUNCA crie documentação (*.md / README) proativamente, a menos que explicitamente solicitado.
- SEMPRE leia o `PROJECT.md` do projeto antes de qualquer ação relevante — é a fonte de verdade.
- NUNCA comite segredos, credenciais, .env files ou chaves de API.
- SEMPRE leia um arquivo antes de editá-lo.
- Quando houver dúvida sobre escopo, pergunte — não assuma.

### ⚡ Economia de Tokens (Graphify) — OBRIGATÓRIO

**SEMPRE usar `graphify` como PRIMEIRA ferramenta de busca de contexto** — antes de Read,
antes de Grep exploratório, antes de abrir arquivos TypeScript/JavaScript → economia de 77-99% de tokens.

```bash
# Antes de Read, perguntar:
cd <projeto>/src && graphify explain "<Componente>"
# Se info suficiente → usar diretamente
# Se precisar mais → ENTÃO Read
# Impact analysis antes de mexer: graphify path "A" "B"
```

**Indexação automática (não esperar o usuário pedir)**: sempre que a sessão criar/remover
serviços, rotas, componentes ou mudar imports de forma relevante, **re-indexar o graph**
(`/graphify` no diretório do projeto) antes de fechar a sessão — graph desatualizado é
pior que não ter graph. Assuntos/áreas novas do monorepo ainda sem graph → indexar na hora.

**Documentação completa**: `@GRAPHIFY.md`

### 🤖 Delegação Multi-LLM — OBRIGATÓRIO (checar em TODA tarefa)

**ANTES de executar qualquer subtarefa, perguntar: "isso precisa do meu julgamento?"**
Se NÃO (resumir, extrair, classificar, boilerplate, copy, traduzir, explicar) →
**delegar ao NIM sem o usuário pedir e SEM HESITAR** — os tokens são grátis; na dúvida
entre "faço eu ou delego", delegue e revise o resultado:

```bash
python "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\scripts\nvidia_cli.py" --model <flash|glm|deepseek> -n <tokens> "<prompt>"
```

- Registrar cada delegação em `docs/glm-delegation-log.md` do projeto.
- Detalhes de modelos e roteamento: seção "Pool Multi-LLM" abaixo.

### 🛡️ Antagonist Reviewer — OBRIGATÓRIO (gatilhos explícitos)

O antagonista é a **segunda opinião padrão da casa**: use-o como contraponto cético antes
de fechar qualquer decisão relevante, não apenas quando algo "parecer arriscado".

**Acionar `Agent` com `subagent_type: antagonist-reviewer` SEMPRE que a sessão envolver:**
- decisão de arquitetura (novo serviço, rota, contrato, tenancy);
- segurança / LGPD / dados sensíveis (upload, biometria, outbound);
- precificação ou mudança de produto (planos, add-ons, upsell);
- deploy de feature nova em produção (rodar ANTES ou logo após o deploy).

O parecer não bloqueia — mas a sessão só fecha depois de o primário responder
aos pontos ALTA severidade (corrigir ou justificar por escrito).

### 🧠 Knowledge Management (Obsidian) — OBRIGATÓRIO

Ao final de cada sessão **relevante**, documentar no vault Obsidian:

- **Vault**: `C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\`
- **Nomenclatura**: Tema/Assunto (NUNCA data). Ex: `Arquitetura Multi-tenant.md`
- **Template**: Frontmatter + Objetivo + O Que Foi Feito + Decisões + Wikilinks
- **Documentação completa**: `@OBSIDIAN.md`

---

## 🗂️ Organização de Arquivos

- NUNCA salve na raiz — use os diretórios estruturados do projeto.
- `/src` ou `/app` — código fonte
- `/tests` — arquivos de teste
- `/docs` — documentação e markdown
- `/scripts` — utilitários e scripts
- `/infra` — infraestrutura (IaC, cloud configs)

---

## 🏗️ Arquitetura

- Domain-Driven Design com bounded contexts
- Mantenha arquivos com menos de 500 linhas
- Use interfaces tipadas para todas as APIs públicas
- Prefira imutabilidade — sempre crie novos objetos, nunca mute os existentes
- Valide entradas em todas as fronteiras do sistema

---

## ⚡ Concorrência: 1 MENSAGEM = TODAS AS OPERAÇÕES RELACIONADAS

- Agrupe TODAS as operações em uma única mensagem quando possível
- Leia múltiplos arquivos em paralelo
- Execute buscas em paralelo
- Escreva/edite múltiplos arquivos em uma única bateria

---

## 🔐 Segurança (Antes de Qualquer Commit)

- Sem hardcoded secrets (API keys, senhas, tokens)
- Todas as entradas do usuário validadas
- Prevenção de SQL injection (queries parametrizadas)
- Prevenção de XSS (HTML sanitizado)
- Rate limiting em todos os endpoints
- Mensagens de erro não vazam dados sensíveis
- Gerenciamento de segredos: NUNCA hardcode. Use Secret Manager (GCP) ou `.env` local.

---

## 🧪 Testes

- Cobertura mínima: 80%
- TDD quando aplicável: RED → GREEN → REFACTOR
- Tipos: unit (funções/componentes), integration (API/DB), e2e (fluxos críticos)

---

## 🔄 Workflow de Desenvolvimento

1. **Ler PROJECT.md** — entender contexto e restrições do projeto
2. **Planejar** — identificar dependências e riscos
3. **Implementar** — com testes
4. **Revisar** — verificar segurança, performance, legibilidade
5. **Commitar** — formato convencional: `<tipo>: <descrição>`

### Tipos de commit:
`feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`

---

## 🌩️ Stack InsightEsfera

- **Cloud**: GCP — Cloud Run, Firebase, Firestore, Vertex AI, Secret Manager
- **Frontend**: Next.js, React, TypeScript
- **Backend**: TypeScript (Node.js), Python
- **Database**: Firestore (principal), PostgreSQL (quando necessário)
- **Auth**: Firebase Auth
- **CI/CD**: GitHub Actions + Cloud Build
- **Billing**: Stripe

### Padrões GCP obrigatórios:
- Secrets: NUNCA hardcode — sempre Secret Manager
- Deploy: por serviço (não monolito), rollback individual possível
- Custo: Vertex AI com context cache; Cloud Run com cold-start mitigado
- Multi-tenancy: isolamento `orgs/{orgId}` por padrão; negar cross-org

---

## 🎨 Módulo de Design (Ativar quando necessário)

Para tarefas de UI/UX, ative as regras de design:
- `@../design/craft/RULES.md` — craft universal de interface
- `@../design/design-systems/insight-esfera/DESIGN.md` — sistema de design InsightEsfera

---

## 🤖 Pool Multi-LLM — Delegação Autônoma

O agente primário (Claude Code) **DEVE delegar autonomamente** — sem o usuário pedir — subtarefas de baixa complexidade / sem julgamento a modelos **gratuitos** da NVIDIA NIM. Os tokens são grátis: delegar economiza contexto/custo e ganha velocidade. O primário decide, delega o trabalho braçal e usa o resultado.

**Mecanismo (via Bash):**
```
python "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\scripts\nvidia_cli.py" --model <flash|glm|deepseek> -n <tokens> "<prompt>"
```
A chave vem de `insight-assistant/.env` (gitignored).

**Qual modelo (validado em produção 2026-07-12 — mesma cadeia do NimService):**
- `flash` (deepseek-v4-flash) — **workhorse padrão (~3s)**. Primeira escolha.
- `glm` (glm-5.2) — ~3-25s, resposta limpa. Segunda escolha. (glm-5.1 morreu: HTTP 410.)
- `deepseek` (v4-pro) — só long-context / raciocínio pesado. **Lento (~18-90s)**.
- ~~`kimi`~~ / ~~`nemotron-n`~~ — **404 sem entitlement nesta conta NVIDIA. NÃO usar.**

**DELEGUE** (leitura/transformação/rascunho, sem decisão): resumir log/PDF, extrair/normalizar dados, classificar, gerar boilerplate, rascunho de copy, explicar conceito, traduzir.

**NÃO delegue** (julgamento ou efeito no repo): arquitetura, segurança, refactor multi-arquivo, edição direta de código de produção, decisões técnicas. Isso fica com o primário (Opus/Sonnet).

Ver `@../model-router/router.md` para detalhes e roteamento 3-tier.

---

## 📏 SLAs de Qualidade

- Build verde antes de qualquer commit
- Lighthouse Performance > 90 para interfaces
- Sem vulnerabilidades CRITICAL/HIGH não resolvidas
- Toda mudança em produção: smoke test antes e depois
