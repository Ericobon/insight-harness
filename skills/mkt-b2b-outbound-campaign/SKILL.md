---
name: mkt-b2b-outbound-campaign
description: Skill de estruturação de campanhas de prospecção outbound (WhatsApp/Email) para B2B. Focado em evitar banimentos e gerar reuniões.
metadata:
  bundle: marketing
  tags: "outbound, b2b, whatsapp, email, prospeccao"
---

# B2B Outbound Campaign Skill

## Quando usar

- Ao estruturar uma nova máquina de vendas outbound.
- Para gerar templates de cold messages (WhatsApp ou Email).
- Para estruturar cadências dentro da plataforma de automação do projeto.

## Regras de Ouro (Segurança e LGPD)

1. **Nunca faça Spam no WhatsApp (Baileys)**: O chip pessoal será banido em horas. Use para relacionamento/inbound ou pague a Meta Cloud API para disparo em massa.
2. **Opt-out Claro**: Toda mensagem fria deve dar a chance fácil do lead dizer "Não, obrigado".
3. **Aquecimento (Warm-up)**: Números novos precisam de semanas trocando mensagens orgânicas antes de tentar disparar dezenas de mensagens por dia.

## Estrutura da Mensagem de Prospecção (Cold Message)

Uma boa mensagem B2B tem no máximo 4 parágrafos curtos:

1. **Contexto (Por que estou te chamando agora?)**
   - *"Oi [Nome], vi no LinkedIn que vocês estão expandindo a operação da [Empresa]."*
2. **O Problema (O que geralmente dói nessa fase?)**
   - *"A maioria dos gestores nessa fase sofre para manter a qualidade de atendimento com o volume crescendo."*
3. **A Solução (Como nós resolvemos isso?)**
   - *"Nós ajudamos a [Concorrente/Exemplo] a resolver isso automatizando 80% das Dúvidas Frequentes no WhatsApp com IA."*
4. **O Soft Ask (CTA de baixo atrito)**
   - *"Faz sentido para você explorar isso numa rápida troca de ideia de 10 min semana que vem? Se não for o momento, sem problemas."*

## Exemplo de Cadência (Régua de 7 dias)

| Dia | Canal | Objetivo | Modelo Resumido |
|-----|-------|----------|-----------------|
| D1  | Email | Introdução e geração de valor | Mandar um case de estudo do setor dele. |
| D2  | Wpp   | Conexão rápida | "Te mandei um email ontem com um case do seu setor. Chegou a ver?" |
| D4  | Email | Foco na Dor (Agitation) | Destacar um problema específico que custa caro para ele hoje. |
| D5  | Wpp   | Follow-up rápido | Um áudio curto (máx 30s) gerado se possível, ou texto: "O que achou da ideia X?" |
| D7  | Ambos | Break-up (Despedida) | "Parece que não é prioridade agora. Estou encerrando as tentativas por aqui. Um abraço." |

## Dicas para o Bot (Automação de atendimento)

- O Bot nunca deve responder imediatamente após o primeiro contato humano. Use `delay(3000 a 8000ms)` para parecer natural (digitando...).
- Se o lead disser "Não tenho interesse", o bot DEVE automaticamente adicionar uma tag "opt-out" e o backend deve barrar futuros disparos para esse número.
