# LEARNINGS — inbox do harness

Descobertas dos projetos esperando virar padrão. Processo e formato: `global/LEARNING.md`.
Mais recente primeiro.

---

### 2026-10-12 — Agent Starter Pack em manutenção; agents-cli é a base
- **Origem:** preparação do workspace google (sem dado de cliente)
- **Descoberta:** ASP só recebe correções críticas. O sucessor `agents-cli` mantém o layout,
  Terraform e CI/CD, troca o dataset de eval para `tests/eval/datasets/` e instala skills próprias
  do Google no Claude Code/Codex.
- **Base:** github.com/GoogleCloudPlatform/agent-starter-pack, google.github.io/agents-cli
- **Destino proposto:** `ia-agent-design/references/agents-cli-baseline.md`, tool no `bundles.yaml`
- **Status:** incorporada (3.6.0)

### 2026-10-12 — O pipeline de PR gerado não roda eval
- **Origem:** leitura do guia de CI/CD do agents-cli
- **Descoberta:** `pr_checks` roda testes unitários e de integração; o eval fica fora do gate.
- **Base:** google.github.io/agents-cli/guide/cicd/
- **Destino proposto:** `ia-agent-evaluation/references/eval-pipeline.md` (passo + `gate.py`)
- **Status:** incorporada (3.6.0)

### 2026-10-12 — Plugin Model Armor do ADK não filtra saída de tool
- **Origem:** doc do plugin
- **Descoberta:** `function_response` passa direto; a injeção indireta (documento, e-mail, web) fica
  sem filtro. Contorno: `after_tool_callback` com `sanitize_user_prompt`, ou Agent Gateway egress.
- **Base:** adk.dev/integrations/model-armor/
- **Destino proposto:** `ia-agent-guardrails/references/model-armor-adk.md`
- **Status:** incorporada (3.6.0)

### 2026-10-12 — Deploy com Terraform grava prompt e resposta completos
- **Origem:** guia de observabilidade do agents-cli
- **Descoberta:** traces vão sem conteúdo, mas o prompt-response logging grava tudo em GCS/BigQuery
  quando o bucket existe (padrão no deploy via Terraform). Decisão de retenção/PII com o cliente.
- **Base:** google.github.io/agents-cli/guide/observability/
- **Destino proposto:** `ia-agent-guardrails` (Logging and privacy), `consult-handoff`
- **Status:** incorporada em `ia-agent-guardrails` (3.6.0); falta o item no `consult-handoff`

### 2026-10-12 — Gateway ingress e Agent Identity puxam o alvo para Agent Runtime
- **Origem:** docs de Agent Gateway e Agent Identity
- **Descoberta:** ingress do gateway só para Agent Runtime; Agent Identity (Preview) documentada só
  nele. A escolha de alvo de deploy decide a governança possível; tem que sair no discovery.
- **Base:** docs.cloud.google.com/gemini-enterprise-agent-platform/govern/gateways/agent-gateway-overview
- **Destino proposto:** `ia-agent-governance/references/identity-gateway.md`, tabela de alvo no baseline
- **Status:** incorporada (3.6.0)

### 2026-09-22 — Padrão ouro de agentes (revisão de um codebase real)
- **Origem:** revisão de arquitetura de um sistema multi-agente em produção (detalhes no projeto
  insight-assistant, `docs/padrao-ouro-agentes.pdf`)
- **Descoberta:** três alvos de deploy divergentes entre código, CI e docs; sessões em SQLite no
  Cloud Run; safety filters desligados; 5 gates de eval (executed, tool_selection, args_match,
  format, latency) com corte em 80%.
- **Base:** revisão de código
- **Destino proposto:** `ia-agent-design`, `ia-agent-evaluation`
- **Status:** incorporada (3.5.0 e 3.6.0)

- Os testes também rodam em Ubuntu 24.04 (ensaio na VPS).
