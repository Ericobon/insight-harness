# Como o harness aprende

O harness não é um pacote fechado. Ele melhora com o que cada projeto descobre. Este arquivo define
o caminho de uma descoberta até virar padrão em todos os projetos.

```
projeto ──► captura ──► LEARNINGS.md ──► generaliza ──► skill/reference/regra ──► CHANGELOG + versão ──► harness update
  (lessons.md, nota Obsidian,     (inbox)        (sem dado de cliente)                                    (todos os projetos)
   docs/notes do workspace)
```

## 1. Captura (no projeto, na hora)
- Problema que levou 3 tentativas ou mais → `/learning` no `docs/lessons.md` do projeto.
- Decisão técnica ou descoberta sobre produto → nota de tema no Obsidian (`dev-obsidian-sync`).
- Se a descoberta vale para outros projetos, abre uma entrada em `LEARNINGS.md` (raiz do harness)
  no formato abaixo. Uma linha de contexto basta; o detalhe fica no projeto.

## 2. Filtro de confidencialidade (obrigatório antes de entrar no harness)
- Nada de nome de cliente, código, dado, documento ou nome interno. Só o padrão.
  Exemplo: "o PR pipeline gerado não roda eval" entra; "o agente X do cliente Y falhou em Z" não.
- Projeto de cliente com regra própria (ex.: workspace google) vence: na dúvida, perguntar ao Erico.

## 3. Generalização e promoção
| A descoberta é... | Vai para |
|---|---|
| Como fazer algo (passo, comando, código) | `skills/<skill>/references/<tema>.md` |
| Quando/por que usar | o `SKILL.md` (curto, aponta para a reference) |
| Regra que vale sempre | `global/CLAUDE.md` ou `rules/` |
| Bloqueio que o hook deve impedir | `guard.mjs` ou `damage-control-rules.json` (com teste) |
| Ferramenta de terceiro aprovada | `tools:` no `bundles.yaml` |
| Ideia ainda não feita | `IDEAS.md` |

Cada promoção registra no `CHANGELOG.md` e sobe a versão. A entrada no `LEARNINGS.md` passa a
`incorporada` com o destino.

## 4. Qualidade do que entra
- **Embasado:** fato de produto vem da documentação oficial, com a data da verificação no topo da
  reference ("Verified against … on AAAA-MM-DD"). Sem fonte, fica marcado como hipótese.
- **Estágio do produto explícito:** Preview, GA ou "não documentado". Preview nunca é apresentado
  como pronto.
- **Bloqueio vira contorno:** quando o produto não atende ("só funciona no Agent Runtime", "o plugin
  não cobre X"), a reference registra o padrão provisório que resolve hoje e a feature que vai
  substituí-lo. Não nos limitamos ao que existe; deixamos claro o que é provisório.
- **Questionar com base:** toda sugestão de melhoria traz o porquê (risco, custo, prazo, dado) e,
  quando houver, o insight de outro projeto que a sustenta.

## 5. Revalidação
- Reference com verificação há mais de 90 dias é revalidada antes de ser usada com cliente
  (produtos de agente no GCP mudam de nome e de API a cada trimestre).
- Revisão mensal do `LEARNINGS.md` e do `IDEAS.md`: promover, descartar ou manter.

## Formato de entrada no LEARNINGS.md
```markdown
### AAAA-MM-DD — <título curto>
- **Origem:** <projeto> (<lesson/nota>), sem dado de cliente
- **Descoberta:** <o que aprendemos, 1-3 linhas>
- **Base:** <link da doc oficial / medição / incidente>
- **Destino proposto:** <skill/reference/regra>
- **Status:** proposta | incorporada (<arquivo>, versão) | descartada (<motivo>)
```
