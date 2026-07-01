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
- **Modelos**: `claude-haiku-4-5`, `claude-fable-5`, `gemini-2.0-flash`, `moonshot-v1-128k` (Kimi)
- **Custo**: Baixo ($0.001-0.003/req)
- **Quando usar**: 
  - Tasks simples (< 30% complexidade)
  - **Kimi (Moonshot)**: Delegação excelente para análise de longos logs, extração de relatórios de mercado densos e leitura de PDFs gigantescos devido ao seu custo-benefício em long-context window.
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

O primário delega subtarefas sem julgamento via CLI (`insight-assistant/scripts/nvidia_cli.py`). Chave em `insight-assistant/.env` (gitignored); atalhos no terminal: `glm`/`kimi`/`deepseek`.

```
python scripts/nvidia_cli.py --model glm -n 512 "resuma este log em 5 bullets: ..."
```

| Alias | Modelo NIM | Latência | Papel |
|-------|-----------|----------|-------|
| `glm` | `z-ai/glm-5.1` | ~3s | **Workhorse padrão** — subtarefa rápida |
| `kimi` | `moonshotai/kimi-k2.6` | ~4s | Alternativa; **temp ≤0.2** (degenera em temp alta) |
| `deepseek` | `deepseek-ai/deepseek-v4-pro` | ~90s | Só long-context / código pesado (lento) |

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
