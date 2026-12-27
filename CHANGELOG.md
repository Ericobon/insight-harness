# Changelog — InsightEsfera Universal Harness

Todas as mudanças notáveis neste harness serão documentadas aqui.

## Não lançado

### Skills que disparam na hora certa e guia universal alinhado

- **Descriptions novas** em `dev-git-workflow`, `seg-security-review`, `seg-secure-code` e `dev-token-optimizer`, que quase não eram chamadas.
  Cada uma diz o que faz, quando usar e quando usar a vizinha. Acerto nos pedidos do
  teste: 75, 63, 4 e 58% antes, 100% nas quatro depois, sem disparo indevido. Com pedidos inéditos (4 por skill, 2 vezes): 100, 88, 100 e 63%.
  A `dev-token-optimizer` ainda fica abaixo da meta de 80% quando o pedido é vago ("vale usar um modelo mais barato?").
- **`global/AGENTS.md`** deixou de contradizer o `global/CLAUDE.md`: delegar só o que compensa (antes, "delegar por padrão") e antagonista
  obrigatório em arquitetura, segurança/LGPD, preço ou produto e função nova em produção (antes, "sugerido"). O agente diz o mesmo.
- **`harness doctor`** avisa `AGENTS.md` ou `CLAUDE.md` com mais de 200 linhas, description com mais de 1.024 caracteres e par de skills com
  descriptions parecidas (40% ou mais de palavras em comum; o par mais próximo do harness tem 19%).
- **Skill nova `design-critica-tela`** (bundle `design`): crítica visual a partir de print real em três larguras, com correção e conferência.
  Gatilho novo sugere a skill quando o pedido é avaliar ou melhorar o visual.

### Agente refinador e dica na hora

- **Agente `harness-refiner`**: compara as novidades oficiais da Anthropic com o harness e recomenda o que adotar. Não instala nada sozinho.
- **`triggers.mjs`** também sugere recursos nativos (`/code-review`, `/security-review`, `/simplify`, Plan Mode, `/loop`) e funciona como hook da
  máquina, além do projeto.

### Regras globais mais curtas

- **`global/CLAUDE.md`** caiu de 269 para 130 linhas, em tom calmo: menos regra absoluta, mais motivo. O que é proibição de verdade
  (segredo, serviço que fatura, dado para terceiro) continua como proibição.
- **NVIDIA (NIM) só com texto público.** A regra antiga mandava delegar "sem hesitar", com log de exemplo. A NVIDIA guarda o que recebe, então
  código privado, dado do dono, de cliente ou lead, e-mail, conta, chave e estudo próprio ficam fora e vão para o `haiku-worker`.
  Ajustados também o roteador, o template de projeto, o README, o guia rápido e a skill `dev-token-optimizer`.
- **Três regras novas:** testar só o que mudou e a suíte completa uma vez no fim; listar trabalho extra em vez de fazer; contar o que falhou,
  foi presumido ou não foi verificado.
- **O que saiu e que problema resolvia** (se o problema voltar, a linha volta):
  - Tabela de modelos do NIM: evitava chamar modelo morto. Está em `model-router/router.md`.
  - Instalação e ganho medido do Graphify: evitava instalar o pacote errado. Está em `global/GRAPHIFY.md`.
  - Passo a passo de login do NotebookLM: sessão vencida. Está em `global/NOTEBOOKLM.md`.
  - Modelo de nota do Obsidian: padronizar as notas. Está em `global/OBSIDIAN.md`.
  - "Concorrência: tudo em uma mensagem": acelerar leituras. O Claude Code já instrui isso sozinho.
  - Lista de tarefas a partir de 3 passos, `fork` e `SendMessage`: não perder passos nem recriar agente. As ferramentas já se explicam.
  - "Sempre leia antes de editar": evitar edição às cegas. A ferramenta de edição já recusa.
  - Passo a passo do workflow (ler, planejar, implementar, revisar, commitar): repetia outras seções; o formato do commit ficou.
- **Teste novo** (`test/regras.test.mjs`): limite de 200 linhas, títulos que a VPS usa para separar o que só existe no PC e a proibição da NVIDIA
  em todo arquivo que ensina a chamá-la.
