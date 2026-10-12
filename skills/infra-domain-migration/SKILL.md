---
name: infra-domain-migration
description: Migração completa de domínio ou subdomínio (DNS Porkbun + Firebase Hosting + SSL + atualização de código e redirects 301). Use quando o usuário pedir para migrar, trocar ou configurar domínio customizado, apontar DNS ou provisionar SSL.
metadata:
  bundle: gcp-firebase
  tags: "dominio, dns, firebase-hosting, ssl, porkbun"
---

# Domain Migration - Skill Unificada

Gerencia migrações de domínio completas (DNS + Firebase Hosting + código).

> **Valores de exemplo.** `saasesfera`, `insightesfera.io`, `esferazap-api` e o caso chat → nously
> vêm do projeto Nously. Projeto GCP, site do Hosting, domínio e serviços reais estão no `PROJECT.md`
> do projeto atual — substitua antes de rodar qualquer comando.

## Triggers Automáticos

Quando o usuário menciona:
- "migrar domínio", "trocar domínio", "configurar domínio customizado"
- "DNS", "Porkbun", "Firebase Hosting", "SSL"
- Fornece credenciais Porkbun ou menciona `.env.porkbun`

## Fluxo Completo

### 1. Preparação
```bash
# Verificar credenciais
[ -f .env.porkbun ] && echo "✓ Credenciais Porkbun encontradas"

# Verificar Firebase auth
gcloud auth application-default print-access-token > /dev/null && echo "✓ Auth GCP OK"
```

### 2. Configurar DNS (Porkbun)

**Opção A: API REST** (tentar primeiro)
```bash
source .env.porkbun
curl -X POST https://porkbun.com/api/json/v3/dns/create/insightesfera.io \
  -H "Content-Type: application/json" \
  -d "{
    \"apikey\": \"$PORKBUN_API_KEY\",
    \"secretapikey\": \"$PORKBUN_SECRET_API_KEY\",
    \"name\": \"SUBDOMAIN\",
    \"type\": \"CNAME\",
    \"content\": \"SITE_NAME.web.app\",
    \"ttl\": \"600\"
  }"
```

**Opção B: Browser Automation** (fallback se API retornar 403)
```typescript
// Via MCP Chrome tools
1. mcp__claude-in-chrome__tabs_context_mcp()
2. mcp__claude-in-chrome__navigate("https://porkbun.com/account/domainsSpeedy")
3. Clicar "Details" do domínio
4. Clicar "DNS RECORDS"
5. mcp__claude-in-chrome__form_input() para preencher:
   - Type: CNAME
   - Host: SUBDOMAIN
   - Target: SITE_NAME.web.app
   - TTL: 600
6. Clicar "Add"
```

**Verificação DNS:**
```bash
nslookup SUBDOMAIN.insightesfera.io 8.8.8.8
# Deve retornar: SITE_NAME.web.app -> IP
```

### 3. Adicionar Domínio no Firebase

**Opção A: REST API**
```bash
TOKEN=$(gcloud auth application-default print-access-token)
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"certPreference": "AUTOMATIC"}' \
  "https://firebase.googleapis.com/v1beta1/projects/saasesfera/sites/SITE_NAME/customDomains?customDomainId=SUBDOMAIN.insightesfera.io"
```

**Opção B: Browser Automation**
```typescript
1. Navigate to Firebase Console
2. Hosting > Sites > SITE_NAME > Domains
3. "Add custom domain"
4. Digite SUBDOMAIN.insightesfera.io
5. Confirmar
```

### 4. Aguardar Provisão SSL

```bash
TOKEN=$(gcloud auth application-default print-access-token)
echo "⏳ Aguardando SSL (estimativa: 15min)..."

while true; do
  status=$(curl -s -H "Authorization: Bearer $TOKEN" \
    "https://firebase.googleapis.com/v1beta1/projects/saasesfera/sites/SITE_NAME/customDomains/SUBDOMAIN.insightesfera.io" \
    | grep -oP '"certStatus":\s*"\K[^"]+')
  
  echo "[$(date +%H:%M:%S)] Status: $status"
  
  if [[ "$status" == "CERT_ACTIVE" ]]; then
    echo "✅ SSL provisionado!"
    break
  elif [[ "$status" == "" ]]; then
    echo "❌ Erro ao verificar status. Verifique manualmente."
    break
  fi
  
  sleep 120  # Checar a cada 2 minutos
done
```

### 5. Atualizar Código (se necessário)

**Exemplo: chat → nously**

