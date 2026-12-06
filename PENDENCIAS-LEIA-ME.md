# MERANNO: o que falta fazer

Atualizado em **6/12/2026**. Só o que ainda falta. O que já foi feito (inclusive tudo de 26/11), as ferramentas e o passo a passo de como o site foi construído estão em [`docs/COMO-FIZEMOS-O-SITE.md`](docs/COMO-FIZEMOS-O-SITE.md).

O site está no ar em https://merannoclothing.com.br, mas **fechado de novo desde a noite de 5/12** (`PRE_VENDA=1` na Vercel): quem não é da equipe vê "Coming soon"; donos e administradores entram por https://merannoclothing.com.br/equipe com o Google. O **Personalizador está aberto para qualquer conta desde 5/12, 19h** (a lista `PERSONALIZADOR_ACESSO` saiu da Vercel). **Toda estampa do Personalizador passa pela equipe antes da compra** (desde 5/12): o cliente envia para validação, vê "a equipe de supervisão da MERANNO vai verificar e validar a sua estampa em até 24 a 48 horas" e acompanha em Minha conta → Peças personalizadas. A equipe aprova ou recusa (com motivo, se quiser) em /admin → Estampas, onde as que esperam aparecem primeiro com o prazo. Só a aprovada vai para o carrinho. O site já sabe mandar e-mail (do contato.meranno@gmail.com) ao cliente quando a estampa é aprovada ou recusada, e à equipe quando chega estampa nova, mas **só começa a mandar depois que a senha de app do Gmail estiver na Vercel** (primeiro item abaixo); até lá o cliente vê tudo em Minha conta. Pagamento (Asaas), frete (SuperFrete) e e-mail de confirmação funcionando. As camisetas do catálogo custam **R$ 180**, de P a G (o GG saiu da loja em 5/12); a do Personalizador custa **R$ 215** (desde 5/12) e ainda vende GG. E-mail oficial de tudo da Meranno: `contato.meranno@gmail.com`. Senhas, tokens e chaves nunca vão por WhatsApp ou chat: vão direto no site onde são usados.

**Pré-venda no fim de 26/11:** 16 das 31 pessoas da lista já entraram, 3 pedidos pagos (R$ 881,40) e 1 esperando pagamento.

