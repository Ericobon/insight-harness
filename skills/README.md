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

## Anatomia obrigatória

```
skills/<nome>/
├── SKILL.md        ← exatamente este nome (maiúsculas). skill.md não é achado no Linux/CI
├── references/     ← opcional: docs carregadas sob demanda
└── scripts/        ← opcional: scripts executáveis
```

```yaml
---
name: <nome>                     # = nome da pasta; minúsculas e hífens
description: O que faz e QUANDO usar.
metadata:
  bundle: core | gcp-firebase | saas-multitenant | marketing | data | video | ios
  tags: "palavras, chave"
---
```

## Adicionar uma skill

1. Criar `skills/<nome>/SKILL.md` com o frontmatter acima.
2. Listar o nome no bundle correspondente em `bundles.yaml`.
3. Sem caminhos de máquina nem IDs de projeto fixos. Valores do projeto vêm do `PROJECT.md`.
4. Conferir: `npm test` (todo item do bundles.yaml existe) e `harness list`.
5. Commit + push. Projetos novos já a encontram (`harness init`), e os existentes atualizam com `harness update`.
