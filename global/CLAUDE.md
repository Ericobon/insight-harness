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

> **Placeholders do harness resolvem contra o PROJECT.md.** Arquivos reutilizáveis (agents/, skills/, rules/) usam placeholders — `<GCP_PROJECT>`, `<SERVICE>`, `<SERVICE_LEGADO>`, `<REGION>` — em vez de nomes fixos de projeto. Ordem para resolvê-los:
> 1. **`PROJECT.md` → seção "Infra & Deploy Targets"** (fonte canônica).
> 2. **Inspeção do repo** (fallback só p/ valores técnicos): `gcloud config get-value project`, `firebase use`, workspaces do `package.json`, `cloudbuild.yaml`.
> 3. **Perguntar ao usuário** (último recurso).
>
> **Regra dura:** valor de *negócio* — em especial qual serviço fatura e **não pode ser tocado** (`<SERVICE_LEGADO>`) — **não se auto-descobre**. Se não estiver declarado no `PROJECT.md`, **pergunte antes de qualquer deploy** em vez de assumir. Nunca deploye/altere um serviço cuja criticidade você não confirmou.
- NUNCA comite segredos, credenciais, .env files ou chaves de API.
- SEMPRE leia um arquivo antes de editá-lo.
- Quando houver dúvida sobre escopo, pergunte — não assuma.

### ⚡ Economia de Tokens (Graphify) — RECOMENDADO (quando compensa)

**Use `graphify` para busca estrutural de contexto** — mapear arquitetura, impact analysis antes
de refactor, descobrir quem usa/é afetado por algo, explorar codebase desconhecida. **Não é
obrigatório em toda tarefa**: o ganho medido é ~2.5-2.8x nos projetos foco (não os "90%+" que só
aparecem em codebase de 500+ nós). Vale mais em **exploração ampla / codebase grande / refactor**;
para editar um arquivo já conhecido, Read direto. Tool real: CLI Python `graphifyy`
(`pip install graphifyy`) — NÃO npm; `graphify scan` não existe.

```bash
# Ligar um projeto (uma vez, na raiz): graphify update .   (AST puro, sem LLM, 2 a 13s; extrai TS/JS E Python)
# Explorar antes de Read:  graphify explain "<Componente>"
# Impact analysis:         graphify path "A" "B"  |  graphify affected "X"
# Economia real no projeto: graphify benchmark
```

**O mapa se atualiza sozinho** onde os hooks da máquina estão instalados (`global/harness/graph-index.mjs`): ao abrir a sessão e
ao fim de cada tarefa, se o código mudou, em segundo plano e sem IA. Só vale para projeto que já tem mapa na raiz. Sem o hook,
rode `graphify update .` antes de fechar: mapa desatualizado engana. Não ligar em projeto pequeno, que não vai consultá-lo.

**Documentação completa**: `@GRAPHIFY.md`

### 🧹 Contexto: resumir aos 80% e seguir — AUTOMÁTICO

O Claude Code resume a conversa sozinho e continua a tarefa. Para isso, ninguém precisa dar `/clear`, nem o usuário nem
outro agente. O limite fica em `global/settings.json` (vale depois de copiado para `~/.claude/settings.json`): janela de 250 mil
tokens e resumo em 80% dela, 200 mil. Conversa parada por cerca de 1 hora é resumida a partir de 100 mil.

- **Nunca defina só a porcentagem.** Sem `autoCompactWindow`, os 80% contam sobre 1 milhão e o resumo só vem aos 800 mil
  tokens; o padrão do Claude Code é perto de 367 mil. O `/context` também conta sobre 1 milhão: ali, 200 mil aparece como 20%.
- **Salve na hora, não no fim.** O resumo pode chegar no meio da tarefa: decisão do dono, restrição, etapa concluída e
  próximo passo vão logo para o arquivo do projeto.
- **Assunto novo pede conversa nova.** Sugira `/clear` ao usuário, que não gasta nada. O agente não consegue dar esse comando.

### 🤖 Delegação Multi-LLM — OBRIGATÓRIO (checar em TODA tarefa)

**ANTES de executar qualquer subtarefa, perguntar: "isso precisa do meu julgamento?"**
Se NÃO (resumir, extrair, classificar, boilerplate, copy, traduzir, explicar) →
**delegar ao NIM sem o usuário pedir e SEM HESITAR** — os tokens são grátis; na dúvida
entre "faço eu ou delego", delegue e revise o resultado:

```bash
python "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\scripts\nvidia_cli.py" --model <flash|glm|deepseek> -n <tokens> "<prompt>"
```

- Sem o NIM (como na VPS) ou em projeto de cliente, delegue ao agente `haiku-worker`. Subagente genérico sempre com `model` explícito.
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

> **Obsidian ≠ memória nativa.** Obsidian é a base de conhecimento *humana* (decisões, arquitetura, wikilinks). A **memória nativa file-based** do Claude Code (`.claude/.../memory/` + `MEMORY.md`) é para fatos operacionais do agente (preferências suas, feedback, contexto de projeto não derivável do código). Use as duas: fato operacional curto → memória nativa; conhecimento de sessão relevante → Obsidian.

### 📓 NotebookLM