**Segurança:** nota 86/100 na revisão de 26/11. O detalhe, com o que cada sócio faz, está no documento [Segurança do site Meranno](https://claude.ai/artifact/ThxoFbNNAT8fGGZHao59hv) (o Breno compartilha com os sócios).

## Para fazer agora

- [ ] **Ligar os e-mails do site** · Breno · 5 min
  - Na conta Google do contato.meranno@gmail.com: myaccount.google.com → Segurança → Verificação em duas etapas (tem que estar ativada) → **Senhas de app** → criar uma com o nome "Site Meranno".
  - Na Vercel: projeto merano → Settings → Environment Variables → nova variável `GMAIL_SENHA_APP` com essa senha (as 16 letras), em Production. Depois pedir ao Claude para publicar de novo; ele testa.
  - A senha vai direto na Vercel, nunca por WhatsApp ou chat.

- [x] **Medidas dos modelos em cada camiseta** (feito em 5/12): Arancia = Enzo Jun, Riviera e Why not = Zizal, Amore White = Yuri, Amore Black = Mateus. A linha fica embaixo dos tamanhos e nos detalhes do produto, sem nome e só com altura e peso (pedido do Breno): "Modelo da foto: 1,80 m · 65 kg · veste P", em `MODELOS` no `src/lib/products.ts`.
- [x] **Tórax do Mateus**: não precisa mais (5/12: o site mostra só altura e peso de todos os modelos).
- [ ] **Pedidos já feitos em GG** (antes de o GG sair da loja): MR-AKF9AY (Arancia e Riviera), MR-X6SJPL (Amore Black), MR-67SGPZ (Riviera), MR-3MPBGE (Why not e Arancia), todos pagos, e MR-ZWZC2Z (Arancia, aguardando pagamento). Esses continuam em GG no painel: lembrar de pedir GG na Remix para eles.

## Fotos dos modelos (5/12)

Lista para ir marcando, com as fotos que estão hoje no site separadas por modelo: [Pendências das fotos](https://claude.ai/artifact/59JgLGdyV4J8JGSAqVwSe7). As marcações ficam salvas na própria página.

- [x] **Arancia com a estampa certa** (fotos do Drive "Meranno", 5/12): catálogo, costas no modelo e recortes da página inicial, sem "Verão brasileiro" e "Em boa companhia". A Arancia saiu do antes/depois do Provador até ter uma imagem nova com a estampa certa.
- [x] **Costas de corpo inteiro com o tênis** em todas: Arancia (Jun), Amore White (Yuri), Amore Black (Mateus), Riviera e Why not (Zizal).
- [x] **Riviera: frente do Zizal com a camiseta certa.**
- [x] **Riviera: foto do catálogo de frente com o símbolo preto** (6/12, foto "riviera de frente sozinha" do Drive).
- [x] **Arancia de volta no antes e depois do Provador** (6/12), com a estampa certa.

## Com os sócios (as datas de 30/11 já passaram: marquem o que já foi feito)

- [ ] **Mandar as artes para a Remix antes de 30/11** · sócios
  - Os 5 dias úteis de produção só começam depois que a equipe da Remix aprova a arte.
- [ ] **Pedido do estoque inteiro na Remix em 30/11** · sócios
  - O site estima: prontas até 7/12, com vocês em 8/12, postagem no mesmo dia. Se alguma data mudar, avisar o Claude: é uma linha em `src/lib/entrega.ts` (`PEDIDO_REMIX`).
- [ ] **Confirmar o 2FA do Google de cada sócio** · cada sócio · 1 min
  - myaccount.google.com/security → "Verificação em duas etapas" tem que estar **ativada**. O painel confia no login do Google.
- [ ] **Combinar quem guarda o estoque e embala** · todos
  - O frete sai do CEP de origem (`FRETE_CEP_ORIGEM` na Vercel). Se mudar o endereço, trocar lá e publicar de novo.

## Quando o estoque chegar (8/12)

- [ ] **Pesar e medir o pacote** · quem receber · 5 min
  - Pesar uma camiseta já embalada (g) e medir a caixa (comprimento × largura × altura, cm). O Claude troca o `PACOTE_CAMISETA` em `src/lib/frete.ts` (hoje 300 g e 28 × 20 × 5 cm) e publica.
- [ ] **Postar os pedidos da pré-venda** · quem embala
  - No `/admin`, cada pedido pago mostra "Postar até". Passo a passo da etiqueta no fim deste arquivo.

## Com o Claude, sem pressa

- [x] **Bloqueio do firewall da Vercel ligado** (6/12): as 4 regras (cupom, pedidos, Provador e estampas, envio de avaliação) agora barram quem passa do limite por minuto do mesmo IP, em vez de só registrar. Nenhuma página do site chega perto desses limites.
- [ ] **Testar um estorno com dinheiro de verdade** · Breno · 10 min
  - Contado como funcionando, mas nunca usado com dinheiro real: cupom de 90% no `/admin` → compra no Pix → **Cancelar e estornar** no pedido → conferir se o Pix volta. Apagar o cupom depois.
  - 29/11: o estorno do pedido MR-R7AK6J (Pix) foi recusado pelo Asaas: a conta ainda não está aprovada, e sem isso o Asaas recebe Pix mas não manda nenhum (o estorno não sai, nem pelo site do Asaas; o saque provavelmente também fica travado). Primeiro: terminar a aprovação da conta no Asaas; depois, tentar de novo.
- [x] **Animações mais leves no celular**: descartado em 6/12. A página inicial (antes e depois do Provador), a do produto (galeria e compra) e a loja (favoritos) também usam a biblioteca `motion`, então refazer só o menu, o carrinho e os favoritos não a tiraria do carregamento; o ganho não paga o risco.

## Antes da venda aberta

- [ ] **Confirmar a nova data de abertura** (a de 1/12 passou e o site fechou de novo em 5/12; `ABERTURA_VENDA` em `src/lib/financeiro.ts`) · sócios
  - No dia, o Claude desliga o cadeado (`PRE_VENDA` na Vercel), publica e testa. Quem comprar já vê a estimativa de entrega certa, sem mudar nada.
- [ ] **Recarga automática do OpenRouter** (paga o Provador e o Personalizador) · Breno
  - https://openrouter.ai → **Settings** → **Credits** → **Auto top-up** (ex.: US$ 20 quando cair abaixo de US$ 5).
- [x] **Limite de provas do Provador contado no banco** (6/12): 100 provas por dia no site todo e 20 por pessoa (pelo IP, guardado só como código), a mesma conta em todos os servidores; o dia vira à meia-noite de Brasília. Os donos seguem sem limite.
- [ ] **Antecipação do cartão no Asaas** (se precisarem do dinheiro antes) · sócios
  - Cartão cai uns 32 dias depois do pagamento; o Asaas adianta a partir de 1,25% ao mês. Pix cai na hora.

## Depois do lançamento (sem pressa)

| Melhoria | O que muda | Quem |
|---|---|---|
| Etiqueta com um clique | Botão "Gerar etiqueta" no `/admin`: compra a etiqueta pela API da SuperFrete e preenche o rastreio | Claude (precisa do peso real) |
| Remix enviando direto ao cliente | A Remix manda direto para o cliente com a etiqueta da SuperFrete: uns 3 dias a menos na entrega | Sócios decidem |
| Regra de scripts (CSP) | Último cabeçalho de segurança que falta; precisa testar com Personalizador, Provador e Clarity | Claude |
| Cartão digitado no próprio site | Campos do cartão na nossa página (Mercado Pago Card Payment Brick); comparar taxas com o Asaas | Claude + decisão |
| Mapa de calor | Microsoft Clarity (grátis): `NEXT_PUBLIC_CLARITY_ID` na Vercel | Breno + Claude |
| Conteúdo | Estampa nova, número de contato (Yuri), detalhes do produto, nome da cor branca (Off White?) | Sócios mandam |
| Provador em duas etapas | Vestir uma camiseta regular lisa antes da estampa (cada prova custa o dobro) | Claude |
| GG/XXG de volta e estoque visível | `TAMANHOS_LOJA` em `src/lib/products.ts` (a Remix tem GG e XXG; o Personalizador usa `TAMANHOS_PERSONALIZADA`) | Claude, quando decidirem |
| Revisão jurídica dos Termos e da Privacidade | Seguem o CDC, o Decreto 7.962/2013 e a LGPD, mas sem revisão de advogado | Sócios, se quiserem |
| Confirmar o WhatsApp | Hoje quem digita primeiro um número da lista fica com a vaga (o `/admin` mostra qual conta usou). Dá para confirmar por código | Claude, se virar problema |

## Se algo der errado (vazamento, conta invadida)

1. Trocar a senha da conta atacada, sair de todas as sessões e tirar a pessoa de administradores.
2. Trocar as chaves secretas na Vercel (Supabase, Asaas, pré-venda) e publicar de novo. O Claude ajuda.
3. Se dados de clientes vazaram com risco para eles: avisar a ANPD e os clientes em até **3 dias úteis** (Resolução CD/ANPD nº 15/2024). Detalhes no documento de segurança.

## Como enviar um pedido (a etiqueta)

1. `/admin` → pedido **Pago** → **copiar envio** e ver o frete escolhido (PAC, SEDEX ou Jadlog).
2. https://web.superfrete.com → nova etiqueta → colar o endereço, peso e caixa, o **mesmo** frete do cliente → pagar com o saldo (R$ 100 dão para uns 6 a 9 pacotes).
3. Imprimir o PDF e colar na caixa.
4. Levar à agência dos Correios (PAC/SEDEX) ou ao ponto da Jadlog; lá não se paga nada.
5. Colar o código de rastreio no pedido, no `/admin`.
