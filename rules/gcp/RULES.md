---
# InsightEsfera Harness — GCP Rules
---

# GCP — Regras de Cloud InsightEsfera

> **Sem hardcode de projeto.** Id do projeto GCP, serviços e o serviço legado protegido vêm do `PROJECT.md`. Placeholders abaixo: `<GCP_PROJECT>`, `<SERVICE>`, `<SERVICE_LEGADO>`, `<REGION>` (padrão `us-central1`).

## Projeto GCP

- **Projeto principal**: `<GCP_PROJECT>` (definido no PROJECT.md)
- **Região preferida**: `us-central1`
- **Billing**: monitorar via alertas no GCP Console

## Cloud Run

```bash
# Deploy padrão com variáveis de ambiente do Secret Manager
gcloud run deploy <SERVICE> \
  --image gcr.io/<GCP_PROJECT>/<SERVICE> \
  --region us-central1 \
  --platform managed \
  --set-secrets="API_KEY=api-key:latest" \
  --min-instances=0 \
  --max-instances=10 \
  --memory=512Mi \
  --cpu=1 \
  --concurrency=80 \
  --timeout=60
```

### Cold Start Mitigation

```bash
# Para serviços críticos (baixa latência exigida)
--min-instances=1  # manter 1 instância quente

# Para serviços de background workers
--min-instances=0  # OK para cold start
```

## Firestore

### Estrutura de Coleções

```
/orgs/{orgId}/
  /config              # Configuração da org
  /agents/{agentId}    # Configuração de agentes
  /leads/{leadId}      # Leads da org
  /campaigns/{id}      # Campanhas
  /conversations/{id}  # Conversas

/users/{uid}/
  /profile             # Perfil do usuário (orgId, role)
```

### Regras de Segurança Padrão

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper: verificar que usuário pertence à org
    function userBelongsToOrg(orgId) {
      return request.auth != null
        && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.orgId == orgId;
    }

    // Helper: verificar role
    function hasRole(orgId, role) {
      return userBelongsToOrg(orgId)
        && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == role;
    }

    // Dados org-scoped — apenas membros da org
    match /orgs/{orgId}/{document=**} {
      allow read, write: if userBelongsToOrg(orgId);
    }

    // Perfil próprio do usuário
    match /users/{uid} {
      allow read: if request.auth.uid == uid;
      allow write: if request.auth.uid == uid;
    }
  }
}
```

## Secret Manager

```bash
# Criar secret
echo -n "valor-secreto" | gcloud secrets create nome-do-secret \
  --data-file=- --project <GCP_PROJECT>

# Acessar secret (nunca hardcode — use em tempo de runtime)
gcloud secrets versions access latest --secret=nome-do-secret --project <GCP_PROJECT>

# Listar secrets existentes
gcloud secrets list --project <GCP_PROJECT>
```

### Secrets Obrigatórios por Serviço

```
<SERVICE> (exemplo — ajustar por projeto):
  - OPENAI_API_KEY ou VERTEX_AI_KEY
  - WHATSAPP_BUSINESS_TOKEN (Meta Cloud API)
  - STRIPE_SECRET_KEY
  - FIREBASE_ADMIN_KEY (service account JSON)

<SERVICE_LEGADO> (não mexer):
  - [gerenciado separadamente]
```

## Vertex AI

```typescript
// Context cache para reduzir custo em prompts grandes
import { VertexAI } from '@google-cloud/vertexai';

const vertexai = new VertexAI({
  project: process.env.GCP_PROJECT,  // do PROJECT.md / env — nunca hardcode
  location: 'us-central1'
});

// Usar context cache para system prompts longos
const cachedContent = await vertexai.preview.cacheContent({
  model: 'gemini-1.5-pro',
  contents: [{ role: 'system', parts: [{ text: longSystemPrompt }] }],
  ttl: { seconds: 3600 }  // 1 hora de cache
});
```

## Custo e Monitoramento

- Configure alertas de billing para > $X/dia no GCP Console
- Use Cloud Monitoring para métricas de Cloud Run (latência, erros, instâncias)
- Vertex AI: prefira modelos menores quando possível (gemini-flash vs pro)
- Firestore: use `select()` para buscar só os campos necessários

## Regras de Ouro GCP InsightEsfera

1. **NUNCA** hardcode credenciais — sempre Secret Manager
2. **NUNCA** modifique o serviço legado em produção (`<SERVICE_LEGADO>`) sem aprovação explícita
3. **SEMPRE** testar Firestore rules no emulador antes de deploy
4. **SEMPRE** smoke test do serviço legado após qualquer deploy de infra
5. **SEMPRE** deploy com `--no-traffic` primeiro em produção
