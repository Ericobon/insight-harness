---
name: design-system
description: Consultar referências visuais e tokens do projeto antes de qualquer UI nova ou redesenho. Use ao criar/alterar componentes, telas ou dashboards, e em decisões de cor, espaçamento, tipografia ou layout.
metadata:
  origin: saas_ambiente
  bundle: design
  tags: "design, ui, tokens, tailwind, componentes, dashboard"
---

# Design System

Antes de codar qualquer UI nova ou redesenho, consulte as referências e os tokens do projeto.
Mantenha a identidade visual definida no `PROJECT.md`.

> **Sem hardcode de projeto.** Os caminhos abaixo são placeholders; os valores reais ficam no `PROJECT.md` (seção de design).
> `<APP_DIR>` (app de UI) · `<TOKENS_FILE>` (ex.: `src/app/globals.css`) · `<COMPONENT_KIT>` (kit de componentes do projeto) · `<DESIGN_REFS>` (repo de referências visuais, ex.: `open-design`) · `<IDENTIDADE>` (ex.: "dark + accents cyan/violet + glow").

## Quando usar

- Qualquer UI nova ou redesenho em `<APP_DIR>`.
- Criação ou alteração de componentes em `<COMPONENT_KIT>`.
- Decisões de cor, espaçamento, tipografia ou layout.

## 1. Referências visuais

Se o projeto declara um repositório de referências (`<DESIGN_REFS>`), consulte as pastas
relevantes (design systems, templates de dashboard, kanban etc.).

Para evitar drift, **pine o commit** da referência antes da sessão (`git -C <DESIGN_REFS> rev-parse HEAD`)
e cite esse SHA ao documentar decisões visuais.

## 2. Tokens do projeto (fonte de verdade)

- **Tokens** (`<TOKENS_FILE>`): cores, radius, shadow/glow, espaçamento. Toda custom property mora aqui.
- **Kit de componentes** (`<COMPONENT_KIT>`): shape e estilo canônicos.

**Regra:** novas variantes de componente entram no kit e consomem os tokens.
Não criar tokens isolados dentro de arquivos de componente.

## 3. Gráficos

Todo gráfico passa por um wrapper temado do projeto (ex.: `<Chart>` sobre Recharts) para herdar
os tokens de cor. Se o wrapper ainda não existe, crie-o no kit antes do primeiro gráfico.

## 4. shadcn/ui — referência de padrões, não necessariamente biblioteca

Se o `PROJECT.md` decide "sem lib de UI externa", use shadcn/ui só como fonte de **padrões de
interação, acessibilidade e composição** (dialogs, comboboxes, toasts), escrevendo os componentes
com Tailwind + tokens do projeto. Não adicionar shadcn/ui, Radix avulso ou outra lib de
componentes sem decisão explícita de arquitetura.

## Checklist antes de codar UI

- [ ] Consultei as referências relevantes (commit pinado, se houver repo de referências).
- [ ] Consumi tokens de `<TOKENS_FILE>` (sem hardcode de hex/px).
- [ ] Componente novo reutilizável vai para `<COMPONENT_KIT>`.
- [ ] `<IDENTIDADE>` preservada.
- [ ] Sem nova dependência de lib de componentes sem aprovação.
