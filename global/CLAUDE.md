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

## 🤖 Pool Multi-LLM

O harness suporta múltiplos executores. Roteamento 3-tier:
- **Tier 1** — Determinístico: transforms simples, regex, formatação ($0)
- **Tier 2** — Modelo leve (Haiku/Flash): tasks simples, baixa complexidade
- **Tier 3** — Modelo pesado (Sonnet/Opus/Pro): arquitetura, debugging, segurança

Ver `@../model-router/router.md` para detalhes.

---

## 📏 SLAs de Qualidade

- Build verde antes de qualquer commit
- Lighthouse Performance > 90 para interfaces
- Sem vulnerabilidades CRITICAL/HIGH não resolvidas
- Toda mudança em produção: smoke test antes e depois
