---
name: infra-firebase-custom-domain
description: Adiciona, verifica ou remove domínio customizado no Firebase Hosting e acompanha a provisão do SSL (via REST API, Console ou browser). Use quando o usuário quiser ligar um domínio a um site do Firebase Hosting ou quando o SSL não sair de PENDING.
metadata:
  bundle: gcp-firebase
  tags: "firebase-hosting, dominio, ssl"
---

# Firebase Hosting - Custom Domain

Adiciona domínios customizados ao Firebase Hosting e provisiona SSL.

> **Valores de exemplo.** `saasesfera`, `nously-insightesfera` e `nously.insightesfera.io` vêm do
> projeto Nously. Use o projeto GCP, o site e o domínio do `PROJECT.md` do projeto atual.

## Pré-requisitos

1. DNS deve estar configurado ANTES de adicionar no Firebase
2. Projeto: `<GCP_PROJECT>` (exemplos abaixo usam `saasesfera`)
3. Autenticação via `gcloud auth application-default login`

## Método 1: Via Firebase REST API

### Listar domínios customizados
```bash
TOKEN=$(gcloud auth application-default print-access-token)
curl -H "Authorization: Bearer $TOKEN" \
  "https://firebase.googleapis.com/v1beta1/projects/saasesfera/sites/nously-insightesfera/customDomains"
```

### Adicionar domínio customizado
```bash
TOKEN=$(gcloud auth application-default print-access-token)
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "certPreference": "AUTOMATIC"
  }' \
  "https://firebase.googleapis.com/v1beta1/projects/saasesfera/sites/nously-insightesfera/customDomains?customDomainId=nously.insightesfera.io"
```

### Verificar status do domínio
```bash
TOKEN=$(gcloud auth application-default print-access-token)
curl -H "Authorization: Bearer $TOKEN" \
  "https://firebase.googleapis.com/v1beta1/projects/saasesfera/sites/nously-insightesfera/customDomains/nously.insightesfera.io"
```

### Deletar domínio customizado
```bash
TOKEN=$(gcloud auth application-default print-access-token)
curl -X DELETE \
  -H "Authorization: Bearer $TOKEN" \
  "https://firebase.googleapis.com/v1beta1/projects/saasesfera/sites/nously-insightesfera/customDomains/nously.insightesfera.io"
```

## Método 2: Via Firebase Console (Manual)

1. Acesse: https://console.firebase.google.com/project/saasesfera/hosting/sites/nously-insightesfera
2. Na seção "Domains", clique "Add custom domain"
3. Digite: `nously.insightesfera.io`
4. Siga os passos de verificação DNS
5. Aguarde provisão SSL (~15 minutos)

## Método 3: Via Browser Automation (MCP Chrome)

```typescript
// Usar mcp__claude-in-chrome__ para automatizar o Console
// 1. Navigate to Firebase Console
// 2. Click "Add custom domain"
// 3. Fill form with domain
// 4. Submit
```

## Estados do Domínio

- `PENDING_VERIFICATION` - DNS não verificado ainda
- `PENDING_AUTO_CERT` - Provisionando certificado SSL
- `CERT_ACTIVE` - SSL ativo, domínio funcionando ✅
- `CERT_EXPIRING_SOON` - SSL vai expirar em breve
- `CERT_EXPIRED` - SSL expirado

## Troubleshooting

### DNS não propaga
```bash
# Verificar DNS
nslookup nously.insightesfera.io 8.8.8.8

# Se não retornar IP, aguardar ou verificar Porkbun
```

### SSL não provisiona
```bash
# Verificar se domínio foi adicionado
TOKEN=$(gcloud auth application-default print-access-token)
curl -H "Authorization: Bearer $TOKEN" \
  "https://firebase.googleapis.com/v1beta1/projects/saasesfera/sites/nously-insightesfera/customDomains"

# Status deve ser CERT_ACTIVE ou PENDING_AUTO_CERT
```

### Erro de autorização
```bash
# Re-autenticar
gcloud auth application-default login
```

## Fluxo Completo (Chat → Nously)

```bash
# 1. Configurar DNS no Porkbun (via skill infra-porkbun-dns)
# 2. Adicionar domínio no Firebase
TOKEN=$(gcloud auth application-default print-access-token)
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"certPreference": "AUTOMATIC"}' \
  "https://firebase.googleapis.com/v1beta1/projects/saasesfera/sites/nously-insightesfera/customDomains?customDomainId=nously.insightesfera.io"

# 3. Aguardar SSL (checar status a cada 2min)
while true; do
  status=$(curl -s -H "Authorization: Bearer $TOKEN" \
    "https://firebase.googleapis.com/v1beta1/projects/saasesfera/sites/nously-insightesfera/customDomains/nously.insightesfera.io" \
    | jq -r '.certStatus')
  echo "Status: $status"
  [[ "$status" == "CERT_ACTIVE" ]] && break
  sleep 120
done

# 4. Testar
curl -I https://nously.insightesfera.io
```

## Notas

- Provisão SSL automática demora ~15 minutos
- DNS deve propagar ANTES de adicionar no Firebase
- Firebase usa Let's Encrypt para SSL
- Certificados renovam automaticamente
