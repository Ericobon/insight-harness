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
- **Modelos**: `nvidia/nemotron-3.5-lightning-30b-a3b` (NIM, gratuito), `z-ai/glm-5.3` (NIM, gratuito), `openai/gpt-oss-20b` (NIM, gratuito), `claude-haiku-4-5`, `gemini-2.5-flash`
- **Custo**: Baixo/zero (NIM é gratuito nesta conta)
- **Quando usar**: 
  - Tasks simples (< 30% complexidade)
  - Delegação sem julgamento: resumo de logs, extração/normalização de dados, boilerplate, tradução, rascunho de copy.
  - Edições únicas em arquivos e formatações pesadas de conteúdo.

### Tier 3 — Modelo Pesado
- **Modelos**: `claude-sonnet-4-6`, `claude-opus-4-8`, `gemini-2.5-pro`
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

## Delegação Autônoma (NVIDIA NIM — gratuito)

O primário delega subtarefas sem julgamento via CLI (`insight-assistant/scripts/nvidia_cli.py`). Chave em `insight-assistant/.env` (gitignored).

```
python scripts/nvidia_cli.py --model nemotron -n 512 "resuma este log em 5 bullets: ..."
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

## Configuração por Projeto

Copie `config.toml` para `{projeto}/.agents/config.toml` e ajuste:

```toml
# Modelo padrão para o projeto
model = "claude-sonnet-4-6"  # ou "gemini-2.5-pro"

# Profile padrão
[profiles.dev]
approval_policy = "on-request"
sandbox_mode = "workspace-write"

[profiles.ci]
approval_policy = "never"
sandbox_mode = "workspace-write"
```