- **Para valer:** a VPS se atualiza sozinha. No PC com o sync do esfera-ops, também; sem ele, copiar `global/CLAUDE.md` para `~/.claude/CLAUDE.md`.

---

## [3.13.0] - 2026-12-27

### Medir se as skills disparam

- **`npm run eval:skills`:** faz pedidos reais ao Claude Code num projeto de mentira e conta se a skill certa é chamada. São 88 pedidos
  para as 8 skills do bundle `core`: 8 por skill e 24 que não pedem nenhuma. O Claude pode ler o projeto, mas para antes de editar.
- **Só sob demanda:** gasta a assinatura, então não roda no `npm test` nem em PR. Sem opção, mede só as skills cuja `description` mudou
  desde a base; `--todas` mede tudo e `--dry-run` mostra quantas execuções seriam.
- **Metas:** disparar em pelo menos 80% dos pedidos em que deveria e em no máximo 10% dos parecidos em que não deveria.
- **Base (3 vezes por pedido, modelo `sonnet`), em `test/evals/skills.base.json`:** nenhuma dispara à toa. Quatro ficam abaixo dos 80%:
  `dev-git-workflow` 75%, `seg-security-review` 63%, `dev-token-optimizer` 58% e `seg-secure-code` 4%. Esta última quase nunca entra:
  o Claude vai direto editar o código.
- **Limite da medida:** as skills nativas do Claude Code e as regras da máquina também carregam. Compare medições da mesma máquina.

---

## [3.12.0] - 2026-12-26

### Voz

- **Agente `voz-natural` e bundle `voz`:** especialista em TTS, clonagem e STT em português do Brasil. Acha a camada do defeito (texto, referência, motor ou treino)
  e mede antes e depois.

## [3.11.0] - 2026-12-25

### Harness valendo na máquina inteira

- **Mapa do código sempre em dia:** `global/harness/graph-index.mjs` (hooks `SessionStart` e `Stop`) refaz o mapa do Graphify quando
  o código muda, em segundo plano e sem IA, e mostra ao agente onde consultar. Vale para projeto que já tem mapa na raiz.
- **Modelo do subagente pela tarefa:** `global/harness/subagent-model.mjs` devolve o pedido de subagente genérico sem `model`, que
  herdaria o modelo mais caro.
- **Guard:** reconhece chaves da Anthropic, OpenAI por projeto, OpenRouter, GitHub, NVIDIA, Stripe, Telegram e AWS (antes, só
  formatos antigos e do Google); bloqueia `rm -r -f`, `rm --recursive --force` e `git push origin +branch`; também lê `.md`, `.tf`, `.ipynb` e `.sql`.
  O log não grava mais chaves e para de crescer em 1 MB.
- **Agentes:** seis pediam a ferramenta `Search`, que não existe, e ficavam sem busca. Agora usam `Grep` e `Glob`. O `doctor` avisa
  quando um agente do projeto pede ferramenta inexistente.
- **`harness update`** atualiza só as skills do harness. Antes, trazia junto versões novas de skills de terceiros sem revisão.
- Testes apagam as próprias pastas temporárias.

---

## [3.10.0] - 2026-12-24

### Contexto resumido aos 80% e roteamento do Claude

- **Contexto:** `global/settings.json` define janela de 250 mil tokens com resumo em 80% dela (200 mil) e resume conversa
  parada a partir de 100 mil. O Claude Code resume e continua sozinho, sem `/clear`. `global/CLAUDE.md` diz o que gravar na
  hora e o que o resumo deve preservar; `global/AGENTS.md` e o template de projeto levam a regra ao Codex.
- **Roteamento:** `model-router/router.md` citava versões antigas do Claude e um `.agents/config.toml` que o Codex não lê.
  Agora usa apelidos (`haiku`, `sonnet`, `opus`) e diz quando subir o esforço.
- **Para valer:** copiar os três campos novos de `global/settings.json` para `~/.claude/settings.json` em cada máquina.
- Teste novo (`test/custo.test.mjs`) impede definir a porcentagem sem a janela e citar modelo por versão. 52 testes.

