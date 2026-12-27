# InsightEsfera — Agent Guide (Universal)

> **Para todos os executores**: Claude Code, Gemini, OpenAI Codex CLI, Cursor, Kiro, etc.
> Este arquivo é o guia universal. Cada executor também pode ter seu arquivo de configuração específico.

---

## TL;DR — Leia isso primeiro

```
╔══════════════════════════════════════════════════════════════════╗
║  1. SEMPRE leia PROJECT.md antes de qualquer ação relevante     ║
║  2. NUNCA comite segredos, .env, ou chaves de API               ║
║  3. Damage-control SEMPRE ativo — respeite os hooks             ║
║  4. Skills em .claude/skills/ — consulte antes de reinventar    ║
║  5. Agentes disponíveis em .claude/agents/ e agents/            ║
║  6. Multi-tenant: toda query afirma orgs/{orgId}                ║
╚══════════════════════════════════════════════════════════════════╝
```

---

## Princípios Core

1. **Delegar o que compensa** — Agente para leitura grande, frente independente ou segunda opinião; o que cabe direto, faça direto
2. **Test-Driven** — Escreva testes antes da implementação, cobertura 80%+
3. **Security-First** — Nunca comprometa segurança; valide todos os inputs
4. **Imutabilidade** — Sempre crie novos objetos, nunca mute existentes
5. **Planejar antes de Executar** — Para features complexas, planeje primeiro

---

## Agentes Disponíveis

### Agentes Cross-Projeto (em `agents/`)

| Agente | Propósito | Quando usar |
|--------|-----------|-------------|
| `planner` | Planejamento de implementação | Features complexas, refactoring |
| `tech-lead` | Guardião de arquitetura e bounded contexts | PRs, review de design |
| `security-sentinel` | Detecção de vulnerabilidades + LGPD | Antes de commits, código sensível |
| `code-reviewer` | Qualidade e manutenibilidade | Após escrever/modificar código |
| `deploy-engineer` | Deploy GCP Cloud Run | Deploys, rollbacks |
| `antagonist-reviewer` | Parecer independente e cético (approach + riscos + segurança) | **Obrigatório** em arquitetura, segurança/LGPD, preço ou produto e função nova em produção. Não bloqueia. |
| `haiku-worker` | Trabalho mecânico em modelo barato | Varrer arquivos, resumir log, rodar teste demorado, converter formato |
| `harness-refiner` | Novidades oficiais da Anthropic e melhoria do harness | "O que há de novo", "vale instalar X" |
| `market-researcher` | Pesquisa de mercado e ICP | Validação de oportunidade, análise competitiva |
| `campaign-manager` | Orquestração de campanhas outbound | Planejar/executar campanhas B2B |
| `copywriter` | Copy de marketing e landing pages | Geração de copy, mensagens outbound |

> Os `model:` dos agentes usam **aliases** (`sonnet`, `opus`), não ids fixos — assim não quebram quando o modelo evolui. O antagonista roda em `opus`, o `haiku-worker` em `haiku` e os demais em `sonnet`.

### Agentes Locais do Projeto (em `.claude/agents/`)

Consulte `.claude/README.md` do projeto para agentes específicos.

---

## Orquestração de Agentes

### Regra: delegar quando compensa

Cada agente começa do zero, com contexto próprio, e devolve só a conclusão. Isso economiza quando há muita leitura e custa mais quando a tarefa é
pequena. Não espere o usuário pedir, mas delegue só nestes casos:
- **Leitura grande** (muitos arquivos, "onde está X", log longo): agente de busca ou `haiku-worker`. Onde houver mapa, `graphify` vem antes.
- **Frentes independentes:** vários agentes numa só mensagem, em paralelo.
- **Segunda opinião ou especialidade:** o agente da tabela acima, quando o escopo for maior que o diff atual. Para o diff, `/code-review`.

O resto, faça direto: tarefa pequena, arquivo já conhecido ou assunto que já está no contexto.

- **Salve o contexto na hora.** Perto do limite, o executor resume a conversa e segue sozinho, às vezes no meio da tarefa. Decisão do dono, etapa concluída e próximo passo vão logo para um arquivo do projeto. No Claude Code o limite é 200 mil tokens (`global/settings.json`).
- **Modelo e esforço pela tarefa**, não pelo máximo: ver `model-router/router.md`.

### Gatilho do Antagonista

