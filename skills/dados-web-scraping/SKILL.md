---
name: dados-web-scraping
description: Extração de dados de sites com Scrapling (Python) — HTTP simples, browser dinâmico ou modo stealth, seletores adaptativos que sobrevivem a mudanças de layout, spiders com pause/resume e CLI de extração rápida. Use quando o usuário pedir para raspar, coletar ou extrair dados de páginas web, montar um crawler ou monitorar uma página.
license: BSD-3-Clause (Scrapling)
compatibility: Python 3.10+
metadata:
  bundle: data
  tags: "scraping, crawler, extracao, python, scrapling"
  upstream: "https://github.com/D4Vinci/Scrapling"
---

# Web Scraping (Scrapling)

## Antes de raspar — gate obrigatório

1. **Existe API oficial ou dataset aberto?** Use-o. Scraping é último recurso.
2. **Termos de uso e `robots.txt`** do site permitem? Se proibirem, pare e avise o usuário.
3. **Dados pessoais (LGPD)?** Nome, e-mail, telefone, CPF de pessoa física = dado pessoal.
   Só colete com base legal definida (art. 7º) e finalidade registrada no `PROJECT.md`.
   Nunca raspe redes sociais com login (LinkedIn, Instagram): viola ToS e derruba a conta.
4. **Carga:** limite concorrência e use delay. Nunca derrube o site de terceiros.

## Instalação

```bash
pip install scrapling              # só o parser (HTML já baixado)
pip install "scrapling[fetchers]"  # + fetchers HTTP/browser
scrapling install                  # baixa os browsers (uma vez por máquina)
```

## Escolha do fetcher

| Situação | Use |
|---|---|
| Página estática, HTML vem pronto | `Fetcher` / `FetcherSession` |
| Conteúdo renderizado por JS | `DynamicFetcher` / `DynamicSession` |
| Site com proteção anti-bot **e** uso permitido | `StealthyFetcher` / `StealthySession` |

Comece sempre pelo mais leve (`Fetcher`) e só suba se o conteúdo não vier.

```python
from scrapling.fetchers import Fetcher, FetcherSession, DynamicSession

page = Fetcher.get("https://quotes.toscrape.com/")
quotes = page.css(".quote .text::text").getall()

with FetcherSession(impersonate="chrome") as s:      # reaproveita conexão
    page = s.get("https://quotes.toscrape.com/", stealthy_headers=True)

with DynamicSession(headless=True, network_idle=True) as s:
    page = s.fetch("https://quotes.toscrape.com/")
```

## Seletores

```python
page.css(".quote .text::text").getall()             # CSS
page.xpath('//span[@class="text"]/text()').getall() # XPath
page.find_all("div", class_="quote")                # estilo BeautifulSoup
page.find_by_text("quote", tag="div")
```

**Adaptativo** (o site mudou o layout e o seletor quebrou): rode uma vez com `auto_save=True`
para registrar a assinatura dos elementos; depois use `adaptive=True` para relocalizá-los.

```python
products = page.css(".product", auto_save=True)   # 1ª execução
products = page.css(".product", adaptive=True)    # execuções seguintes
```

## Crawler (spider)

```python
from scrapling.spiders import Spider, Response

class QuotesSpider(Spider):
    name = "quotes"
    start_urls = ["https://quotes.toscrape.com/"]
    concurrent_requests = 4          # seja gentil

    async def parse(self, response: Response):
        for q in response.css(".quote"):
            yield {"text": q.css(".text::text").get(), "author": q.css(".author::text").get()}

QuotesSpider(crawldir="./crawl_data").start().items.to_json("quotes.json")
```

Com `crawldir`, Ctrl+C pausa e rodar de novo com o mesmo diretório retoma.

## Extração rápida pela CLI (sem código)

```bash
scrapling extract get "https://example.com" content.md
scrapling extract get "https://example.com" out.txt --css-selector "#main" --impersonate chrome
scrapling extract fetch "https://example.com" content.md --no-headless   # browser
```

## MCP (opcional)

`pip install "scrapling[ai]"` e registre `scrapling mcp` como servidor MCP do projeto
(`.mcp.json` no Claude Code, `[mcp_servers]` em `.codex/config.toml` no Codex).

## Saída

- Salve dados brutos fora do git (`data/raw/`, no `.gitignore`).
- Registre fonte, data da coleta e base legal junto do dataset.
- Normalize em etapa separada (pandas/BigQuery), não dentro do `parse`.
