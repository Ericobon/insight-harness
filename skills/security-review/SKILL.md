---
name: security-review
description: Skill de revisão de segurança completa. Executa checklist de OWASP, LGPD, secrets e multi-tenancy para o ecossistema InsightEsfera.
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
- [ ] Rules testadas no emulador

### API
- [ ] Inputs validados com schema
- [ ] Rate limiting ativo
- [ ] Auth verificado em todos os endpoints

### LGPD
- [ ] Consentimento verificado antes de outbound
- [ ] Opt-out implementado
- [ ] Dados com proveniência documentada
```
