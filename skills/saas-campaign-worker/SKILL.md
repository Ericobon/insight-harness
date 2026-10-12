---
name: saas-campaign-worker
description: Constrói/opera workers de campanha outbound com segurança. Use ao implementar disparo em massa. Bulk SÓ via Meta WhatsApp Cloud API (nunca Baileys); workers com pacing por Cloud Tasks/Pub-Sub, idempotência, opt-out no envio, retry/dead-letter.
metadata:
  origin: saas_ambiente
  bundle: saas-multitenant
  tags: "campanha, whatsapp, outbound, cloud-tasks, pubsub, worker"
---

# Campaign Worker

Disparo outbound em massa. **Disparo em massa NUNCA via Baileys**: Baileys é inbound/modo
pessoal; **bulk/outbound é só via Meta WhatsApp Cloud API** (ToS-safe). Não implementar
campanhas antes de existirem a entidade Lead (`saas-lead-entity-scaffold`) e o gate LGPD
(`seg-lgpd-optout-check`).

> **Sem hardcode de projeto.** Serviço que roda o worker e filas vêm do `PROJECT.md`.
> Placeholders: `<WORKER_SERVICE>` (serviço/job Cloud Run) · `<REGION>`.

## Quando usar
- Implementar ou operar envio de campanha para múltiplos leads.
- Revisar um worker de disparo antes de mergear/deployar.

## Regras inegociáveis
1. **Canal:** bulk/outbound **exclusivamente** Meta WhatsApp Cloud API. Baileys é **proibido**
   para disparo em massa. Usar templates aprovados (HSM) quando exigido pela janela de 24h.
2. **Opt-out no momento do envio:** reler `lead.consent.optOut` e a base legal **imediatamente
   antes de cada send** (ver `seg-lgpd-optout-check`). Estado pode ter mudado desde o enfileiramento.
3. **Idempotência:** cada destinatário tem uma chave idempotente
   (`campaignId:leadId`). Reprocessamento (retry/redelivery) **não** reenvia.
4. **Pacing & rate limit:** respeitar limites por número/linha (tier do WABA) e por org.
   Não estourar o rate da Meta — backoff ao receber 429/limite.
5. **Org-scoped:** worker só lê leads de `orgs/{orgId}/leads` da org dona da campanha.

## Arquitetura do worker
```
Campaign (orgs/{orgId}/campaigns/{campaignId})
        │  enqueue por destinatário (fan-out)
        ▼
Cloud Tasks (fila com rate limit/dispatch)  ──ou── Pub/Sub + subscriber pacing
        │  1 task = 1 (campaignId, leadId)
        ▼
worker (<WORKER_SERVICE>)
   1. carrega Lead (org-scoped)
   2. seg-lgpd-optout-check  → se optOut/sem base legal: SKIP + log (não erro)
   3. checa idempotência (campaignId:leadId já enviado?) → SKIP
   4. send via Meta WhatsApp Cloud API (template/HSM)
   5. grava resultado (sent/skipped/failed) + chave idempotente
        │ falha transitória → retry c/ backoff exponencial
        ▼ esgotou tentativas → dead-letter (DLQ) + alerta
```

## Pacing & rate limits
- **Cloud Tasks**: configurar `maxDispatchesPerSecond` e `maxConcurrentDispatches` por fila;
  uma fila por org (ou por número) para isolar tenants.
- **Por número (WABA)**: respeitar o messaging tier da Meta; degradar/pausar ao se aproximar.
- **Backoff**: em 429/limite, `retry` com backoff exponencial + jitter; não martelar.

## Idempotência
- Antes de enviar, `get`/`create` transacional de
  `orgs/{orgId}/campaigns/{campaignId}/sends/{leadId}` com `status` e `idempotencyKey`.
- Se já `sent`, retornar sucesso sem reenviar. Garante "exactly-once efetivo" sob retries.

## Retry / dead-letter
- Falha transitória (rede, 5xx, 429): retry com backoff (ex.: 1s, 4s, 16s, ...).
- Falha permanente (template inválido, número inexistente): sem retry → DLQ + log estruturado.
- DLQ com alerta para inspeção manual; nunca silenciar falhas.

## Checklist pré-merge
- [ ] Zero caminho de bulk via Baileys (grep garante: só Meta Cloud API no worker).
- [ ] `seg-lgpd-optout-check` chamado **no envio**, não só no enfileiramento.
- [ ] Idempotência por `campaignId:leadId` implementada e testada.
- [ ] Rate limit por número/org + backoff em 429.
- [ ] Retry com teto + dead-letter + alerta.
- [ ] Acesso a leads org-scoped; sem cross-org.
- [ ] Secrets da Meta (token WABA) via Secret Manager, nunca no repo.
