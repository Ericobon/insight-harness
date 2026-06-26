---
# InsightEsfera Harness — TypeScript Rules
---

# TypeScript — Regras de Código

## Tipagem

- **NUNCA** use `any` sem justificativa documentada em comentário
- Use `unknown` quando o tipo for genuinamente desconhecido, e faça narrowing explícito
- Interfaces para contratos externos, `type` para aliases e unions
- `readonly` em propriedades que não devem mudar após criação
- Prefira tipos estritos: `strict: true` no tsconfig

```typescript
// ❌ Evitar
function processData(data: any) {}

// ✅ Preferir
function processData(data: unknown) {
  if (typeof data === 'string') {
    // narrowing aqui
  }
}
```

## Imutabilidade

```typescript
// ❌ Mutação direta
const user = { name: 'João', age: 30 };
user.age = 31;  // NUNCA

// ✅ Criar novo objeto
const updatedUser = { ...user, age: 31 };

// ❌ Array mutation
const items = [1, 2, 3];
items.push(4);  // NUNCA

// ✅ Spread
const newItems = [...items, 4];
```

## Async/Await

```typescript
// ❌ Floating promise (sem await ou .catch)
fetchData();

// ✅ Sempre handle promises
const result = await fetchData();

// ✅ Ou handle explicit
fetchData().catch(console.error);

// ❌ Promise.all sem tipagem
const [a, b] = await Promise.all([fetchA(), fetchB()]);

// ✅ Tipagem explícita
const [userResult, orderResult]: [User, Order] = await Promise.all([
  fetchUser(id),
  fetchOrder(orderId)
]);
```

## Error Handling

```typescript
// ❌ Swallow error silenciosamente
try {
  await riskyOperation();
} catch (e) {}

// ✅ Handle ou re-throw com contexto
try {
  await riskyOperation();
} catch (error) {
  console.error('[SERVICE_NAME] riskyOperation failed:', error);
  throw new ServiceError('Operação falhou', { cause: error });
}
```

## Firebase/Firestore

```typescript
// ❌ Query sem validação de orgId (multi-tenancy violation)
const leads = await db.collection('leads').get();

// ✅ Sempre filtrar por orgId
const leads = await db
  .collection('leads')
  .where('orgId', '==', userOrgId)  // obrigatório
  .get();

// ❌ Batch sem limitar (Firestore limita 500)
const batch = db.batch();
items.forEach(item => batch.set(ref, item));  // pode explodir com > 500

// ✅ Batch em chunks
const chunks = chunk(items, 450);
for (const chunk of chunks) {
  const batch = db.batch();
  chunk.forEach(item => batch.set(ref, item));
  await batch.commit();
}
```

## Organização de Arquivos

```
src/
├── features/           # Por domínio/feature
│   ├── leads/
│   │   ├── lead.types.ts       # Tipos e interfaces
│   │   ├── lead.service.ts     # Lógica de negócio
│   │   ├── lead.repository.ts  # Acesso a dados
│   │   └── lead.routes.ts      # Endpoints HTTP
│   └── campaigns/
├── shared/             # Código compartilhado
│   ├── middleware/
│   ├── utils/
│   └── types/
└── index.ts
```
