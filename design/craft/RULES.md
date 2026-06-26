# Craft Rules — Princípios Universais de Interface InsightEsfera

> Regras de craft brand-agnostic que qualquer skill de UI pode ativar.
> Baseado nas melhores práticas do open-design e no padrão premium InsightEsfera.

## Hierarquia Visual

1. **Um elemento dominante por viewport** — não compete por atenção
2. **Espaço em branco (ou escuro) como design** — não como vazio
3. **Tipografia como estrutura** — hierarquia clara: display → heading → body → caption
4. **Cor com propósito** — não decorativo, mas comunicativo

## Interatividade

```css
/* Toda interação deve ter feedback visual */
.interactive {
  cursor: pointer;
  transition: all 250ms cubic-bezier(0.0, 0.0, 0.2, 1);
}

/* Hover states sempre definidos */
.interactive:hover { /* mudança sutil mas perceptível */ }

/* Focus states acessíveis */
.interactive:focus-visible {
  outline: 2px solid #3B82F6;
  outline-offset: 2px;
}
```

## Performance Visual

- **Animações**: `transform` e `opacity` apenas (GPU-accelerated)
- **Sem layout shifts**: definir dimensões antes de carregar conteúdo
- **Lazy loading**: imagens abaixo do fold
- **Critical CSS**: inline para above-the-fold content

## Acessibilidade Mínima

- Contraste mínimo 4.5:1 para texto normal
- Contraste mínimo 3:1 para texto grande (> 18px bold, > 24px regular)
- Todos os elementos interativos acessíveis via teclado
- `prefers-reduced-motion` sempre respeitado
- `alt` em todas as imagens informativas

## Responsive Design

```css
/* Breakpoints InsightEsfera */
/* mobile: < 640px (default) */
/* tablet: 640px - 1024px */
/* desktop: > 1024px */

/* Mobile-first sempre */
.element { /* mobile styles */ }
@media (min-width: 640px) { .element { /* tablet */ } }
@media (min-width: 1024px) { .element { /* desktop */ } }
```

## Anti-padrões (nunca fazer)

- ❌ Animações que bloqueiam interação (> 300ms sem interruptibilidade)
- ❌ Texto sobre imagem sem overlay de contraste suficiente
- ❌ Formulários sem states de erro claros
- ❌ Botões sem estado hover/active/disabled distintos
- ❌ Layout que quebra entre 320px e 375px (iPhones SE/mini)
- ❌ Scroll horizontal não intencional
- ❌ Font size < 14px em body text
