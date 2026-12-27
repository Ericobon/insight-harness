# CLAUDE.md — InsightEsfera Global Harness

> **Camada global**: estas regras valem para todos os projetos InsightEsfera.
> Cada projeto complementa com seu próprio `CLAUDE.md` local.

## Comportamento

- Faça o que foi pedido, nada mais. Se aparecer trabalho extra que valha a pena, liste no fim da resposta em vez de fazer.
- Leia o `PROJECT.md` do projeto antes de mudar algo: ele é a fonte de verdade.
- Prefira editar um arquivo existente. Crie arquivo ou documentação (`*.md`) só quando o pedido precisar.
- Se a dúvida muda o resultado (escopo, regra de negócio, ação difícil de desfazer), pergunte. O resto, decida e conte o que assumiu.
- Rode só os testes do que mudou enquanto trabalha e a suíte completa uma vez, no fim. Repita só se algo mudou depois.
- No fim, conte o que falhou, o que você presumiu e o que não verificou. Sem nada disso, basta dizer o que foi feito e testado.
- Nunca comite segredos, credenciais, `.env` ou chaves de API.

### Placeholders e serviço que não pode ser tocado

Arquivos reutilizáveis (`agents/`, `skills/`, `rules/`) usam `<GCP_PROJECT>`, `<SERVICE>`, `<SERVICE_LEGADO>` e `<REGION>`. Para resolver, nesta ordem:
1. `PROJECT.md`, seção "Infra & Deploy Targets".
2. Inspeção do repositório, só para valor técnico: `gcloud config get-value project`, `firebase use`, `package.json`, `cloudbuild.yaml`.
3. Perguntar ao usuário.

**Regra dura:** qual serviço fatura e não pode ser tocado (`<SERVICE_LEGADO>`) não se descobre sozinho. Se não estiver no `PROJECT.md`, pergunte
antes de qualquer deploy. Nunca publique nem altere um serviço cuja criticidade você não confirmou.

### Economia de Tokens (Graphify)

Em exploração ampla, código grande ou refactor, consulte o mapa antes de abrir vários arquivos: `graphify explain "Nome"`, `graphify affected "Nome"`,
`graphify path "A" "B"`. Para arquivo já conhecido, leia direto. O mapa se atualiza sozinho onde os hooks da máquina estão instalados; sem eles, rode
`graphify update .` na raiz depois de mudar a estrutura. Instalação e detalhes: `@GRAPHIFY.md`

### Contexto: resumir aos 80% e seguir

O Claude Code resume a conversa sozinho aos 200 mil tokens (`global/settings.json`) e continua a tarefa, sem `/clear`.

- Salve na hora, não no fim: decisão do dono, restrição, etapa concluída e próximo passo vão logo para o arquivo do projeto.
- Assunto novo pede conversa nova: sugira `/clear` ao usuário. O agente não consegue dar esse comando.
- Ao mexer no limite, nunca defina só a porcentagem: sem `autoCompactWindow`, os 80% contam sobre 1 milhão e o resumo só vem aos 800 mil.

### Delegação Multi-LLM

Trabalho sem julgamento (resumir, extrair, classificar, traduzir, rascunho de copy, boilerplate) pode sair do modelo principal, sem o usuário pedir:

- **Texto público:** NVIDIA NIM, grátis. A NVIDIA guarda o que recebe: nunca mande código de repositório privado, dado do dono, de cliente ou lead,
  e-mail, conta, chave ou estudo próprio. Na dúvida se é público, não mande.
- **Todo o resto, projeto de cliente ou NIM fora do ar:** agente `haiku-worker`.
- **Fica com você:** arquitetura, segurança, código de produção e decisão técnica. Tarefa pequena, faça direto: chamar outro modelo também custa.

```bash
python "C:\Users\Boni\Desktop\projects\Insight-esfera\insight-assistant\scripts\nvidia_cli.py" --model nemotron -n <tokens> "<prompt>"
```

Revise o resultado e registre a delegação em `docs/glm-delegation-log.md` do projeto. Subagente genérico sempre com `model` explícito.
Modelos vivos, mortos e roteamento: `@../model-router/router.md`

### Antagonist Reviewer