---

## [3.9.0] - 2026-10-18

### Delegação para Haiku

- **Agente `haiku-worker`** (bundle `core`, `model: haiku`): tarefas mecânicas sem julgamento
  (varrer arquivos, resumir log, rodar testes e relatar, converter formato, boilerplate). Não
  apaga arquivo, não muda estado do git, não instala nem faz deploy; decisão volta como pergunta.
- **`dev-token-optimizer`**: delegação dividida em subagente Haiku (padrão, vale em projeto de
  cliente por ser o mesmo provedor) e NVIDIA NIM (só em projeto próprio).
- **`harness update`** passa a instalar agentes que entraram num bundle já instalado (antes só
  `init` fazia isso). Não sobrescreve agente local de mesmo nome.

---

## [3.8.0] - 2026-10-18

### Peças do ECC, revisores dedicados e gatilhos

- **De affaan-m/ECC @76aaa77 (MIT), copiadas e adaptadas** (referências a peças do ECC trocadas
  pelas do harness, seção GCP/ADK acrescentada, sem scripts nem rede):
  `ia-agent-security-hardening`, `ia-agent-tool-design`, `dev-eval-driven-dev` e
  `seg-mcp-dependency-review` (bundle `ai-agents`), `dev-contract-first` (`python-api`),
  `dados-mle-workflow` (`data-science`); agentes `python-reviewer` (`python-api`) e `mle-reviewer`
  (`data-science`). Não adotados: `continuous-learning` (grava sessões) e `council-multi-model`
  (envia trechos para a OpenAI), incompatíveis com cliente confidencial.
- **Agentes novos:** `agent-reviewer` (go/no-go de agente no Google Cloud, `ai-agents`) e
  `analytics-reviewer` (análise, readout ou deck antes de chegar à área, `data-science`).
