---
name: seg-lgpd-optout-check
description: Aplica LGPD antes de QUALQUER outbound. Use antes de enviar mensagem a um lead/contato. Verifica base legal + opt-out no Lead, exige proveniência em lead importado/marketplace, e bloqueia outbound sem base.
metadata:
  origin: saas_ambiente
  bundle: saas-multitenant
  tags: "lgpd, opt-out, consentimento, outbound, compliance"
---

# LGPD Opt-out Check

**Outbound só após base legal.** Consentimento versionado, opt-out e proveniência são
obrigatórios em qualquer dado de lead. Esta skill é o gate que **todo** caminho de envio
(1:1 ou campanha) precisa atravessar antes de mandar a mensagem.

## Quando usar
- Antes de qualquer envio outbound a um lead/contato (chat, automação, campanha).
- No worker de campanha, **no momento do envio** (ver `saas-campaign-worker`), não só no enfileiramento.
- Ao importar leads (import/marketplace/matchmaking): validar proveniência na entrada.

## O gate (ordem de verificação)
Dado um `Lead` (shape em `saas-lead-entity-scaffold`):

1. **Opt-out** — se `lead.consent.optOut === true` → **BLOQUEAR**. Nunca enviar. Logar `skipped:optout`.
2. **Base legal** — exigir `lead.consent.lawfulBasis` ∈ `{consent, contract, legitimate_interest}`.
   - Sem base legal → **BLOQUEAR**. Logar `skipped:no_lawful_basis`.
   - Se base = `consent`, exigir `consentVersion` + `consentAt` presentes (consentimento versionado).
3. **Proveniência** — se `lead.source` ∈ `{import, marketplace, matchmaking}`, exigir
   `lead.provenance` completo (`source`, `acquiredAt`, e `sourceRef`/`importedBy`).
   - Sem proveniência → **BLOQUEAR**. Lead importado sem origem rastreável não recebe outbound.
4. **Recheck no envio** — em campanhas, reler o documento **imediatamente antes do send**
   (estado pode ter mudado entre enfileirar e enviar).

Só se 1–4 passam → liberar o envio.

## Pseudocódigo (gate reutilizável)
```typescript
// chame ANTES de qualquer send; retorne motivo p/ log/auditoria
function lgpdGate(lead: Lead): { allowed: boolean; reason?: string } {
  if (lead.consent?.optOut) return { allowed: false, reason: 'optout' };

  const basis = lead.consent?.lawfulBasis;
  if (!basis) return { allowed: false, reason: 'no_lawful_basis' };
  if (basis === 'consent' && !(lead.consent.consentVersion && lead.consent.consentAt))
    return { allowed: false, reason: 'unversioned_consent' };

  const needsProv = ['import', 'marketplace', 'matchmaking'].includes(lead.source);
  if (needsProv && !(lead.provenance?.source && lead.provenance?.acquiredAt))
    return { allowed: false, reason: 'no_provenance' };

  return { allowed: true };
}
```

## Regras de borda
- **Marketplace de leads é gated**: leads de marketplace não recebem outbound automático sem
  aprovação humana + proveniência válida.
- **Bloqueio é skip, não erro**: no worker, um lead bloqueado é `skipped` (logado), não derruba o lote.
- **Opt-out propaga**: ao receber opt-out (palavra-chave/STOP), gravar `consent.optOut=true` +
  `optOutAt` imediatamente — só `owner|admin` alteram esse campo (rules).
- **Auditoria**: registrar motivo de bloqueio para trilha de conformidade.

## Checklist
- [ ] Nenhum caminho de outbound envia sem passar por `lgpdGate`.
- [ ] Opt-out e base legal verificados; consentimento versionado quando base = consent.
- [ ] Proveniência exigida em import/marketplace/matchmaking.
- [ ] Recheck do estado no momento do envio (campanhas).
- [ ] Bloqueios logados para auditoria; opt-out grava `optOut`+`optOutAt`.
