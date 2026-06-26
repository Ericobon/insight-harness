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

1. **Agent-First** — Delegue a agentes especializados para tarefas de domínio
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
| `architect` | Design de sistema e escalabilidade | Decisões arquiteturais |
| `tech-lead` | Guardião de arquitetura e bounded contexts | PRs, review de design |
| `security-sentinel` | Detecção de vulnerabilidades + LGPD | Antes de commits, código sensível |
| `code-reviewer` | Qualidade e manutenibilidade | Após escrever/modificar código |
| `tdd-guide` | Test-driven development | Features novas, bug fixes |
| `deploy-engineer` | Deploy GCP Cloud Run | Deploys, rollbacks |
| `harness-optimizer` | Ajuste fino do harness | Quando o harness precisa evoluir |

### Agentes Locais do Projeto (em `.claude/agents/`)

Consulte `.claude/README.md` do projeto para agentes específicos.

---

## Orquestração de Agentes

Use agentes proativamente sem esperar o usuário pedir:
- Request de feature complexa → **planner**
- Código recém escrito/modificado → **code-reviewer**
- Bug fix ou nova feature → **tdd-guide**
- Decisão arquitetural → **architect**
- Código sensível ou antes de commit → **security-sentinel**

Use execução paralela para operações independentes — lance múltiplos agentes simultaneamente.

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
2. **Planejar** — usar `planner`, identificar dependências e riscos
3. **TDD** — usar `tdd-guide`, escrever testes primeiro, implementar, refatorar
4. **Review** — usar `code-reviewer`, resolver issues CRITICAL/HIGH
5. **Commitar** — formato convencional, PR summary completo

### Git workflow:
```
<tipo>: <descrição>
Tipos: feat, fix, refactor, docs, test, chore, perf, ci
```

---

## Multi-Tenant (EsferaZap/SaaS)

- Toda query/rule **afirma que o usuário pertence ao `orgId`**
- Negar cross-org por padrão
- Pathern: `orgs/{orgId}/{recurso}`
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
└── damage-control-rules.yaml  ← Política de operações destrutivas
```

---

## Métricas de Sucesso

- Todos os testes passam com 80%+ de cobertura
- Sem vulnerabilidades de segurança
- Código legível e manutenível
- Performance dentro do SLA
- Requisitos do usuário atendidos