- **Gatilhos** (`.claude/harness/triggers.mjs`, gerenciado): hook `UserPromptSubmit` e
  `PostToolUse` que injeta uma dica com a skill/agente certo quando o pedido ou o arquivo editado
  batem com uma regra (código ADK, `.mcp.json`, notebook, treino de modelo, SQL, "revisa o
  agente", "teste A/B"...). Nunca bloqueia, só cita o que está instalado e dispara uma vez por
  sessão. Regras do projeto em `.claude/triggers.json` (`disable` + `triggers`). `harness update`
  acrescenta o hook ao `settings.json` de projetos antigos; o `doctor` avisa quando falta.

## [3.7.0] - 2026-10-18

### Ciência de dados consultiva + base de conhecimento do assistente

- **Bundle `data-science`** (detecta `scikit-learn`, `xgboost`, `lightgbm`, `statsmodels`, `shap`...):
  `dados-analytics-consulting` (decisão → pergunta analítica → árvore de KPIs → auditoria de dados →
  dimensionamento → storytelling), `dados-ml-modeling` (churn, propensão, LTV, segmentação,
  previsão; validação out-of-time, métricas ligadas à ação, SHAP, LGPD, BigQuery ML/Vertex) e
  `dados-experimentation` (teste A/B, CUPED, holdout de campanha, uplift, diff-in-diff, controle
  sintético).
- **Template `insight-playbook.md`:** passa a ser repertório, não roteiro; aponta para
  `docs/references/knowledge/*.md` (base de conhecimento lida pelo assistente por relevância) e
  ganha a seção "Open questions about this project".

## [3.6.0] - 2026-10-12

### Agentes em produção sobre o agents-cli + harness que aprende

- **agents-cli como base dos projetos de agente** (o Agent Starter Pack está em manutenção):
  registrado em `tools:` do bundle `ai-agents`, que também passa a ser detectado por
  `agents-cli-manifest.yaml`. As skills do Google ficam no projeto (`uvx google-agents-cli setup`);
  as `ia-agent-*` cobrem o que ele não traz.
- **References com código e configuração verificados na documentação (12/10/2026):**
  `ia-agent-design/references/agents-cli-baseline.md` (comandos, layout, escolha do alvo de deploy,
  lacunas do scaffold), `ia-agent-evaluation/references/eval-pipeline.md` (formato novo do dataset,
  mapa de métricas, `gate.py` e passo no CI, já que o `pr_checks` gerado não roda eval),
  `ia-agent-guardrails/references/model-armor-adk.md` (plugin + `after_tool_callback`, porque o
  plugin não filtra saída de tool), `ia-agent-governance/references/identity-gateway.md` (SPIFFE,
  modos do gateway, limites, contornos enquanto o produto não atende).
- **Ciclo de aprendizado:** `global/LEARNING.md` (captura → filtro de confidencialidade →
  promoção → revalidação), `LEARNINGS.md` (inbox) e `IDEAS.md` (backlog com o porquê).
- **Template `insight-playbook.md`** criado pelo `harness init` em `docs/references/`: o assistente
  de reunião lê esse arquivo para embasar sugestões, contornos e perguntas.

## [3.5.0] - 2026-10-12

### Agentes de IA no Google Cloud, consultoria e skills de engenharia

- **Bundle `ai-agents`** (detecta `google-adk`, `google-genai`, `a2a-sdk`...): `ia-agent-design`
  (ADK, multi-agente, roteamento Flash/Pro, MCP com menor privilégio, A2A, Agent Runtime/Cloud Run),
  `ia-agent-evaluation` (golden dataset, checagens determinísticas, LLM-as-judge, `adk eval`, gates
  no CI), `ia-agent-guardrails` (Model Armor, saída validada com Pydantic, testes adversariais),
  `ia-agent-governance` (Agent Registry, Agent Identity, Agent Gateway) e `ia-rag`.
- **Bundle `consulting`:** `consult-discovery` (negócio → requisitos → diagrama para não técnico) e
  `consult-handoff` (runbooks, treinamento, revisão de prontidão).
- **Core:** `dev-spec-driven-ai` (spec antes do código e critérios de revisão de código gerado por IA),
  `seg-secure-code`, `dev-spec-miner`.
- **De jeffallan/claude-skills @1be15d8 (MIT):** bundles `gcp-platform` (`infra-cloud-architect`,
  `infra-terraform`, `infra-sre`, `infra-monitoring`), `web` (`dev-nextjs` adaptada ao Next.js 16,
  `dev-typescript`, `dev-playwright`), `python-api` (`dev-fastapi`) e `dados-sql`.
- Prefixos novos: `ia-` e `consult-`. `dev-token-optimizer` respeita projeto que proíbe LLM de terceiros.

## [3.4.0] - 2026-10-12

### Biblioteca completa de skills, com prefixo por categoria

- **Prefixo por categoria em todas as skills:** `dev-`, `seg-`, `infra-`, `saas-`, `mkt-`, `midia-`,
  `dados-`, `design-` (ex.: `git-workflow` → `dev-git-workflow`). O mapa antigo → novo fica em
  `renamed:` no `bundles.yaml`, e o `doctor` avisa o projeto que ainda tem o nome antigo.
- **Do saas_ambiente, generalizadas** (sem nome de projeto, valores via `PROJECT.md`):
  `seg-firestore-rules-audit`, `seg-lgpd-optout-check`, `saas-lead-entity-scaffold`,
  `saas-campaign-worker` (bundle `saas-multitenant`), `dev-token-optimizer` (core), `design-system`.
- **Terceiros copiados para dentro do harness** (MIT, LICENSE e commit de origem preservados em
  `metadata.upstream*`): 13 skills de Instagram (`midia-ig-*`), 11 de LinkedIn (`midia-li-*`, antes
  externas) e `design-anatomy` (ilustrações isométricas).
- **Bundles novos:** `social` (redes sociais) e `design`.
- **Ferramentas registradas** (não são skills): Shannon, ScrapeGraphAI, public-apis, OpenTakeoff,
  Sandcastles MCP, ComfyUI-Ref2VA-VSA, awesome-opus5-5-videos e heretic (só uso interno; saiu de `rejected`). `harness list` mostra as ferramentas.
- Testes garantem prefixo, `name` = pasta, `metadata.bundle` = bundle do catálogo e alvos do `renamed`. 39 testes.

## [3.3.0] - 2026-10-09

### Regras do projeto aplicadas de verdade + agentes do projeto no Codex

- **`.claude/damage-control-rules.json`** passa a ser lido pelo `guard.mjs` (Claude Code e Codex),
  somado às regras embutidas. Bloqueio vence confirmação: o projeto endurece, nunca afrouxa. Substitui
  o `.yaml`, que nenhum hook lia; o `doctor` avisa quando só existe o `.yaml`.
- Guard cobre a ferramenta **PowerShell** do Claude Code (matcher `Bash|PowerShell`) e pede confirmação
  para `Remove-Item -Recurse -Force`. Ideia vinda do harness próprio do insight-assistant.
- **Agentes do próprio projeto** (`.claude/agents` que não vieram do harness) também ganham versão
  Codex em `.codex/agents/<nome>.toml`, regenerada no `harness update`.
- `doctor`: mojibake citado como exemplo dentro de código não é mais erro.
- 36 testes.

## [3.2.0] - 2026-10-09

### Multiplataforma + agentes no Codex (etapa 3)

- **Hooks em Node** (`guard.mjs`, `sync-skills.mjs`, sem dependências): funcionam no Windows, Linux,
  macOS e em sessões na nuvem. As versões `.ps1` saem dos templates.
- **Migração automática:** o `harness update` troca os hooks `.ps1` por `.mjs` em `.claude/settings.json`
  e `.codex/config.toml` (só a linha do comando) e apaga o `.ps1` se ele estava intacto.
- **Guard:** passa a bloquear também `git push -f` e `rm -fr`; escaneia `.mjs/.cjs/.toml` no post-edit.
- **Agentes no Codex:** cada agente do harness também é gerado em `.codex/agents/<nome>.toml`
  (`name`, `description`, `developer_instructions`). Sem escrita/shell → `sandbox_mode = "read-only"`.
- **`harness init --ci`:** cria `.github/workflows/harness-doctor.yml` (doctor em todo PR, roda no Linux).
- `doctor` aceita hooks `.mjs`, avisa quando ainda são `.ps1` e aponta arquivo gerenciado faltando.
- `doctor` acusa erro quando o `.gitignore` esconde arquivo do harness (ex.: `*.json` engolindo
  `.claude/settings.json`, que levava os hooks a sumir em outra máquina).
- 32 testes.

## [3.1.0] - 2026-10-09

### 🎉 CLI `harness` (etapa 2)

Node (já era pré-requisito por causa do `npx skills`), funciona igual em Windows, Linux e CI.
`bin/harness.mjs` + `lib/` + `test/` (21 testes, `npm test`).

- **`harness init`**: detecta a stack (arquivos como `firebase.json` e `cloudbuild*.yaml` até 3 níveis
  de pasta; dependências em `package.json`, `requirements*.txt` e `pyproject.toml`), mostra os bundles
  com o motivo de cada sugestão, pergunta (ou `--yes`), cria os arquivos que faltam, instala skills do
  harness e de terceiros **com o `pin` revisado** (`repo#commit`), copia os agentes do bundle e
  **confere cada skill** (o `npx skills` ignora nome errado em silêncio).
- **`harness update`**: atualiza guard, sync e agentes usando o hash gravado em `.harness.json`.
  Arquivo intacto é substituído, arquivo editado no projeto é mantido com aviso (`--force` substitui).
  Agente legado idêntico ao do harness passa a ser gerenciado, e agente personalizado nunca é tocado.
  Roda `npx skills update` e avisa sobre bundles novos detectados.
- **`harness doctor`**: checa constituição (`@AGENTS.md`), `SKILL.md` e frontmatter, paridade
  `.agents`↔`.claude`, **acentos corrompidos**, hooks do Claude (guard, SessionStart, timeout em
  segundos, `Bash(git*)`), hook do guard no Codex, legado (`.agents/config.toml`, `.agents/agents`),
  `.gitignore`, `skills-lock.json` e arquivos gerenciados desatualizados. Exit 1 se houver erro (serve
  para CI). Validado na versão pré-migração do saas_ambiente: 7 erros e 17 avisos, os mesmos achados
  da migração manual. Na versão migrada: 0.
- **`harness list`**: catálogo com skills, agentes, externos e sinais de detecção.
- `templates/setup.ps1` virou atalho para `harness init --yes` (mesmos parâmetros + `-Bundles`).
- `bundles.yaml`: o bundle `data` deixa de ser sugerido por qualquer `requirements.txt`. Agora é só
  com dependência de BigQuery ou scraping.

---

## [3.0.0] - 2026-10-09

### 💥 Harness híbrido Claude Code + Codex (etapa 1)

- **`AGENTS.md` vira a constituição única do projeto.** Codex lê direto; `CLAUDE.md` passa a ser `@AGENTS.md` + o que é exclusivo do Claude. `templates/CLAUDE.md.template` foi incorporado em `templates/project-AGENTS.md` e removido.
- **Skills com fonte única em `.agents/skills/`** (padrão agentskills.io, lido pelo Codex). `.claude/skills/` vira cópia, mantida pelo novo hook `SessionStart` `templates/.claude-template/harness/sync-skills.ps1`, que não sobrescreve cópia editada e avisa no contexto.
- **Instalação seletiva via `npx skills`** (repo privado funciona com a auth do git): `--copy` obrigatório no Windows, porque a junction com caminho absoluto vira cópia duplicada no git. `skills-lock.json` registra a versão e `npx skills update -p -y` atualiza.
- **`bundles.yaml`** (novo): catálogo de skills por bundle (`core`, `gcp-firebase`, `saas-multitenant`, `marketing`, `data`, `video`, `ios`), sinais de detecção, skills de terceiros aprovadas com `pin` e revisão, ferramentas e itens rejeitados.

### 🐛 Corrigido

- `skills/{domain-migration,firebase-custom-domain,porkbun-dns}/skill.md` → `SKILL.md` + frontmatter. **Antes não eram descobertas por nenhum executor** (sem `name`/`description`; nome minúsculo não é achado no Linux).
- Todas as skills ganharam `metadata.bundle` + `metadata.tags`.
- **`templates/setup.ps1` não rodava no PowerShell 5.1** (`→`/`—` em arquivo sem BOM quebram o parser) e lia templates como ANSI, corrompendo acentos. Reescrito em ASCII, lê e grava UTF-8 sem BOM, não sobrescreve nada sem `-Force`, completa o `.gitignore` em vez de pular, instala skills e confere cada uma (o `npx skills` ignora nome errado em silêncio).
- **Config do Codex era ignorada:** `.agents/config.toml` não é lido pelo Codex e tinha chaves inexistentes (`[security]`, `[performance]`, `[[skills.config]]`) e modelo Claude. Agora `templates/.codex-template/config.toml` → `{projeto}/.codex/config.toml`, só com chaves válidas e o **hook `PreToolUse` do guard** (o Codex passou a ter hooks com o mesmo payload stdin, e o guard foi validado com payload do Codex).
- `templates/.claude-template/settings.json`: timeouts de hook estavam em `5000`/`8000` (são **segundos**). Removidos `model` e `customInstructions` (chave inválida). `Bash(git*)`, que liberava `git push --force`, virou uma lista de subcomandos seguros.
- `global/harness/guard.log` saiu do versionamento (`.gitignore`).

### ➕ Adicionado

- `skills/web-scraping` (Scrapling, BSD-3), com gate de ToS/LGPD.
- `bundles.yaml` → `marketing.external`: `Jakeschincariol/linkedin-agent-skill` (MIT, revisado, pin `add2c23`).
- `bundles.yaml` → `video.tools`: Duix-Avatar registrado como ferramenta, com licença e requisitos.
- `agents/market-researcher.md`: consultar `public-apis` antes de propor scraping.
- `QUICKSTART.md`: seções 0–2 reescritas (pré-requisitos, setup, escolha de skills, manutenção).

---

## [2.1.0] - 2026-09-18

### 🎉 Adicionado — Recursos Nativos do Claude Code

- **`global/CLAUDE.md`**: nova seção "Recursos Nativos do Claude Code" — Plan Mode, Task Tracking (TodoWrite), orquestração de subagentes (`Agent` tool + `fork` + `isolation: worktree` + `SendMessage`), `/code-review` (e `ultra`), e "automação = hooks (não memória)".
- **Memória nativa vs. Obsidian**: nota explicando a divisão de responsabilidades (fato operacional curto → memória file-based nativa; conhecimento de sessão → Obsidian).
- **`global/AGENTS.md`**: seção "Mecânica de acionamento (Claude Code)" documentando como os agentes do pool são acionados.
- **`README.md`**: recursos nativos na lista de capacidades + princípios 8 e 9 na Filosofia.

### 🔄 Replicabilidade — Desacoplamento de Projeto

Nomes de projeto/serviço hardcoded foram substituídos por **placeholders que apontam ao `PROJECT.md`**, para o harness ser clonável em qualquer projeto:

- `saasesfera` → `<GCP_PROJECT>`; `esferazap-api` → `<SERVICE>`; motor/`apps/backend` → `<SERVICE_LEGADO>` (serviço legado em produção); região → `<REGION>`.
- Arquivos reescritos/ajustados: `agents/deploy-engineer.md`, `agents/tech-lead.md`, `skills/cloud-run-deploy/SKILL.md`, `rules/gcp/RULES.md`, `skills/git-workflow/SKILL.md`, `skills/b2b-outbound-campaign/SKILL.md`, `agents/campaign-manager.md`, `agents/copywriter.md`, `global/GRAPHIFY.md`.
- `templates/setup.ps1`: novo parâmetro `-GcpProject` (default `<GCP_PROJECT>`), fim do `saasesfera` hardcoded; preenche `GCP_PROJECT`/`REGION`/`SERVICE`/`SERVICE_LEGADO`.
- `templates/CLAUDE.md.template`: caminho do NIM vira `{{NVIDIA_CLI_PATH}}`.
- **`templates/project-PROJECT.md`: nova seção "Infra & Deploy Targets"** — a gaveta canônica onde os placeholders resolvem seus valores (projeto GCP, região, serviços e qual é o legado protegido).
- **`global/CLAUDE.md`: ordem de resolução de placeholders** documentada (PROJECT.md → inspeção do repo → perguntar), com regra dura: valor de negócio (`<SERVICE_LEGADO>`) não se auto-descobre — perguntar antes de deploy se não estiver no PROJECT.md.

### 🐛 Corrigido — Modelos NIM revalidados AO VIVO (2026-09-18)

- **Verificação contra o catálogo real da chave** (`GET /v1/models` + ping de chat) revelou que a "cadeia validada 2026-07-12" já estava toda obsoleta. Novo mapa (só modelos que respondem 200 hoje):
  - `nemotron` (nvidia/nemotron-3.5-lightning-30b-a3b) — **workhorse padrão, 0.7-2.6s**
  - `glm` (z-ai/glm-5.3) — 2ª escolha, saída limpa
  - `gpt` (openai/gpt-oss-20b) — alternativa rápida/consistente (~0.9s)
  - `kimi` (moonshotai/kimi-k3) e `deepseek` (deepseek-v4-flash-0731) — long-context, lentos
  - **MORTOS:** deepseek-v4-flash & deepseek-v4-pro (HTTP 410), glm-5.2 & kimi-k2.6 (404), glm-5.3-flash (timeout).
- Atualizado em `global/CLAUDE.md`, `README.md`, `model-router/router.md`, `templates/CLAUDE.md.template`, `QUICKSTART.md` **e no runtime `insight-assistant/scripts/nvidia_cli.py`** (mapa `MODELS`/`MODEL_INFO` + default `-m nemotron`).
- **Lição registrada:** o catálogo NVIDIA gira a cada ~2 meses — nomes de modelo memorizados não são confiáveis; revalidar com `nvidia_cli.py --list-models`.
- **`AGENTS.md`**: removida referência ao agente inexistente `tdd-guide`.
- **`settings.json`**: versão `1.0.0` → `2.1.0`; removida chave inválida `customInstructions`; matcher de hook `Write|Edit|MultiEdit` → `Write|Edit` (MultiEdit deprecado).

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
