# NotebookLM — como acessar a partir do Claude Code

> Verificado em 22/12/2026 (máquina Boni). Reconfirmar antes de confiar: tudo que não é o
> servidor oficial usa a API não oficial do site e quebra quando o Google muda a página.

## Opções

| | MCP oficial do Google | `notebooklm` (MCP via `notebooklm-py`) — em uso | PleasePrompto `notebooklm-skill` / `notebooklm-mcp` |
|---|---|---|---|
| Endpoint / pacote | `https://notebook.googleapis.com/mcp` (HTTP remoto) | `notebooklm-py`; skill global `notebooklm-research` | repos GitHub |
| Estado | oficial (preview; contas Google pessoais) | ativo | **arquivados em set/2026** — não instalar |
| Login | OAuth 2.0 do Google (escopo `https://www.googleapis.com/auth/notebook`) | cookies do navegador (Playwright) — **vencem** | cookies do Chrome — vencem |
| Criar notebook, adicionar fonte (URL, texto, arquivo), perguntar com citação | ✅ | ✅ | parcial (notebook criado à mão) |
| Ler o texto de uma fonte | ✅ `read_source_content` | via `nlm_ask` | ❌ |
| Gerar podcast, slides, mapa mental, quiz, relatório | ❌ | ✅ | só áudio (mcp) |

Recomendação: oficial para perguntar sobre fontes; o `notebooklm` só para gerar artefatos.

## MCP oficial — configuração

> Máquina Boni: configurado em 26/12/2026 como `notebooklm-google` (escopo user) e testado com `list_notebooks`.
> App publicado ("In production") no mesmo dia e login refeito depois disso (autorização feita em modo de teste ainda pode
> vencer em 7 dias). Logo após publicar, a tela de consentimento deu erro 500 e o servidor ficou em "Needs authentication";
> rodar o login de novo, com link novo, resolveu. Se pedir login de novo, o usuário roda `claude mcp login notebooklm-google` num
> terminal interativo (não funciona pelo Bash do agente).

Ferramentas (10): `ask_notebook`, `create_notebook`, `get_notebook`, `list_notebooks`,
`update_notebook`, `create_source`, `upload_source`, `get_source`, `list_sources`,
`read_source_content`.

O Google **não** oferece Dynamic Client Registration nem CIMD (os metadados de
`accounts.google.com` não têm `registration_endpoint`). Então vale a seção "Usar credenciais
OAuth pré-configuradas" de https://code.claude.com/docs/pt/mcp:

1. Google Cloud Console, projeto **pessoal** (nunca de cliente):
   - APIs e serviços → Biblioteca → ativar a **Gemini Notebook API** (`notebook.googleapis.com`).
   - Tela de consentimento OAuth → Externo → adicionar o próprio Gmail como usuário de teste.
   - Credenciais → ID do cliente OAuth → tipo **App para computador**, marcando "Use this client for an
     AI-powered agent" (o Google pede isso para quem usa as ferramentas MCP dele).
   - O secret aparece ao criar o cliente: copiar antes de fechar a janela.
2. Num terminal próprio (o secret é pedido com entrada mascarada; **nunca colar no chat nem em
   arquivo versionado**):
   ```
   claude mcp add --transport http --scope user --client-id <CLIENT_ID> --client-secret --callback-port 8765 notebooklm-google https://notebook.googleapis.com/mcp
   ```
3. `claude mcp login notebooklm-google` (ou `/mcp` na sessão) → autoriza no navegador.

Em modo "teste" o Google pode exigir novo login a cada 7 dias; publicar o app (uso pessoal)
evita isso. O botão "Publish app" só libera com URL de página inicial e de política de privacidade
preenchidas em Branding, com o domínio delas em "Authorized domains".

Custo: gratuita durante a prévia pública (https://developers.google.com/notebook/docs/rate-limits);
preço posterior não publicado (verificado em 26/12/2026).

## `notebooklm` não oficial — quando a sessão vence

- Sintoma: `nlm_create_notebook` → `CSRF token not found in HTML. Final URL: https://notebook.google.com/`.
- Relogin (o usuário roda; abre Chromium para entrar no Google):
  ```
  uvx --from "notebooklm-py[browser]" notebooklm login
  ```
  Precisa do extra `[browser]`. Na primeira vez: `uvx --from playwright playwright install chromium`.
- Tarefa agendada `NotebookLM-manter-login` (máquina Boni, a cada 20 min): em 26/12/2026 a sessão estava vencida e a
  tarefa ainda mostrava resultado 0, porque o `conhost --headless` não repassa o erro. Não confie nela; teste com
  `notebooklm auth refresh --verify`.
- `notebooklm login --master-token` evita relogin, mas grava um token de acesso amplo à conta Google, que não expira com
  troca de senha. A documentação do `notebooklm-py` manda usar só conta descartável: não usar na conta pessoal.
- Os helpers `notebooklm-auth` / `notebooklm-skill` citados na skill podem não estar no PATH;
  o `uvx` acima funciona sem instalar.
- Nunca ler, imprimir, copiar ou commitar `~/.notebooklm/profiles/*/storage_state.json`.

## Transcrição de vídeo do YouTube

`youtube-transcript-api` é bloqueado por IP nesta máquina. Caminho que funciona: criar
notebook com a URL do vídeo como fonte e pedir a transcrição/trechos via `nlm_ask` (as
citações trazem a legenda automática bruta, com erros de nome — conferir nomes próprios).

## Segurança

Mesmas regras da skill `notebooklm-research`: nada de `.env`, segredos, dados de cliente ou
`vida/` como fonte. NotebookLM é serviço externo.