Peça o parecer do `antagonist-reviewer`, sem esperar o usuário pedir, quando a sessão envolver:
- decisão de arquitetura (serviço, rota, contrato, tenancy) ou ação difícil de desfazer, como migração de dados;
- segurança, LGPD ou dado sensível;
- preço ou mudança de produto;
- publicação de função nova em produção (antes, ou logo depois).

O parecer não bloqueia, mas a sessão só fecha depois de responder aos pontos de severidade alta: corrigir ou justificar por escrito.
Tarefa simples não precisa.

### Mecânica de acionamento (Claude Code)

Os agentes do pool são acionados via **`Agent` tool com `subagent_type`**:
- **`fork`** — herda todo o contexto da sessão; roda em background e mantém output pesado fora da janela principal.
- **fresh agent** (qualquer outro tipo) — parte do zero; use quando a subtarefa não precisa do histórico.
- **`isolation: "worktree"`** — cópia git isolada (auto-limpa se nada mudar); para experimentos que não podem tocar a árvore principal.
- Continue um agente existente via **`SendMessage`** (mantém contexto) em vez de recriar.

---

## Segurança (Antes de QUALQUER commit)

```
✗ Sem hardcoded secrets (API keys, senhas, tokens)
✓ Todas entradas do usuário validadas
✓ SQL injection prevention (queries parametrizadas)
✓ XSS prevention (HTML sanitizado)
✓ CSRF protection ativado
✓ Auth/authorization verificados
✓ Rate limiting em todos os endpoints
✓ Mensagens de erro não vazam dados sensíveis
```

**Se encontrar security issue**: PARE → use `security-sentinel` → corrija issues CRITICAL → rotacione secrets expostos → revise codebase por issues similares.

---

## Coding Style

**Imutabilidade (CRÍTICO):** Sempre crie novos objetos, nunca mute. Retorne novas cópias com mudanças aplicadas.

**Organização de arquivos:** Muitos arquivos pequenos > poucos arquivos grandes. 200-400 linhas típico, 800 máximo. Organize por feature/domínio, não por tipo. Alta coesão, baixo acoplamento.

**Error handling:** Trate erros em cada nível. Mensagens user-friendly na UI. Log com contexto detalhado server-side. Nunca swallow errors silenciosamente.

**Input validation:** Valide toda entrada do usuário nas fronteiras do sistema. Use schema-based validation. Fail fast com mensagens claras.

**Checklist de qualidade:**
- Funções pequenas (< 50 linhas), arquivos focados (< 800 linhas)
- Sem deep nesting (> 4 níveis)
- Error handling adequado, sem valores hardcoded
- Identificadores legíveis e bem nomeados

---

## Workflow de Desenvolvimento

1. **Ler PROJECT.md** — fonte de verdade do projeto
2. **Planejar** — Plan Mode nativo (ou agente `planner` p/ features complexas); identificar dependências e riscos. Tarefa com 3+ passos → manter task list nativa.
3. **TDD** — escrever testes primeiro, implementar, refatorar (RED → GREEN → REFACTOR)
4. **Review** — `/code-review` no diff (ou agente `code-reviewer`/`security-sentinel` p/ escopo maior); resolver issues CRITICAL/HIGH
5. **Commitar** — formato convencional, PR summary completo

### Git workflow:
```
<tipo>: <descrição>
Tipos: feat, fix, refactor, docs, test, chore, perf, ci
```

---

## Multi-Tenant (projetos SaaS)

> Aplica-se a projetos SaaS multi-tenant. O nome dos serviços e o path exato vêm do `PROJECT.md` de cada projeto.

- Toda query/rule **afirma que o usuário pertence ao `orgId`**
- Negar cross-org por padrão
- Pattern: `orgs/{orgId}/{recurso}`
- Rules testadas no emulador antes de mergear

---

## Estrutura de Projeto Padrão

```
{projeto}/
├── CLAUDE.md          ← Constituição do projeto (leia PRIMEIRO)
├── AGENTS.md          ← Este guia (ou link para harness)
├── PROJECT.md         ← Fonte de verdade: objetivos, stack, decisões
├── .claude/
│   ├── README.md      ← O que tem aqui e quando usar
│   ├── settings.json  ← Hooks automáticos de damage-control
│   ├── skills/        ← Skills específicas do projeto
│   └── agents/        ← Agentes específicos do projeto
└── damage-control-rules.json  ← Política de operações destrutivas (aplicada pelo guard)
```

---

## Métricas de Sucesso

- Todos os testes passam com 80%+ de cobertura
- Sem vulnerabilidades de segurança
- Código legível e manutenível
- Performance dentro do SLA
- Requisitos do usuário atendidos
