# Motor de Skills (Intent-Based Discovery)

## Como as Skills são chamadas automaticamente?

O Harness InsightEsfera (assim como o Ruflo/ECC) utiliza o mecanismo de **Automatic Discovery**. 
Você **não precisa** chamar uma skill explicitamente pelo nome.

Quando você faz um pedido como *"Analise este mercado"* ou *"Crie uma cópia de vendas"*, o motor de IA nos bastidores lê todas as tags `name` e `description` de todos os arquivos `SKILL.md` presentes nas pastas:
- `.claude/skills/` (locais)
- `.agents/skills/` (locais alternativos)
- `C:\Users\Erico\.gemini\config\skills\` (globais)
- `insight-harness/skills/` (quando registrado como catálogo)

Se a sua intenção de texto casar com a descrição (`description`) do arquivo YAML (Frontmatter) do `SKILL.md`, a skill é carregada silenciosamente e ejetada no contexto do modelo.

### Anatomia Obrigatória para Triggering Automático:

Para que a skill funcione no modo "mágica", a primeira linha do `SKILL.md` deve conter obrigatoriamente a descrição exata da intenção:

```yaml
---
name: minha-skill-de-ui
description: Gatilho automático: acionada toda vez que o usuário pedir para desenhar componentes UI, Glassmorphism ou interfaces ricas.
---

# Conteúdo da Skill...
```

**Dica de Arquitetura**: Manter as descrições em português ou inglês claro, pois elas são alvo de busca semântica do orquestrador (Claude Code / Antigravity).
