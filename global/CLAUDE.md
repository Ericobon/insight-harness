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

**SEMPRE usar `graphify` ANTES de ler arquivos TypeScript/JavaScript** → economia de 77-99% de tokens.

```bash
# Antes de Read, perguntar:
cd <projeto>/src && graphify explain "<Componente>"
# Se info suficiente → usar diretamente
# Se precisar mais → ENTÃO Read
```

**Documentação completa**: `@GRAPHIFY.md`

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
python "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\scripts\nvidia_cli.py" --model <glm|kimi|deepseek> -n <tokens> "<prompt>"
```
A chave vem de `insight-assistant/.env` (gitignored). No terminal do usuário existem os atalhos `glm` / `kimi` / `deepseek`.

**Qual modelo (medido):**
- `glm` (glm-5.1) — **workhorse padrão (~3s)**. Primeira escolha para subtarefa rápida.
- `kimi` (kimi-k2.6) — ~4s, alternativa. Temperatura baixa é obrigatória (já é default 0.2); degenera em temp alta.
- `deepseek` (v4-pro) — só para long-context / raciocínio de código pesado. É **lento (~90s)**; nunca para tarefa rápida.

**DELEGUE** (leitura/transformação/rascunho, sem decisão): resumir log/PDF, extrair/normalizar dados, classificar, gerar boilerplate, rascunho de copy, explicar conceito, traduzir.

**NÃO delegue** (julgamento ou efeito no repo): arquitetura, segurança, refactor multi-arquivo, edição direta de código de produção, decisões técnicas. Isso fica com o primário (Opus/Sonnet).

Ver `@../model-router/router.md` para detalhes e roteamento 3-tier.

---

## 📏 SLAs de Qualidade

- Build verde antes de qualquer commit
- Lighthouse Performance > 90 para interfaces
- Sem vulnerabilidades CRITICAL/HIGH não resolvidas
- Toda mudança em produção: smoke test antes e depois
