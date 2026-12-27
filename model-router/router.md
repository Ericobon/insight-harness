# Model Router — Pool Multi-LLM InsightEsfera

## Filosofia

O harness suporta múltiplos executores de IA. A escolha do modelo certo para cada tarefa otimiza custo e qualidade.

## Roteamento 3-Tier (inspirado ruflo ADR-026)

### Tier 1 — Determinístico (Sem LLM)
- **Custo**: $0
- **Latência**: < 1ms
- **Quando usar**: Transforms estruturais sem julgamento
  - Formatação de código (prettier/eslint)
  - Renomear variáveis com regex
  - Adicionar/remover console.log
  - Geração de boilerplate via templates

### Tier 2 — Modelos Intermediários e Especializados (Delegation)
- **Modelos**: `nvidia/nemotron-3.5-lightning-30b-a3b` (NIM, gratuito), `z-ai/glm-5.3` (NIM, gratuito), `openai/gpt-oss-20b` (NIM, gratuito), `haiku` (Claude), `gemini-2.5-flash`
- **Custo**: Baixo/zero (NIM é gratuito nesta conta)
- **Quando usar**: 
  - Tasks simples (< 30% complexidade)
  - Delegação sem julgamento: resumo, extração/normalização de dados, boilerplate, tradução, rascunho de copy. No NIM, só texto público; log e código vão para o `haiku-worker`.
  - Edições únicas em arquivos e formatações pesadas de conteúdo.

### Tier 3 — Modelo Pesado
- **Modelos**: `sonnet` e `opus` (Claude), `gemini-2.5-pro`
- **Custo**: Alto ($0.003-0.015/req)
- **Latência**: 2-10s
- **Quando usar**: Raciocínio complexo (> 30% complexidade)
  - Arquitetura de sistema
  - Debugging complexo
  - Review de segurança
  - Refactoring multi-arquivo
  - Features com múltiplos componentes

## Executores Suportados

| Executor | Comando | Melhor para |
|----------|---------|-------------|
| **Claude Code** | `claude` | Raciocínio, arquitetura, pair programming |
| **Gemini/Antigravity** | IDE | Pair programming, code completion |
| **OpenAI Codex CLI** | `codex` | Execução rápida, automações batch |
| **Cursor Agent** | Cursor IDE | Edições contextuais no editor |

## Decisão de Roteamento

```
Tarefa recebida
    │
    ▼
É puramente estrutural/determinístico?
    │ SIM → Tier 1 (codemod/script)
    │ NÃO
    ▼
Complexidade < 30%? (edição simples, pergunta, doc)
    │ SIM → Tier 2 (Flash/Haiku)
    │ NÃO
    ▼
Tier 3 (Sonnet/Opus/Pro)
```

## Modelos do Claude

Use o apelido (`haiku`, `sonnet`, `opus`), nunca o nome com versão: o apelido acompanha o modelo atual.

- **`haiku`**: trabalho mecânico com muita leitura ou muita saída, pelo agente `haiku-worker`.
- **`sonnet`**: dia a dia com escopo claro, como código, textos e revisões. É o padrão dos agentes do harness.
- **`opus`**: arquitetura, segurança, decisão difícil e tarefa longa em várias etapas. É o modelo do `antagonist-reviewer`.

