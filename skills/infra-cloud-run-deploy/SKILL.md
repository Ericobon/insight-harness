---
name: infra-cloud-run-deploy
description: Skill de deploy seguro no GCP Cloud Run para o ecossistema InsightEsfera. Zero-downtime, smoke test e rollback.
metadata:
  bundle: gcp-firebase
  tags: "gcp, cloud-run, deploy, rollback"
---

# Cloud Run Deploy Skill

> **Sem hardcode de projeto.** Nomes de projeto GCP, serviços e qual é o serviço legado protegido vêm do `PROJECT.md`. Substitua os placeholders antes de rodar:
> `<GCP_PROJECT>` (id do projeto GCP) · `<SERVICE>` (serviço-alvo) · `<SERVICE_LEGADO>` (serviço que fatura, não mexer) · `<REGION>` (padrão `us-central1`).

## Serviços do Ecossistema (preencher a partir do PROJECT.md)

| Serviço | Criticalidade | Projeto GCP |
|---------|--------------|-------------|
| `<SERVICE_LEGADO>` (produção/faturando) | 🔴 CRÍTICO — NÃO MEXER SEM APROVAÇÃO | `<GCP_PROJECT>` |
| `<SERVICE>` (alvo do deploy) | 🟡 ALTA | `<GCP_PROJECT>` |

## Deploy Seguro

```bash
# Passo 1: Build
cd apps/<SERVICE>
npm run build

# Passo 2: Submit para Cloud Build
gcloud builds submit \
  --tag gcr.io/<GCP_PROJECT>/<SERVICE>:$(git rev-parse --short HEAD) \
  --project <GCP_PROJECT>

# Passo 3: Deploy sem tráfego (teste primeiro)
gcloud run deploy <SERVICE> \
  --image gcr.io/<GCP_PROJECT>/<SERVICE>:$(git rev-parse --short HEAD) \
  --region <REGION> \
  --platform managed \
  --no-traffic \
  --project <GCP_PROJECT>

# Passo 4: Verificar nova revisão
REVISION=$(gcloud run revisions list \
  --service <SERVICE> \
  --region <REGION> \
  --project <GCP_PROJECT> \
  --format="value(metadata.name)" \
  --limit 1)

gcloud run revisions describe $REVISION \
  --region <REGION> \
  --project <GCP_PROJECT>

# Passo 5: Teste de fumaça na nova revisão
NEW_URL=$(gcloud run revisions describe $REVISION \
  --region <REGION> \
  --project <GCP_PROJECT> \
  --format="value(status.url)")

curl -s $NEW_URL/health | jq .

# Passo 6: Migrar tráfego gradualmente (10% → 100%)
gcloud run services update-traffic <SERVICE> \
  --to-revisions=$REVISION=10 \
  --region <REGION> \
  --project <GCP_PROJECT>

# Aguardar 5 minutos, monitorar logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=<SERVICE>" \
  --limit 50 --project <GCP_PROJECT>

# Passo 7: Migrar 100% se OK
gcloud run services update-traffic <SERVICE> \
  --to-revisions=$REVISION=100 \
  --region <REGION> \
  --project <GCP_PROJECT>

# Passo 8: Smoke test do serviço legado (SEMPRE verificar após deploy)
curl -s https://<SERVICE_LEGADO_URL>/health
```

## Rollback Imediato

```bash
# Listar últimas revisões
gcloud run revisions list \
  --service <SERVICE> \
  --region <REGION> \
  --project <GCP_PROJECT> \
  --limit 5

# Rollback para revisão anterior
PREV_REVISION="<SERVICE>-00010-xyz"  # substituir pelo nome real
gcloud run services update-traffic <SERVICE> \
  --to-revisions=$PREV_REVISION=100 \
  --region <REGION> \
  --project <GCP_PROJECT>
```

## Regras de Ouro

1. **NUNCA** modifique o serviço legado em produção (`<SERVICE_LEGADO>`) sem aprovação
2. **SEMPRE** smoke test do serviço legado após qualquer deploy
3. **SEMPRE** deploy com `--no-traffic` primeiro
4. **SEMPRE** migrar tráfego gradualmente (10% → 50% → 100%)
5. Rollback imediato se error rate > 1% em 5 minutos
