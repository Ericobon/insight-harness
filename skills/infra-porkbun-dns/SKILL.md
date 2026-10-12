---
name: infra-porkbun-dns
description: Lista, cria e remove registros DNS (A, CNAME, TXT) em domínios registrados no Porkbun via API, com fallback por browser quando a API retorna 403. Use quando o usuário pedir para mexer em DNS de um domínio Porkbun.
metadata:
  bundle: gcp-firebase
  tags: "dns, porkbun, dominio"
---

# Porkbun DNS Manager

Gerencia registros DNS no Porkbun para domínios da InsightEsfera.

> **Valores de exemplo.** `insightesfera.io` e o subdomínio `nously` são exemplos; o domínio real
> está no `PROJECT.md`. Fallback por browser e lições do 403: ver `RUNBOOK.md` nesta pasta.

## Credenciais

Requer variáveis de ambiente ou Secret Manager:
- `PORKBUN_API_KEY` (pk1_...)
- `PORKBUN_SECRET_API_KEY` (sk1_...)

**Obter credenciais:**
1. Acesse https://porkbun.com/account/api
2. Gere API Key se não existir
3. Armazene em `.env` local ou Secret Manager GCP

## Comandos

### Listar registros DNS
```bash
curl -X POST https://porkbun.com/api/json/v3/dns/retrieve/insightesfera.io \
  -H "Content-Type: application/json" \
  -d "{
    \"apikey\": \"$PORKBUN_API_KEY\",
    \"secretapikey\": \"$PORKBUN_SECRET_API_KEY\"
  }"
```

### Criar registro A
```bash
curl -X POST https://porkbun.com/api/json/v3/dns/create/insightesfera.io \
  -H "Content-Type: application/json" \
  -d "{
    \"apikey\": \"$PORKBUN_API_KEY\",
    \"secretapikey\": \"$PORKBUN_SECRET_API_KEY\",
    \"name\": \"nously\",
    \"type\": \"A\",
    \"content\": \"199.36.158.100\",
    \"ttl\": \"600\"
  }"
```

### Criar registro CNAME
```bash
curl -X POST https://porkbun.com/api/json/v3/dns/create/insightesfera.io \
  -H "Content-Type: application/json" \
  -d "{
    \"apikey\": \"$PORKBUN_API_KEY\",
    \"secretapikey\": \"$PORKBUN_SECRET_API_KEY\",
    \"name\": \"nously\",
    \"type\": \"CNAME\",
    \"content\": \"nously-insightesfera.web.app\",
    \"ttl\": \"600\"
  }"
```

### Deletar registro
```bash
# Primeiro, obtenha o ID do registro
curl -X POST https://porkbun.com/api/json/v3/dns/retrieveByNameType/insightesfera.io/A/nously \
  -H "Content-Type: application/json" \
  -d "{
    \"apikey\": \"$PORKBUN_API_KEY\",
    \"secretapikey\": \"$PORKBUN_SECRET_API_KEY\"
  }"

# Depois, delete usando o ID
curl -X POST https://porkbun.com/api/json/v3/dns/delete/insightesfera.io/RECORD_ID \
  -H "Content-Type: application/json" \
  -d "{
    \"apikey\": \"$PORKBUN_API_KEY\",
    \"secretapikey\": \"$PORKBUN_SECRET_API_KEY\"
  }"
```

## Uso

```bash
# Exemplo: Migrar chat → nously
# 1. Obter registros de chat
records=$(curl -s -X POST https://porkbun.com/api/json/v3/dns/retrieveByNameType/insightesfera.io/A/chat \
  -H "Content-Type: application/json" \
  -d "{\"apikey\":\"$PORKBUN_API_KEY\",\"secretapikey\":\"$PORKBUN_SECRET_API_KEY\"}")

# 2. Extrair o IP
ip=$(echo $records | jq -r '.records[0].content')

# 3. Criar registro para nously
curl -X POST https://porkbun.com/api/json/v3/dns/create/insightesfera.io \
  -H "Content-Type: application/json" \
  -d "{
    \"apikey\": \"$PORKBUN_API_KEY\",
    \"secretapikey\": \"$PORKBUN_SECRET_API_KEY\",
    \"name\": \"nously\",
    \"type\": \"A\",
    \"content\": \"$ip\",
    \"ttl\": \"600\"
  }"
```

## Verificação

Após criar registros DNS, verifique:
```bash
nslookup nously.insightesfera.io 8.8.8.8
# ou
dig nously.insightesfera.io
```

## Notas

- TTL 600 = 10 minutos (propagação mais rápida)
- Registros A apontam para IPs
- Registros CNAME apontam para outros domínios
- Firebase Hosting geralmente usa registros A para domínios customizados