**Esforço (`/effort`)**: o gasto sobe com o nível. `medium` para rotina, `high` quando errar sai caro e `max` só em problema
difícil: a [documentação](https://code.claude.com/docs/en/model-config) avisa que ele pode render pouco a mais.

**Onde definir**: a sessão, em `model` no `settings.json` ou com `/model`; o agente, em `model:` no frontmatter. Trocar de
modelo no meio da conversa relê tudo sem cache, então escolha no começo.

**Contexto**: a conversa é resumida sozinha aos 200 mil tokens. A regra está em `global/CLAUDE.md`.

## Delegação Autônoma (NVIDIA NIM — gratuito)

O primário delega subtarefas sem julgamento sobre **texto público** via CLI (`insight-assistant/scripts/nvidia_cli.py`). Chave em `insight-assistant/.env` (gitignored).

> **A NVIDIA guarda o que recebe: nunca mande código de repositório privado, dado do dono, de cliente ou lead, e-mail, conta, chave ou estudo próprio.** O resto vai para o agente `haiku-worker`.

```
python scripts/nvidia_cli.py --model nemotron -n 512 "resuma este artigo público em 5 bullets: ..."
```

**Revalidado AO VIVO contra `/v1/models` + ping de chat (2026-09-18):**

| Alias | Modelo NIM | Latência (quente) | Papel |
|-------|-----------|----------|-------|
| `nemotron` | `nvidia/nemotron-3.5-lightning-30b-a3b` | ~0.7-2.6s | **Workhorse padrão** — subtarefa rápida. Primeira escolha. |
| `glm` | `z-ai/glm-5.3` | ~1-4s | Segunda escolha; saída limpa, mais capaz |
| `gpt` | `openai/gpt-oss-20b` | ~0.8-1s | Alternativa mais rápida/consistente |
| `kimi` | `moonshotai/kimi-k3` | lento (cold ~65s) | Long-context / reasoning |
| `deepseek` | `deepseek-ai/deepseek-v4-flash-0731` | lento (cold ~142s) | Família deepseek / código |
| ~~mortos~~ | v4-flash, v4-pro, glm-5.2, kimi-k2.6, glm-5.3-flash | — | **410/404/timeout. NÃO usar.** |

- **Delegar**: resumir, extrair, classificar, boilerplate, rascunho de copy, traduzir, explicar.
- **Não delegar**: arquitetura, segurança, refactor multi-arquivo, edição de código de produção, decisões → ficam no primário.
- Defaults do CLI ajustados: não-streaming, `temperature=0.2`, `max_tokens=2048`, timeout 180s.

> ⚠️ **A tabela acima é um snapshot e apodrece em dias** (ex.: `deepseek-v4-flash` morreu
> ~3 dias depois; modelos aparecem no `/v1/models` mas dão 404 no chat). **NÃO confie nela
> cegamente** — a fonte de verdade viva é `nvidia_cli.py` (MODELS), mantida pelo guard:
>
> ```bash
> python insight-assistant/scripts/nim_guard.py         # health-check: morto vs cold
> python insight-assistant/scripts/nim_guard.py --fix    # remapeia mortos (backup .bak)
> ```
>
> **Resiliência automática (implementada 2026-09-21):**
> - **On-failure**: `nvidia_cli.py` ao tomar 404/410 chama `guard_resolve()` → revalida ao
>   vivo, confirma invocabilidade por ping (listado ≠ invocável), cruza de família se preciso
>   (fallback `glm`>`gpt`), remapeia e re-tenta 1x. Sem intervenção humana.
> - **Proativo**: cron semanal (`run_nim_guard.cmd` no Task Scheduler) roda `--fix`.
> - Lição: `glm` é o fallback mais limpo; `gpt-oss`/`nemotron` são reasoning e vazam
>   "thinking" / precisam de mais tokens.

## Avaliação Futura — Modelos "System One" (Jev / TypeSafe AI)

> Status: **NÃO adotado.** Registrado como opção futura para avaliação. Anotado 2026-09-21.

**O que é**: `Jev` (TypeSafe AI, lançado set/2026) é a primeira de uma nova classe de
"System One models" — não gera texto, retorna **decisões tipadas com confiança calibrada**
em uma passada paralela (não-autoregressivo). Treinado com RLCD (Reinforcement Learning for
Calibrated Decisions). Três primitivas: `Choice` (categoria de lista, até 255 opções),
`Score` (nota contínua contra rubrica) e `Noul` (probabilidade booleana 0-1).

**Números (fontes de terceiros, revalidar antes de usar)**:
- Latência: ~70-500ms (afirmam 40-200x mais rápido que LLM leve em decisão estruturada).
- Custo: **input** $0.042/M tokens; **output grátis** → ~$0.0004/decisão. NÃO é 100% grátis.
- Sem hallucination/JSON quebrado por construção (só retorna valores do schema).

**Onde encaixaria no harness** (camada de pré-triagem, "Tier 0" antes do Tier 2):
- Roteamento: escolher agente/tier via `Choice` antes de gastar LLM.
- Human-in-the-loop por threshold: >90% automatiza / 50-90% confirma / <50% escala.
- Classificação de alto volume: urgência, categoria de ticket, sentimento.

**Onde NÃO usar**:
- `guard` / damage-control → deve ser determinístico, offline e fail-safe. Nada de
  classificador probabilístico externo (latência de rede + indisponibilidade) em segurança.
- Qualquer coisa que exija raciocínio contextual profundo → fica no Tier 3.

### Critérios para os agentes decidirem se vale implementar

Só promover de "opção futura" para PoC se **todos** abaixo forem verdade:
1. **Existe caso de triagem de alto volume real** no ecossistema (ex: classificar leads,
   rotear tickets) onde latência < 500ms + confiança calibrada tragam ganho mensurável.
2. **NIM gratuito não basta** — o `nemotron-lightning` (já em uso, grátis, ~0.7-2.6s) foi
   testado no mesmo caso e perdeu de forma clara em latência OU em qualidade de calibração.
   Caso contrário, fica no NIM (grátis > barato).
3. **API do Jev estável** por ≥ algumas semanas após lançamento (é novíssimo; catálogo/preço
   podem girar — mesma disciplina de "revalidar AO VIVO" que aplicamos ao NIM).
4. **Fallback garantido**: sempre com NIM/LLM robusto como rota alternativa se o Jev cair.

**PoC sugerido** (isolado, sem tocar no core): script comparando Jev vs `nemotron-lightning`
no mesmo conjunto de decisões reais — medir latência, custo e acerto/calibração. Só integrar
na camada de roteamento se o Jev vencer de forma clara e a API se mostrar estável.

**Fontes**: typesafe.ai/blog/introducing-system-one-models-and-jev ·
langchain.com/blog/building-a-harness-with-jev · arize.com/blog/typesafe-jev-llm-judge

## Configuração por Projeto

- **Claude Code**: `model` em `{projeto}/.claude/settings.json`, só se o projeto precisar de um modelo diferente do seu padrão.
- **Codex**: `{projeto}/.codex/config.toml`, criado pelo `harness init`. O modelo fica no config de usuário
  (`~/.codex/config.toml`).