```bash
# Global replace em arquivos relevantes
find apps/dashboard apps/esferazap-api packages -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.md" \) \
  -exec sed -i 's/OLD_DOMAIN/NEW_DOMAIN/g' {} +

# Arquivos específicos que sempre precisam atualização:
# - apps/esferazap-api/src/services/BillingService.ts (DASHBOARD_BASE)
# - apps/esferazap-api/src/services/EmailService.ts (links em emails)
# - apps/dashboard/next.config.ts (redirects 301 do domínio antigo)
# - firebase.json (site name)

# Build e deploy
npm run build -w @esferazap/shared-types
npm run build -w @esferazap/api
npm run build -w dashboard

gcloud builds submit . --config infra/cloudbuild-esferazap-api.yaml --project saasesfera
gcloud builds submit . --config infra/cloudbuild-dashboard.yaml --project saasesfera

gcloud run deploy esferazap-api --image gcr.io/saasesfera/esferazap-api:latest --region us-central1 --project saasesfera --quiet
gcloud run deploy dashboard --image gcr.io/saasesfera/dashboard:latest --region us-central1 --project saasesfera --allow-unauthenticated --quiet

firebase deploy --only hosting
```

### 6. Verificação Final

```bash
# SSL ativo
curl -I https://NEW_DOMAIN.insightesfera.io | grep "HTTP/2 200"

# Redirect 301 funcionando (se configurado)
curl -I https://OLD_DOMAIN.insightesfera.io | grep "301"

# Smoke-tests
curl https://NEW_DOMAIN.insightesfera.io/api/zap/health

# Motor intacto
curl https://insightesfera-backend-h36i3pdabq-uc.a.run.app/health
```

## Checklist Pós-Migração

- [ ] DNS propagado (nslookup)
- [ ] SSL ativo (CERT_ACTIVE no Firebase)
- [ ] HTTPS funciona sem erros
- [ ] Redirect 301 configurado (opcional mas recomendado para SEO)
- [ ] Código atualizado com novo domínio
- [ ] Builds passando
- [ ] Serviços deployados
- [ ] Smoke-tests OK
- [ ] Motor live intacto
- [ ] Documentar em MEMORY.md se houver lições aprendidas

## Troubleshooting

### DNS não propaga
```bash
# Verificar no registrador
curl -X POST https://porkbun.com/api/json/v3/dns/retrieve/insightesfera.io \
  -H "Content-Type: application/json" \
  -d "{\"apikey\":\"$PORKBUN_API_KEY\",\"secretapikey\":\"$PORKBUN_SECRET_API_KEY\"}"

# Verificar no Google DNS (mais rápido)
nslookup SUBDOMAIN.insightesfera.io 8.8.8.8
```

### SSL não provisiona
- Firebase precisa verificar DNS primeiro → aguardar 2-5min após criar DNS
- Verificar status: `certStatus` no Firebase REST API
- Se stuck em PENDING_VERIFICATION: checar se DNS aponta corretamente
- Se CERT_EXPIRING_SOON: Firebase renova automaticamente

### API Porkbun retorna 403
- **Causa comum**: API Access não habilitado no domínio ou IP whitelisting
- **Solução**: usar browser automation via MCP Chrome (100% sucesso)

### Redirect 301 não funciona
- Verificar next.config.ts → `async redirects()` com `permanent: true`
- Testar com curl: `curl -I https://OLD_DOMAIN` deve retornar `301` + `Location: https://NEW_DOMAIN`
- Next.js revalidation cache: aguardar ~60s ou limpar cache

## Caso de Uso Real: chat → nously (2026-06-29)

**Resultado:**
- DNS configurado via browser automation (API 403) ✅
- Propagação DNS: 2 minutos ✅
- Firebase domínio adicionado (status: Needs setup) ✅
- SSL: aguardando (~15min) ⏳
- Código atualizado e deployado ✅

**Lições:**
1. API Porkbun pode ter restrições — browser automation é confiável
2. DNS propaga MUITO rápido no Google DNS (2-5min)
3. SSL é o gargalo (15-20min automático)
4. Documentar skills ANTES de precisar usá-las novamente

## Integração com Outros Skills

- **infra-porkbun-dns**: chamado internamente (DNS config)
- **infra-firebase-custom-domain**: chamado internamente (Firebase Hosting)
- **infra-cloud-run-deploy**: chamado se código mudar (apps)

## Métricas

**Tempo estimado total:** 20-30min
- DNS: 5min (manual browser) ou 1min (API)
- Propagação DNS: 2-5min
- Firebase SSL: 15-20min (automático)
- Código + deploy: 5-10min (se necessário)
