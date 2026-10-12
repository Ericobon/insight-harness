# Skills do harness

Skills no padrão aberto [agentskills.io](https://agentskills.io), lido pelo Claude Code e pelo Codex.
O catálogo, com bundles, critérios de uso e skills de terceiros aprovadas, fica em [`../bundles.yaml`](../bundles.yaml).
Como instalar num projeto: [`../QUICKSTART.md`](../QUICKSTART.md), seção 1.2.

## Como a skill é acionada

O executor lê só `name` + `description` de cada `SKILL.md` instalado. Quando o pedido do usuário casa
com a `description`, o corpo da skill é carregado. Por isso a `description` precisa dizer **o que faz e
quando usar**, com as palavras que o usuário usaria.

Onde cada executor procura, no projeto:
- **Codex:** `.agents/skills/` (fonte única)
- **Claude Code:** `.claude/skills/` (cópia, sincronizada pelo hook `sync-skills.mjs`)

## Prefixo por categoria

Todo nome de skill começa com a categoria (o `npm test` confere):

| Prefixo | Categoria | Exemplos |
|---|---|---|
| `dev-` | fluxo de desenvolvimento | `dev-git-workflow`, `dev-token-optimizer`, `dev-obsidian-sync` |
| `seg-` | segurança e LGPD | `seg-security-review`, `seg-firestore-rules-audit`, `seg-lgpd-optout-check` |
| `infra-` | deploy, domínio, DNS | `infra-cloud-run-deploy`, `infra-porkbun-dns` |
| `saas-` | entidades e workers de SaaS | `saas-lead-entity-scaffold`, `saas-campaign-worker` |
| `mkt-` | marketing, copy, pesquisa | `mkt-market-research`, `mkt-landing-page-copy` |
| `midia-` | mídia e redes sociais | `midia-social-publisher`, `midia-ig-reel`, `midia-li-post` |
| `dados-` | coleta e análise de dados | `dados-web-scraping` |
| `design-` | UI e ilustração | `design-system`, `design-anatomy`, `design-liquid-glass` |

Ao renomear uma skill, registre `antigo: novo` em `renamed:` no `bundles.yaml`: o `harness doctor`
avisa os projetos que ainda usam o nome antigo.

## Anatomia obrigatória

```
skills/<nome>/
├── SKILL.md        ← exatamente este nome (maiúsculas). skill.md não é achado no Linux/CI
├── references/     ← opcional: docs carregadas sob demanda
└── scripts/        ← opcional: scripts executáveis
```

```yaml
---
name: <prefixo>-<nome>           # = nome da pasta; minúsculas e hífens
description: O que faz e QUANDO usar.
metadata:
  bundle: core | gcp-firebase | saas-multitenant | marketing | social | data | design | video | ios
  tags: "palavras, chave"
---
```

## Adicionar uma skill

O harness guarda a biblioteca completa; cada projeto instala os bundles que usa e adapta a cópia
em `.agents/skills/` (valores do projeto vêm do `PROJECT.md`).

1. Criar `skills/<prefixo>-<nome>/SKILL.md` com o frontmatter acima. Skill de terceiro copiada:
   manter o `LICENSE` na pasta e registrar `metadata.upstream` + `metadata.upstream_commit`, depois de
   revisar scripts (rede, subprocess, segredos).
2. Listar o nome no bundle correspondente em `bundles.yaml`.
3. Sem caminhos de máquina nem IDs de projeto fixos. Valores do projeto vêm do `PROJECT.md`.
4. Conferir: `npm test` (todo item do bundles.yaml existe) e `harness list`.
5. Commit + push. Projetos novos já a encontram (`harness init`), e os existentes atualizam com `harness update`.
