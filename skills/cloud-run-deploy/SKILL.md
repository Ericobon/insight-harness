---
name: cloud-run-deploy
description: Skill de deploy seguro no GCP Cloud Run para o ecossistema InsightEsfera. Zero-downtime, smoke test e rollback.
---

# Cloud Run Deploy Skill

## Serviços do Ecossistema

| Serviço | Criticalidade | Projeto GCP |
|---------|--------------|-------------|
| `apps/backend` (motor) | 🔴 CRÍTICO — NÃO MEXER NO MVP | saasesfera |
| `apps/esferazap-api` | 🟡 ALTA | saasesfera |
| `apps/dashboard` | 🟡 ALTA | saasesfera |

## Deploy Seguro (esferazap-api)

```bash
# Passo 1: Build
cd apps/esferazap-api
npm run build

# Passo 2: Submit para Cloud Build
gcloud builds submit \
  --tag gcr.io/saasesfera/esferazap-api:$(git rev-parse --short HEAD) \
  --project saasesfera

# Passo 3: Deploy sem tráfego (teste primeiro)
gcloud run deploy esferazap-api \
  --image gcr.io/saasesfera/esferazap-api:$(git rev-parse --short HEAD) \
  --region us-central1 \
  --platform managed \
  --no-traffic \
  --project saasesfera

# Passo 4: Verificar nova revisão
REVISION=$(gcloud run revisions list \
  --service esferazap-api \
  --region us-central1 \
  --project saasesfera \
  --format="value(metadata.name)" \
  --limit 1)

gcloud run revisions describe $REVISION \
  --region us-central1 \
  --project saasesfera

# Passo 5: Teste de fumaça na nova revisão
NEW_URL=$(gcloud run revisions describe $REVISION \
  --region us-central1 \
  --project saasesfera \
  --format="value(status.url)")

curl -s $NEW_URL/health | jq .

# Passo 6: Migrar tráfego gradualmente (10% → 100%)
gcloud run services update-traffic esferazap-api \
  --to-revisions=$REVISION=10 \
  --region us-central1 \
  --project saasesfera

# Aguardar 5 minutos, monitorar logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=esferazap-api" \
  --limit 50 --project saasesfera

# Passo 7: Migrar 100% se OK
gcloud run services update-traffic esferazap-api \
  --to-revisions=$REVISION=100 \
  --region us-central1 \
  --project saasesfera

# Passo 8: Smoke test do motor (SEMPRE verificar após deploy)
curl -s https://[motor-url]/health
```

## Rollback Imediato

```bash
# Listar últimas revisões
gcloud run revisions list \
  --service esferazap-api \
  --region us-central1 \
  --project saasesfera \
  --limit 5

# Rollback para revisão anterior
PREV_REVISION="esferazap-api-00010-xyz"  # substituir pelo nome real
gcloud run services update-traffic esferazap-api \
  --to-revisions=$PREV_REVISION=100 \
  --region us-central1 \
  --project saasesfera
```

## Regras de Ouro

1. **NUNCA** modifique `apps/backend` (motor) no MVP
2. **SEMPRE** smoke test do motor após qualquer deploy
3. **SEMPRE** deploy com `--no-traffic` primeiro
4. **SEMPRE** migrar tráfego gradualmente (10% → 50% → 100%)
5. Rollback imediato se error rate > 1% em 5 minutos
