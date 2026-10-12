# Porkbun DNS - Runbook de Automação

## ✅ Caso de Uso: Migração chat → nously (2026-06-29)

### Problema
- Domínio `chat.insightesfera.io` não reflete o produto (NOUSLY)
- Necessário migrar para `nously.insightesfera.io`
- API Porkbun retorna 403 quando chamada via curl

### Solução Implementada
**Browser Automation via MCP Chrome** foi a solução efetiva.

### Passos Executados

1. **Preparação**
   ```bash
   # Credenciais salvas em .env.porkbun (já no .gitignore)
   PORKBUN_API_KEY=pk1_...
   PORKBUN_SECRET_API_KEY=sk1_...
   ```

2. **Navegação via Browser**
   - URL: https://porkbun.com/account/domainsSpeedy
   - Usuário já estava logado
   - Clicar em "Details" do domínio insightesfera.io
   - Clicar em "DNS RECORDS"

3. **Criar Registro DNS**
   - Clicar "+ Add record"
   - Selecionar Type: CNAME
   - Host: `nously`
   - Target: `nously-insightesfera.web.app`
   - TTL: 600
   - Clicar "Add"

4. **Verificação**
   ```bash
   nslookup nously.insightesfera.io 8.8.8.8
   # Retorna: nously-insightesfera.web.app -> 199.36.158.100
   ```

### Tempo Total
- Propagação DNS: ~2-5 minutos (imediata no Google DNS)
- Provisão SSL Firebase: ~15-20 minutos (automática)

## 🤖 Automação para Próximas Vezes

### Opção 1: Browser Automation (Funciona Sempre)

**Quando usar:** API retorna 403, ou para operações complexas

**Skills necessárias:**
- `mcp__claude-in-chrome__*` (já configurado)

**Comando:**
```typescript
// Pseudo-código para skill
/infra-porkbun-dns create --browser
  --host nously
  --type CNAME  
  --value nously-insightesfera.web.app
```

**Implementação:**
```typescript
// .claude/skills/porkbun-dns-browser/skill.md
# Usa mcp__claude-in-chrome__ para:
1. Navigate https://porkbun.com/account/domainsSpeedy
2. Click domain details
3. Click DNS Records
4. Fill form
5. Submit
6. Verify
```

### Opção 2: API REST (Se Habilitada)

**Pré-requisito:** API Access habilitado no domínio

**Verificar se API está habilitada:**
```bash
curl -X POST https://porkbun.com/api/json/v3/dns/retrieve/insightesfera.io \
  -H "Content-Type: application/json" \
  -d "{\"apikey\":\"$PORKBUN_API_KEY\",\"secretapikey\":\"$PORKBUN_SECRET_API_KEY\"}"
```

**Se retornar 200:** API habilitada, usar curl
**Se retornar 403:** Usar browser automation

**Criar registro via API:**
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

## 📋 Checklist para Subagentes/Skills

### Quando chamar automaticamente:

- [ ] **Trigger:** Usuário menciona "DNS", "Porkbun", "domínio customizado"
- [ ] **Contexto:** Projeto tem `.env.porkbun` OU usuário forneceu credenciais
- [ ] **Ação:** Oferecer executar via API ou browser
- [ ] **Fallback:** Se API falhar (403), automaticamente tentar browser

### Subagente skill.md ideal:

```markdown
# porkbun-dns-auto

Gerencia DNS no Porkbun automaticamente (API ou browser).

## Triggers
- Palavras: "criar DNS", "adicionar registro", "configurar domínio"
- Projeto tem: `.env.porkbun`

## Execução
1. Tenta API REST primeiro
2. Se 403: fallback para browser automation (MCP Chrome)
3. Verifica propagação DNS após criação
4. Retorna: sucesso/falha + tempo estimado SSL

## Exemplo
User: "Preciso adicionar app.insightesfera.io"
Agent: Detecta Porkbun, lê .env.porkbun, tenta API, sucesso!
```

## 🔐 Segurança das Credenciais

### Localização Segura (ordem de prioridade):

1. **Secret Manager GCP** (produção)
   ```bash
   gcloud secrets create porkbun-api-key --data-file=- --project saasesfera
   ```

2. **Arquivo .env.porkbun** (local, já em .gitignore)
   ```bash
   .env.porkbun  # NUNCA commitar
   ```

3. **Variáveis de ambiente de sessão** (temporário)
   ```bash
   export PORKBUN_API_KEY="pk1_..."
   ```

### Verificar se está no .gitignore:
```bash
grep -E "\.env\.|porkbun" .gitignore
```

## 📊 Métricas de Sucesso

**Caso 2026-06-29:**
- ✅ DNS propagado em 2 minutos
- ✅ Browser automation: 100% sucesso
- ✅ API REST: 0% sucesso (403 Forbidden)
- ⏳ SSL Firebase: aguardando (~15min estimado)

**Lições Aprendidas:**
1. Sempre tentar browser automation se API falhar
2. API do Porkbun pode ter restrições por domínio/IP
3. DNS propaga mais rápido que esperado (2-5min)
4. Firebase SSL é sempre o gargalo (15-20min)

## 🔄 Próximos Passos

1. **Criar skill unificada** `porkbun-dns-auto` que:
   - Detecta trigger de DNS
   - Tenta API primeiro
   - Fallback browser automático
   - Verifica propagação
   - Notifica usuário

2. **Documentar no CLAUDE.md** para subagentes saberem quando chamar

3. **Adicionar ao harness** como skill global InsightEsfera
