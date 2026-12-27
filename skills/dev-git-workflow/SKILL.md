---
name: dev-git-workflow
description: Padrão de git da casa — nome de branch, mensagem de commit, título e descrição de PR, hotfix e fluxo até o merge. Use sempre que for commitar, separar mudanças em commits, criar branch, abrir PR ou explicar o fluxo de git do time, mesmo que o pedido seja só "faz o commit". Não use para dúvida geral de comando git nem para consultar histórico ou status.
metadata:
  bundle: core
  tags: "git, commits, branches, pr"
---

# Git Workflow Skill

## Convenção de Commits (Conventional Commits)

```
<tipo>(<escopo>): <descrição curta>

[corpo opcional]

[footer opcional]
```

### Tipos

| Tipo | Quando usar |
|------|-------------|
| `feat` | Nova feature |
| `fix` | Bug fix |
| `refactor` | Refactoring sem mudança de comportamento |
| `docs` | Apenas documentação |
| `test` | Adição ou correção de testes |
| `chore` | Manutenção, deps, configs |
| `perf` | Melhoria de performance |
| `ci` | Mudanças em CI/CD |
| `security` | Fix de segurança |

### Exemplos

```bash
feat(api): add lead creation endpoint with LGPD validation
fix(firestore-rules): prevent cross-org data access in leads collection
refactor(dashboard): extract useOrg hook from auth context
test(api): add integration tests for campaign worker
security: rotate exposed API key in production
```
> Escopos (`api`, `dashboard`, etc.) são ilustrativos — use os nomes de serviço/pacote reais do projeto (ver PROJECT.md).

## Branch Strategy

```
main                    ← Produção sempre estável
├── develop             ← Integração (opcional)
├── feat/nome-feature   ← Feature branches
├── fix/nome-bug        ← Bug fix branches
└── hotfix/urgente      ← Hotfix direto em main
```

## PR Workflow

### Antes do PR
```bash
# 1. Garantir testes passando
npm test

# 2. Build verde
npm run build

# 3. Smoke test do serviço legado em produção (se mudou infra)
curl -s https://<SERVICE_LEGADO_URL>/health

# 4. Security check
# Usar security-sentinel agent
```

### PR Description Template

```markdown
## O que muda?
[Descrição clara da mudança]

## Por que?
[Contexto e motivação]

## Como testar?
1. [Passo 1]
2. [Passo 2]

## Checklist
- [ ] Testes passando
- [ ] Build verde
- [ ] Sem secrets hardcoded
- [ ] Serviço legado em produção não afetado (se infra mudou)
- [ ] Firestore rules testadas no emulador (se aplicável)
```

## Comandos Úteis

```bash
# Status rápido
git status && git diff --stat

# Log bonito
git log --oneline --graph --decorate -20

# Stash com mensagem
git stash push -m "WIP: nome-da-feature"

# Undo último commit (manter mudanças)
git reset --soft HEAD~1

# Ver mudanças de um arquivo no tempo
git log --follow -p -- path/to/file
```