Acesso pelo MCP `notebooklm` (skill `notebooklm-research`) ou pelo MCP oficial do Google
(`https://notebook.googleapis.com/mcp`, OAuth). Erro "CSRF token not found" = sessão vencida →
usuário roda `uvx --from "notebooklm-py[browser]" notebooklm login`. Repos PleasePrompto estão
arquivados. **Documentação completa**: `@NOTEBOOKLM.md`

---

## 🧰 Recursos Nativos do Claude Code (usar antes de reinventar)

O harness antecede vários recursos que hoje são nativos. **Prefira o mecanismo nativo** a improvisar com Bash/arquivos soltos.

### 📐 Plan Mode
Para features complexas, refactors e qualquer mudança multi-arquivo, **entre em Plan Mode** (planejar sem editar) e só saia com o plano aprovado. Substitui o hábito de "planejar no chat" — o plano fica explícito e o usuário aprova antes de qualquer escrita. Complementa (não substitui) o agente `planner`.

### ✅ Task Tracking (TodoWrite)
Tarefas com **3+ passos** ou multi-arquivo → manter uma lista de tasks nativa (um `in_progress` por vez, marcar `completed` ao concluir). Dá visibilidade ao usuário e evita perder passos. Não usar para tarefa trivial de 1 passo.

### 🤖 Orquestração de Subagentes (Agent tool)
Os agentes do pool (`agents/`) são acionados via **`Agent` tool com `subagent_type`**:
- **`fork`** — herda TODO o contexto da sessão atual; roda em background e mantém o output pesado fora do seu contexto. Ideal para explorar/revisar sem poluir a janela principal.
- **Fresh agent** (qualquer outro `subagent_type`) — parte do zero; use quando a subtarefa não precisa do histórico.
- **`isolation: "worktree"`** — dá ao agente uma cópia git isolada (auto-limpa se nada mudar). Use para experimentos que não podem tocar a árvore principal.
- Lançar subtarefas **independentes em paralelo**; continuar um agente já existente via `SendMessage` (mantém o contexto) em vez de recriar do zero.
- **Não** delegar a subagente o que cabe inline com suas próprias tools — spawn é o caminho caro.

### 🔍 Code Review nativo
Para revisar o diff atual, prefira o **`/code-review`** (correção + reuso/simplificação, nível de esforço ajustável) em vez de acionar o agente `code-reviewer` manualmente para diffs pequenos. Para decisão de alto impacto, `/code-review ultra` (multi-agente na nuvem) — é disparado pelo usuário e faturado; nunca tente lançar sozinho. O agente `code-reviewer`/`security-sentinel` continua valendo para review de escopo maior que o diff.

### ⚙️ Automação = Hooks (não memória)
Comportamento automático recorrente ("sempre que X, faça Y", "antes/depois de X") **é hook em `settings.json`**, executado pelo harness — memória/preferência não dispara ação. O guard de damage-control já é um hook `PreToolUse`/`PostToolUse`; novas automações seguem o mesmo caminho.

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
python "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\scripts\nvidia_cli.py" --model <nemotron|glm|gpt|kimi|deepseek> -n <tokens> "<prompt>"
```
A chave vem de `insight-assistant/.env` (gitignored).

**Qual modelo (revalidado AO VIVO contra GET /v1/models + ping de chat, 2026-09-18):**
- `nemotron` (nvidia/nemotron-3.5-lightning-30b-a3b) — **workhorse padrão (~0.7-2.6s)**. Primeira escolha.
- `glm` (z-ai/glm-5.3) — ~1-4s, saída limpa, mais capaz. Segunda escolha.
- `gpt` (openai/gpt-oss-20b) — ~0.8-1s, mais rápido/consistente. Alternativa.
- `kimi` (moonshotai/kimi-k3) — long-context / reasoning. **Lento (cold ~65s)**.
- `deepseek` (deepseek-v4-flash-0731) — família deepseek / código. **Lento (cold ~142s)**.
- **MORTOS — NÃO usar:** ~~deepseek-v4-flash~~, ~~deepseek-v4-pro~~ (HTTP 410); ~~glm-5.2~~, ~~kimi-k2.6~~ (404/gone); ~~glm-5.3-flash~~ (timeout). *(O catálogo da chave gira; se um modelo começar a dar 410/404, rode `nvidia_cli.py --list-models` e valide contra `/v1/models`.)*

**DELEGUE** (leitura/transformação/rascunho, sem decisão): resumir log/PDF, extrair/normalizar dados, classificar, gerar boilerplate, rascunho de copy, explicar conceito, traduzir.

**NÃO delegue** (julgamento ou efeito no repo): arquitetura, segurança, refactor multi-arquivo, edição direta de código de produção, decisões técnicas. Isso fica com o primário (Opus/Sonnet).

Ver `@../model-router/router.md` para detalhes e roteamento 3-tier.

---

## 📏 SLAs de Qualidade

- Build verde antes de qualquer commit
- Lighthouse Performance > 90 para interfaces
- Sem vulnerabilidades CRITICAL/HIGH não resolvidas
- Toda mudança em produção: smoke test antes e depois

---

# Compact instructions

Ao resumir a conversa, preserve:
- pedidos e correções do usuário, com as palavras dele, e as perguntas que ele ainda não respondeu;
- decisões, regras e proibições em vigor;
- arquivos mudados (caminho completo), branch e o que está sem commit;
- testes rodados, com o resultado, e erros já resolvidos;
- o próximo passo exato.

Descarte conteúdo de arquivo que dá para reler, saída de comando e tentativa abandonada.
