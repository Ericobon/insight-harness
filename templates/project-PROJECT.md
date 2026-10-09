# PROJECT.md — {{PROJECT_NAME}}

> **Fonte de verdade do projeto.** Não modificar sem revisão consciente.
> O agente DEVE ler este arquivo antes de qualquer ação relevante.

## Missão e Objetivo

{{MISSION}}

## Status Atual

- **Fase**: {{CURRENT_PHASE}} (MVP / Beta / Produção)
- **Versão**: {{VERSION}}
- **URL produção**: {{PROD_URL}}
- **Owner**: Erico Bonilha

## Stack Técnico

| Camada | Tecnologia |
|--------|-----------|
| Frontend | {{FRONTEND_STACK}} |
| Backend | {{BACKEND_STACK}} |
| Database | {{DATABASE}} |
| Auth | Firebase Auth |
| Cloud | GCP — Cloud Run, Firestore, Vertex AI, Secret Manager |
| CI/CD | GitHub Actions |

## Arquitetura

{{ARCHITECTURE_DESCRIPTION}}

### Serviços

{{SERVICES_LIST}}

## Infra & Deploy Targets

> **Fonte canônica** dos valores que o harness referencia como placeholders
> (`<GCP_PROJECT>`, `<SERVICE>`, `<SERVICE_LEGADO>`, `<REGION>`). Sem esta tabela
> preenchida, os agentes de deploy/tech-lead não têm como resolver os placeholders
> com segurança — especialmente qual serviço **não pode ser tocado**.

- **Projeto GCP** (`<GCP_PROJECT>`): {{GCP_PROJECT}}
- **Região** (`<REGION>`): {{REGION}}

| Serviço (`<SERVICE>`) | Papel | Criticidade | Pode deployar sem aprovação? |
|---|---|---|---|
| _{{SERVICE}}_ | serviço-alvo do trabalho | 🟡 ALTA | sim |
| _{{SERVICE_LEGADO}}_ | legado em produção (**fatura**) | 🔴 CRÍTICO | **NÃO** — só com aprovação explícita |

> Se o projeto **não** tem serviço legado protegido, remova a última linha e diga isso explicitamente ("sem serviço legado — nada congelado").

## Fontes de Dados (BigQuery)

> Lida pelo agente `bigquery-analyst`. Tabela fora desta lista ele descobre via `INFORMATION_SCHEMA`
> e sugere incluir aqui. Remova a seção se o projeto não usa BigQuery.

- **Catálogo detalhado** (opcional): {{DATA_CATALOG}}
- **Exportações**: `data/exports/` (fora do git)

| Projeto.Dataset | Tabela/View preferida | Conteúdo | Colunas PII (LGPD) |
|---|---|---|---|
| _{{GCP_PROJECT}}.dataset_ | _view_curada_ | _o que tem_ | _telefone, email, ..._ |

## Decisões Importantes (ADRs)

| # | Decisão | Motivo |
|---|---------|--------|
| 001 | {{ADR_TITLE}} | {{ADR_REASON}} |

## Identidade Visual

- **Paleta**: {{COLOR_PALETTE}}
- **Fontes**: {{FONTS}}
- **Tom de voz**: {{VOICE_TONE}}

## Contatos e Links

- **WhatsApp**: {{WHATSAPP_LINK}}
- **Staging**: {{STAGING_URL}}
- **GitHub**: {{GITHUB_URL}}

## Notas do Founder

{{FOUNDER_NOTES}}