Segunda opinião cética da casa. Chame o agente `antagonist-reviewer` quando a sessão envolver:
- decisão de arquitetura (serviço, rota, contrato, tenancy);
- segurança, LGPD ou dado sensível (upload, biometria, outbound);
- preço ou mudança de produto (planos, add-ons, upsell);
- publicação de função nova em produção (antes, ou logo depois).

O parecer não bloqueia, mas a sessão só fecha depois de responder aos pontos de severidade alta: corrigir ou justificar por escrito.
Tarefa simples não precisa.

### Knowledge Management (Obsidian)

Ao fim de sessão relevante (decisão, integração, bug difícil), documente no vault com a skill `dev-obsidian-sync`: nota por tema, nunca por data.
Vault: `C:\Users\Boni\Desktop\projects\obsedian-mental\ericos-mind\`. Formato: `@OBSIDIAN.md`
Fato curto que só o agente usa (preferência, feedback) vai para a memória nativa do Claude Code, não para o Obsidian.

### NotebookLM

Acesso pelo MCP `notebooklm` (skill `notebooklm-research`) ou pelo MCP oficial do Google. Erro de login e configuração: `@NOTEBOOKLM.md`

## Recursos nativos do Claude Code

Prefira o mecanismo nativo a improvisar com arquivos soltos:
- **Plan Mode** para feature complexa ou refactor grande: o usuário aprova o plano antes da escrita.
- **Subagentes** só quando a leitura é grande ou as frentes são independentes; o que cabe direto, faça direto. `isolation: "worktree"` para experimento.
- **`/code-review`** para o diff atual. O agente `code-reviewer` ou `security-sentinel`, para escopo maior. `/code-review ultra` é cobrado e só o usuário dispara.
- **Hook em `settings.json`** para "sempre que X, faça Y": memória não dispara ação.

## Código

- Nada na raiz do projeto: `/src` ou `/app`, `/tests`, `/docs`, `/scripts`, `/infra`.
- Domain-Driven Design com bounded contexts. Arquivos com menos de 500 linhas.
- Interfaces tipadas nas APIs públicas; dados imutáveis (crie objetos novos em vez de alterar).
- Testes: cobertura mínima de 80%; TDD quando couber; unit, integration e e2e nos fluxos críticos.
- Commits: `<tipo>: <descrição>`, com `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf` ou `ci`.

## Segurança (antes de qualquer commit)

- Segredos só no Secret Manager (GCP) ou em `.env` local, nunca no código.
- Entrada validada em toda fronteira do sistema; queries parametrizadas; HTML sanitizado.
- Rate limiting em todos os endpoints; mensagem de erro sem dado sensível.
- Multi-tenancy: isolamento `orgs/{orgId}` por padrão; negar acesso entre organizações.

## Stack InsightEsfera

- **Cloud**: GCP — Cloud Run, Firebase, Firestore, Vertex AI, Secret Manager
- **Frontend**: Next.js, React, TypeScript · **Backend**: TypeScript (Node.js), Python
- **Banco**: Firestore (principal), PostgreSQL (quando necessário) · **Auth**: Firebase Auth
- **CI/CD**: GitHub Actions + Cloud Build · **Cobrança**: Stripe
- Deploy por serviço, com rollback individual. Vertex AI com context cache; Cloud Run com cold start mitigado.

## Módulo de Design

Em tarefa de UI/UX, leia antes:
- `@../design/craft/RULES.md` — craft universal de interface
- `@../design/design-systems/insight-esfera/DESIGN.md` — sistema de design InsightEsfera

## Qualidade

- Build verde antes de qualquer commit.
- Lighthouse Performance acima de 90 nas interfaces.
- Nenhuma vulnerabilidade CRITICAL ou HIGH sem solução.
- Mudança em produção: smoke test antes e depois.

# Compact instructions

Ao resumir a conversa, preserve:
- pedidos e correções do usuário, com as palavras dele, e as perguntas que ele ainda não respondeu;
- decisões, regras e proibições em vigor;
- arquivos mudados (caminho completo), branch e o que está sem commit;
- testes rodados, com o resultado, e erros já resolvidos;
- o próximo passo exato.

Descarte conteúdo de arquivo que dá para reler, saída de comando e tentativa abandonada.
