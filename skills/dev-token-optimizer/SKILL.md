---
name: dev-token-optimizer
description: Otimiza o consumo de tokens e a gestão de contexto para Claude, Gemini, Codex e outros agentes. Use em sessões longas, antes de explorar código desconhecido, antes de comandos com saída longa e ao escrever CLAUDE.md/AGENTS.md. Prioriza consultas via Graphify, filtra saídas de terminal e delega tarefas mecânicas (subagente Haiku ou NVIDIA NIM).
metadata:
  origin: saas_ambiente
  bundle: core
  tags: "tokens, contexto, graphify, delegacao, haiku, subagentes, nvidia-nim"
---

# Token Optimizer

Eficiência de tokens e preservação de contexto em sessões com agentes de IA (Claude Code,
Gemini/Antigravity, Cursor, Codex).

## Quando usar

- **Início ou durante sessões longas**, para evitar degradação de contexto.
- **Antes de explorar código desconhecido**, em vez de ler dezenas de arquivos inteiros.
- **Antes de executar comandos** que geram logs longos.
- **Ao criar ou refatorar** `CLAUDE.md`, `AGENTS.md`, regras e prompts de sistema.

## Os 4 pilares

```
1. ESTRUTURA       → regras e prompts enxutos; skills sob demanda
2. NAVEGAÇÃO       → Graphify primeiro (resumo do grafo vs ler arquivos brutos)
3. RUNTIME HYGIENE → filtros no terminal (head/tail/grep) e leituras parciais
4. DELEGAÇÃO       → tarefas mecânicas em modelo barato (subagente Haiku; NIM onde permitido)
```

## 1. Estrutura & prompts enxutos

- `CLAUDE.md` e `AGENTS.md` curtos, só com regras invariantes (segurança, multi-tenant, infra congelada).
- Conhecimento específico (deploy, LGPD, scrapers, rules) mora em `SKILL.md` dedicados, lidos só quando a tarefa exige.
- Não copiar blocos de código ou especificações que já existem no repositório.

## 2. Navegação de código: Graphify primeiro

Graphify é o CLI Python `graphifyy` (comando `graphify`). Em vez de abrir 10–15 arquivos para
entender dependências:

```bash
graphify explain "<Simbolo>"            # resumo e vizinhos de um componente
graphify path "<SimboloA>" "<SimboloB>" # caminho de dependência entre módulos
graphify update .                       # reindexar após mudanças relevantes (na raiz; automático com os hooks da máquina)
```

A economia cresce com o tamanho do codebase; em repo pequeno, ler o arquivo pode sair mais barato.

## 3. Runtime hygiene

- **Limitar saída de comandos:**
  - PowerShell: `npm run build | Select-Object -First 40`
  - Bash: `npm test 2>&1 | tail -n 30`, reporters compactos (`--reporter=dot`)
- **Leitura cirúrgica:** usar ranges de linha em arquivos grandes; não despejar 500+ linhas para achar uma função.
- **Sem re-leitura** de arquivo que não mudou.

## 4. Delegação de tarefas mecânicas

Tarefa sem julgamento (varrer arquivos e trazer só a conclusão, resumir log, rodar testes e
relatar falhas, converter formato, extrair lista, preencher boilerplate de um modelo explícito) não
precisa do modelo de topo. Revisão, segurança, arquitetura, regra de negócio e qualquer decisão
ficam no modelo principal.

**Compensa** quando a tarefa gera muita saída ou exige muitas leituras: o subagente gasta o contexto
dele e devolve só o resumo. **Não compensa** para tarefa pequena: cada subagente começa do zero e o
custo de montar o contexto come a economia.

### 4a. Subagente Haiku (padrão, inclusive em projeto de cliente)

No Claude Code, o agente `haiku-worker` (bundle `core`, `model: haiku`) faz esse trabalho. Ele é
do mesmo provedor da sessão principal, então vale em projeto confidencial que proíbe LLM de
terceiros, a menos que o cliente restrinja o uso de IA como um todo (aí nada é delegado).

- Chame com a tarefa fechada: arquivos, comando, formato de saída. Ambiguidade volta como pergunta.
- Qualquer outro subagente pode rodar em Haiku com `model: haiku` no frontmatter, ou com o
  parâmetro `model` ao chamar a ferramenta Agent. Revisores ficam em `sonnet` (ou acima).
- No Codex o modelo não é traduzido: o agente herda o modelo da sessão.

### 4b. NVIDIA NIM (custo zero, só em projeto próprio)

> **Pule esta subseção** se o `PROJECT.md` proibir envio de código/dados a LLMs de terceiros (ex.: projetos de cliente).

Tarefas mecânicas podem ir para um modelo gratuito do NVIDIA NIM, via o CLI do projeto que o
`PROJECT.md` indicar (`<NIM_CLI>`). O catálogo de modelos muda: liste os disponíveis antes de fixar
um nome.

- Registrar a delegação no log que o projeto definir (ex.: `docs/glm-delegation-log.md`).
- Só texto público: a NVIDIA guarda o que recebe. Nunca enviar código de repositório privado, segredos, `.env`, dado do dono, de
  cliente ou lead (LGPD), e-mail, conta ou estudo próprio. Isso vai para o `haiku-worker`.

## Checklist rápido

- [ ] `CLAUDE.md` e `AGENTS.md` concisos e sem repetições?
- [ ] Consultei o `graphify` antes de ler vários arquivos?
- [ ] Comando executado com saída limitada?
- [ ] Leitura restrita às linhas relevantes?
- [ ] Tarefa mecânica grande delegada ao `haiku-worker` (ou ao NIM, onde permitido)?
