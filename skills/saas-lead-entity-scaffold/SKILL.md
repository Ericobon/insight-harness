---
name: saas-lead-entity-scaffold
description: Cria/estende a entidade canônica Lead e seu CRUD org-scoped. Use ao adicionar campos de lead, telas de funil/CRM, ou importação de leads. Alinha shape, path orgs/{orgId}/leads, rules e o pacote de tipos compartilhados.
metadata:
  origin: saas_ambiente
  bundle: saas-multitenant
  tags: "lead, crm, funil, firestore, multi-tenant, typescript"
---

# Lead Entity Scaffold

A entidade `Lead` é o núcleo do funil/CRM B2B (campanhas, compra de leads, matchmaking).
Esta skill mantém **um** shape canônico, org-scoped, alinhado entre Firestore, rules e os
contratos TypeScript compartilhados.

> **Sem hardcode de projeto.** Pacote de tipos e serviço de backend vêm do `PROJECT.md`.
> Placeholders: `<SHARED_TYPES_PKG>` (ex.: `@org/shared-types`) · `<API_SERVICE>` (backend que expõe o CRUD).

## Quando usar
- Adicionar/alterar campos do Lead.
- Construir telas de funil/CRM, importação ou marketplace de leads.
- Qualquer CRUD que toque `orgs/{orgId}/leads`.

## Path canônico
```
orgs/{orgId}/leads/{leadId}
```
Sempre org-scoped — nunca top-level. Cross-org negado pelas rules (ver `seg-firestore-rules-audit`).

## Shape do Lead (fonte da verdade: <SHARED_TYPES_PKG>)
```typescript
export type FunnelStage =
  | 'new' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost';

export type LeadSource =
  | 'inbound' | 'import' | 'marketplace' | 'matchmaking' | 'manual' | 'campaign';

export interface LeadConsent {
  optOut: boolean;             // true => bloqueia outbound (ver seg-lgpd-optout-check)
  optOutAt?: string;           // ISO; quando deu opt-out
  lawfulBasis?: 'consent' | 'contract' | 'legitimate_interest';
  consentVersion?: string;     // versão do termo aceito (LGPD versionado)
  consentAt?: string;          // ISO
}

export interface LeadProvenance {
  source: LeadSource;          // de onde veio
  acquiredAt: string;          // ISO
  sourceRef?: string;          // id do dataset/marketplace/campanha
  importedBy?: string;         // uid de quem importou
}

export interface Lead {
  id: string;
  orgId: string;               // redundante p/ checagem; path é a verdade
  name?: string;
  phone?: string;              // E.164
  email?: string;
  score: number;               // 0–100 (qualificação)
  funnelStage: FunnelStage;
  tags: string[];
  source: LeadSource;
  estimatedValue?: number;     // BRL
  extractedData?: Record<string, unknown>; // campos extraídos pelo agente/IA
  consent: LeadConsent;        // OBRIGATÓRIO antes de qualquer outbound
  provenance: LeadProvenance;  // OBRIGATÓRIO em lead importado/marketplace
  createdAt: string;           // ISO
  updatedAt: string;           // ISO
}
```

## Regras de integridade
- `consent` e `provenance` são **obrigatórios** — outbound sem base legal é bloqueado
  (ver `seg-lgpd-optout-check`). Lead de `import`/`marketplace`/`matchmaking` **sem** `provenance`
  é inválido.
- `score` em 0–100; `funnelStage` ∈ união acima; `phone` em E.164.
- Mutar `consent.optOut`/`lawfulBasis` é operação sensível → restrita a `owner|admin` nas rules.

## Firestore rules (trecho — alinhar com seg-firestore-rules-audit)
```javascript
match /orgs/{orgId}/leads/{leadId} {
  allow read: if isMember(orgId);
  allow create: if hasRole(orgId, ['owner','admin','member'])
    && request.resource.data.orgId == orgId
    && request.resource.data.keys().hasAll(['score','funnelStage','source','consent','provenance']);
  // alterar consent/opt-out: só admin
  allow update: if isMember(orgId)
    && (request.resource.data.consent == resource.data.consent || hasRole(orgId, ['owner','admin']));
  allow delete: if hasRole(orgId, ['owner','admin']);
}
```

## CRUD org-scoped (backend, <API_SERVICE>)
- Todo handler resolve `orgId` via resolver de tenant/claims — **nunca** confiar em `orgId` do body.
- Coleção sempre `db.collection('orgs').doc(orgId).collection('leads')`.
- Em create/import: setar `provenance` server-side (incl. `importedBy = req.auth.uid`).
- Em qualquer outbound posterior: passar pela skill `seg-lgpd-optout-check`.

## Checklist
- [ ] Shape vive em `<SHARED_TYPES_PKG>` e é importado por web + backend (sem duplicar).
- [ ] Path `orgs/{orgId}/leads/{leadId}` em todo acesso.
- [ ] `consent` + `provenance` presentes; provenance obrigatório em import/marketplace.
- [ ] Rules atualizadas e testadas no emulador.
- [ ] `orgId` resolvido server-side, nunca do client.
