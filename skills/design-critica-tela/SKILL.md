---
name: design-critica-tela
description: Crítica visual de uma tela pronta a partir de print real — hierarquia, contraste, alinhamento, celular, estados vazios e cara de template. Use sempre que terminar ou alterar uma tela, landing page ou dashboard, ou quando pedirem para avaliar, criticar ou melhorar o visual, mesmo que digam só "ficou feio" ou "o que acha dessa tela". Para escolher tokens e componentes antes de codar, use design-system.
metadata:
  bundle: design
  tags: "design, ui, critica, revisao, print, responsivo, acessibilidade"
---

# Crítica de Tela

Quem escreve o código de uma tela imagina como ela ficou. Esta skill olha o resultado: tira o print, critica o que aparece e corrige.
Sem print não há crítica: se não der para abrir a tela, diga isso e peça uma imagem ao usuário.

## 1. Saber o que julgar

- **Critério:** `PROJECT.md` (seção de design) e os tokens do projeto. No harness, `design/craft/RULES.md` e o `DESIGN.md` da marca.
- **Propósito, em uma frase:** quem usa, o que veio fazer e qual é a ação principal. Não está claro? Pergunte: sem isso, a crítica vira gosto pessoal.

## 2. Tirar os prints

Use o que o projeto já tem (Playwright, `webapp-testing`, `dev-playwright`). Não instale navegador nem dependência sem o usuário aceitar.

- Larguras: 360, 768 e 1440 px. Página inteira e também só a primeira dobra.
- Estados que existirem: cheio, vazio, carregando, erro, texto longo e tema claro e escuro.
- Dado de exemplo, nunca de cliente: print com nome, e-mail ou telefone real não vai para o repositório nem para serviço de terceiros.
- Guarde fora do repositório, em pasta temporária.

Abra e olhe cada imagem antes de escrever qualquer coisa.

## 3. Criticar

Anote primeiro a impressão de 3 segundos: o que o olho viu antes e se era a ação principal. Depois, passe pelos pontos:

- **Hierarquia:** existe um elemento dominante? Dois botões primários disputam atenção?
- **Leitura:** corpo com 14 px ou mais, contraste de 4,5:1 (3:1 em texto grande), linha com até uns 75 caracteres.
- **Ritmo:** alinhamento e espaços repetem a mesma escala, ou cada bloco tem a sua?
- **Consistência:** cores, raios e sombras vêm dos tokens? Mesma função com aparências diferentes?
- **Celular:** nada cortado nem rolagem horizontal em 360 px; alvo de toque com uns 44 px.
- **Estados:** o vazio diz o que fazer, o erro diz como resolver, o foco do teclado aparece?
- **Texto:** botão diz a ação ("Enviar proposta", não "Confirmar"); nenhum texto de preenchimento sobrando.
- **Cara de template:** degradê, brilho, vidro, ícone ou três cards iguais que sairiam sem perda? O que é da marca fica; o que é enfeite sai.

Meça o que dá para medir (contraste, largura, tamanho de fonte) em vez de estimar pelo print.

## 4. Relatar

No máximo 7 pontos, do mais grave ao mais leve, cada um com **onde** (tela, largura, elemento), **o que atrapalha** quem usa e **a correção** exata.

- **Grave:** impede ou engana (ação principal escondida, texto ilegível, tela quebrada no celular).
- **Médio:** atrasa ou confunde.
- **Leve:** acabamento.

Diga também o que está bom e deve ficar. Se a tela está boa, diga isso: não invente problema para encher a lista.

## 5. Corrigir e conferir

- Pediram só opinião: entregue o relatório e pare.
- Pediram para melhorar, ou a tela é sua: corrija os graves e médios com os tokens do projeto, refaça os mesmos prints e compare. Até duas rodadas; depois,
  liste o que sobrou.
- Mudar identidade, estrutura da página ou biblioteca de componentes é decisão do usuário: proponha, não faça.

No fim, informe quais larguras e estados você viu e quais não viu.
