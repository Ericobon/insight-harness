# DESIGN.md — Sistema de Design InsightEsfera

> Fonte de verdade visual da marca InsightEsfera.
> Ative este módulo para qualquer tarefa de UI/UX.

## Paleta de Cores

```css
/* Cores primárias */
--color-bg-primary: #050816;        /* Background principal — azul-petróleo profundo */
--color-blue-primary: #3B82F6;      /* Azul institucional */
--color-blue-bright: #62A0FF;       /* Azul brilhante — destaques */
--color-cyan: #54D6E6;              /* Cyan — elementos de destaque */
--color-violet: #8C7DEE;            /* Violeta — gradientes, CTAs secundários */

/* Escala de neutros */
--color-white: #FFFFFF;
--color-text-primary: #F0F0F0;      /* Texto principal */
--color-text-secondary: #94A3B8;    /* Texto secundário */
--color-border: rgba(255,255,255,0.08);  /* Bordas sutis */

/* Estados */
--color-success: #10B981;
--color-warning: #F59E0B;
--color-error: #EF4444;
```

## Tipografia

```css
/* Fontes primárias */
--font-display: 'Bricolage Grotesque', sans-serif;   /* Headlines, hero text */
--font-body: 'Hanken Grotesk', sans-serif;            /* Body text, UI */
--font-mono: 'JetBrains Mono', monospace;             /* Código, dados técnicos */

/* Scale (mobile-first) */
--text-xs: 0.75rem;    /* 12px */
--text-sm: 0.875rem;   /* 14px */
--text-base: 1rem;     /* 16px */
--text-lg: 1.125rem;   /* 18px */
--text-xl: 1.25rem;    /* 20px */
--text-2xl: 1.5rem;    /* 24px */
--text-3xl: 1.875rem;  /* 30px */
--text-4xl: 2.25rem;   /* 36px */
--text-5xl: 3rem;      /* 48px */
```

## Gradientes

```css
/* Gradiente principal — usado em CTAs e elementos hero */
--gradient-primary: linear-gradient(135deg, #3B82F6 0%, #8C7DEE 50%, #54D6E6 100%);

/* Gradiente sutil para cards */
--gradient-card: linear-gradient(135deg, rgba(59,130,246,0.1) 0%, rgba(140,125,238,0.05) 100%);

/* Gradiente de glow */
--gradient-glow: radial-gradient(ellipse at 50% 0%, rgba(59,130,246,0.15) 0%, transparent 60%);
```

## Espaçamento

```css
/* Spacing scale */
--space-1: 0.25rem;   /* 4px */
--space-2: 0.5rem;    /* 8px */
--space-3: 0.75rem;   /* 12px */
--space-4: 1rem;      /* 16px */
--space-6: 1.5rem;    /* 24px */
--space-8: 2rem;      /* 32px */
--space-12: 3rem;     /* 48px */
--space-16: 4rem;     /* 64px */
--space-24: 6rem;     /* 96px */
```

## Efeitos Visuais

```css
/* Glassmorphism */
.glass {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

/* Glow effect */
.glow-blue {
  box-shadow: 0 0 30px rgba(59, 130, 246, 0.3);
}

/* Card hover */
.card-hover {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.card-hover:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
}
```

## Animações

```css
/* Durações */
--duration-fast: 150ms;
--duration-base: 250ms;
--duration-slow: 400ms;

/* Easings */
--ease-out: cubic-bezier(0.0, 0.0, 0.2, 1);
--ease-in-out: cubic-bezier(0.4, 0.0, 0.2, 1);
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
```

## Princípios de UI

1. **Dark mode primeiro** — background #050816 como base
2. **Mobile-first** — perfeito no celular antes do desktop
3. **60fps sempre** — animações sutis, GPU-accelerated
4. **Respeitar `prefers-reduced-motion`** — sempre
5. **Glassmorphism** — cards com blur e bordas sutis
6. **Tipografia premium** — Bricolage Grotesque para headlines

## Tom de Voz

- **B2B enterprise** — profissional, objetivo, sem hype
- **AI-first** — confiante na tecnologia, mas humano
- **PT-BR** — comunicação em português, técnico quando necessário
- **WhatsApp oficial**: wa.me/5511917478237

## Links

- Website: insightesfera.com.br
- Painel SaaS: chat.insightesfera.io
