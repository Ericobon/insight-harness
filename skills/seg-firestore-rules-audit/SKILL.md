---
name: seg-firestore-rules-audit
description: Audita firestore.rules para isolamento multi-tenant org-scoped (orgs/{orgId}). Use ANTES de mergear qualquer mudança em firestore.rules ou ao adicionar uma nova coleção. Garante deny-by-default e cross-org negado.
metadata:
  origin: saas_ambiente
  bundle: saas-multitenant
  tags: "firestore, rules, multi-tenant, seguranca, emulador"
---

# Firestore Rules Audit

Garante o princípio multi-tenant do harness: **isolamento org-scoped**, negado por padrão.
Toda coleção mora sob `orgs/{orgId}` e toda rule afirma que o usuário pertence àquela org.
Rules **testadas no emulador** antes de mergear.

> **Sem hardcode de projeto.** Projeto Firebase, nome do pacote de testes e modelo de dados vêm do `PROJECT.md`.
> Placeholders: `<GCP_PROJECT>` (projeto real) · `<DEMO_PROJECT>` (id `demo-*` do emulador) · `<RULES_TEST_CMD>` (comando dos testes de rules).

## Quando usar
- Antes de mergear qualquer alteração em `firestore.rules`.
- Ao introduzir uma nova coleção ou subcoleção.
- Quando uma rota nova lê/escreve dados de tenant.

## Modelo de dados de referência (ajuste ao PROJECT.md)
```
orgs/{orgId}/
  profile
  members/{uid}        (role: owner|admin|member)
  leads/{leadId}       (ver skill saas-lead-entity-scaffold)
  billing
  ...demais coleções do tenant
users/{uid}            (perfil global; orgId ativa + role)
```
Conta pessoal pode ser modelada como `org-of-one` (`orgId == uid`).

## Checklist de auditoria
- [ ] **Toda** coleção de dados de cliente está sob `match /orgs/{orgId}/...`. Nada de
      dados de tenant em coleção top-level (exceto `users/{uid}` global).
- [ ] **Deny-by-default**: existe deny implícito; nenhuma rule `allow read, write: if true`.
- [ ] Toda rule de leitura/escrita afirma que `request.auth.uid` pertence ao `orgId` —
      via `exists(/databases/$(database)/documents/orgs/$(orgId)/members/$(request.auth.uid))`
      **ou** via custom claim `request.auth.token.orgId == orgId`.
- [ ] **Cross-org negado**: usuário da org A não lê/escreve em `orgs/B/...`. Teste explícito.
- [ ] Writes validam tipos e campos obrigatórios (`request.resource.data.keys()`), não só auth.
- [ ] Operações sensíveis (billing, role de membro, opt-out de lead) restritas a `owner|admin`.
- [ ] `users/{uid}` só legível/escrevível pelo próprio `uid`.
- [ ] Sem regra que dependa de claim que o backend ainda não emite.

## Pattern base (claims-first, com fallback a members)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isMember(orgId) {
      return request.auth != null && (
        request.auth.token.orgId == orgId ||
        exists(/databases/$(database)/documents/orgs/$(orgId)/members/$(request.auth.uid))
      );
    }
    function hasRole(orgId, roles) {
      return isMember(orgId) &&
        get(/databases/$(database)/documents/orgs/$(orgId)/members/$(request.auth.uid)).data.role in roles;
    }

    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }

    match /orgs/{orgId} {
      allow read: if isMember(orgId);

      match /billing/{doc=**} {
        allow read, write: if hasRole(orgId, ['owner', 'admin']);
      }
      match /leads/{leadId} {
        allow read: if isMember(orgId);
        // opt-out/consent só admin; ver seg-lgpd-optout-check
        allow write: if hasRole(orgId, ['owner', 'admin']);
      }
      match /{document=**} {
        allow read, write: if isMember(orgId);
      }
    }
  }
}
```

## Testar no emulador
```bash
# só o Firestore emulator, com projeto demo-* (nunca toca produção)
firebase emulators:start --only firestore --project <DEMO_PROJECT>

# testes de rules (@firebase/rules-unit-testing)
<RULES_TEST_CMD>
```
Casos mínimos:
- membro da org A lê/escreve `orgs/A/...` → **allow**
- membro da org A acessa `orgs/B/...` → **deny**
- request sem auth → **deny**
- write com campo obrigatório faltando → **deny**
- member (não admin) escrevendo `billing` ou opt-out de lead → **deny**

## Deploy (só após emulador verde)
```bash
firebase deploy --only firestore:rules --project <GCP_PROJECT>
```
Nunca deployar rules sem o teste de cross-org passando. Em dúvida, acionar o agente `security-sentinel`.
