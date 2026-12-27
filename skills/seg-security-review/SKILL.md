---
name: seg-security-review
description: Auditoria de segurança de código que já existe — chave ou senha exposta, OWASP, LGPD, isolamento entre clientes (multi-tenant) e regras do Firestore. Use sempre que pedirem para revisar, auditar, conferir ou dar parecer de segurança ou privacidade, ou antes de publicar em produção, mesmo que o pedido cite um ponto só. Para escrever ou corrigir o código, use seg-secure-code.
metadata:
  bundle: core
  tags: "seguranca, owasp, lgpd, secrets, multi-tenant"
---

# Security Review Skill

## Quando usar

- Antes de qualquer PR em código sensível
- Após implementar autenticação, autorização ou billing
- Antes de deploy em produção
- Ao integrar novos serviços externos

## Como executar

### 1. Scan de Secrets

```bash
# Procurar possíveis secrets hardcoded
grep -rn --include="*.ts" --include="*.py" --include="*.js" \
  -E "(password|secret|api_key|token|credential)\s*=\s*['\"][^'\"]{8,}" \
  src/ apps/ packages/ --color

# Verificar se .env está no .gitignore
grep "\.env" .gitignore || echo "WARN: .env pode não estar no .gitignore"
```

### 2. Análise de Regras Firestore

```javascript
// Verificar padrão de isolamento org-scoped
// Toda regra DEVE verificar:
// allow read, write: if request.auth != null
//   && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.orgId == orgId;
```

> ⚠️ **GOTCHA de semântica de rules (custou um vazamento em prod, 2026-09-21):**
> no Firestore os `allow` de regras que casam o mesmo path são unidos por **OR** — um
> `deny` (`if false`) NUNCA sobrepõe um `allow` de outra regra que também casa. Um
> `match /orgs/{orgId}/{document=**} { allow read: if isMember() }` concede leitura a
> **qualquer subdoc**, e um `match /orgs/{orgId}/credentials/{d} { allow read: if false }`
> irmão é **decorativo** — o wildcard vence. Não dá pra "subtrair" acesso.
> **Regra prática:** segredo/token/PII sensível (accessToken OAuth, PIN, chave) **NÃO**
> pode viver sob uma subárvore com wildcard de leitura por membro. Guarde em coleção
> top-level com `if false` (ou Secret Manager) e leia server-side via Admin SDK.
> Ao auditar: para cada doc com campo sensível, cheque se algum wildcard ancestral
> concede read. Teste no emulador com um membro de baixo privilégio (não só cross-org).

### 3. Scan de XSS (Frontend)

```bash
# Verificar uso de dangerouslySetInnerHTML sem sanitização
grep -rn "dangerouslySetInnerHTML" apps/ --include="*.tsx"

# Verificar uso de innerHTML
grep -rn "innerHTML\s*=" apps/ --include="*.ts" --include="*.tsx"
```

### 4. Validação de Input

Verificar que todas as APIs têm:
- Schema validation (Zod, Joi, etc.)
- Rate limiting middleware
- CORS configurado corretamente

## Checklist Rápido

```markdown
## Security Checklist

### Secrets
- [ ] Sem hardcoded secrets em código fonte
- [ ] .env no .gitignore
- [ ] Secrets no GCP Secret Manager

### Multi-tenancy
- [ ] Toda query valida orgId
- [ ] Cross-org impossível via Firestore rules
- [ ] Rules testadas no emulador (com membro de baixo privilégio, não só cross-org)
- [ ] Nenhum segredo/token/PII sob wildcard de leitura por membro (ver gotcha acima)

### API
- [ ] Inputs validados com schema
- [ ] Rate limiting ativo
- [ ] Auth verificado em todos os endpoints

### LGPD
- [ ] Consentimento verificado antes de outbound
- [ ] Opt-out implementado
- [ ] Dados com proveniência documentada
```
