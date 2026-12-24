# MERANNO: o que falta fazer

Atualizado em **7/12/2026**. Só o que ainda falta. O que já foi feito (inclusive tudo de 26/11), as ferramentas e o passo a passo de como o site foi construído estão em [`docs/COMO-FIZEMOS-O-SITE.md`](docs/COMO-FIZEMOS-O-SITE.md).

O site está no ar em https://merannoclothing.com.br e **aberto para todo mundo desde 6/12, por volta das 20h** (o Breno pediu para abrir antes de 7/12 17h), Personalizador incluído: na Vercel `PRE_VENDA=0`. Para fechar de novo ("Coming soon"), `PRE_VENDA=1` e publicar; com o site fechado, a equipe entra por https://merannoclothing.com.br/equipe com o Google. Os pedidos feitos antes de 7/12 contam como pré-venda no Financeiro (`ABERTURA_VENDA` em `src/lib/financeiro.ts`). O **Personalizador está aberto para qualquer conta desde 5/12, 19h** (a lista `PERSONALIZADOR_ACESSO` saiu da Vercel). **Toda estampa do Personalizador passa pela equipe antes da compra** (desde 5/12): o cliente envia para validação, vê "a equipe de supervisão da MERANNO vai verificar e validar a sua estampa em até 24 a 48 horas" e acompanha em Minha conta → Peças personalizadas. A equipe aprova ou recusa (com motivo, se quiser) em /admin → Estampas, onde as que esperam aparecem primeiro com o prazo. Só a aprovada vai para o carrinho. O site já sabe mandar e-mail (do contato.meranno@gmail.com) ao cliente quando a estampa é aprovada ou recusada, e à equipe quando chega estampa nova, mas **só começa a mandar depois que a senha de app do Gmail estiver na Vercel** (primeiro item abaixo); até lá o cliente vê tudo em Minha conta. Pagamento (Asaas), frete (SuperFrete) e e-mail de confirmação funcionando. As camisetas do catálogo custam **R$ 180**, de P a G (o GG saiu da loja em 5/12); a do Personalizador custa **R$ 215** (desde 5/12) e ainda vende GG. E-mail oficial de tudo da Meranno: `contato.meranno@gmail.com`. Senhas, tokens e chaves nunca vão por WhatsApp ou chat: vão direto no site onde são usados.

**Pré-venda no fim de 26/11:** 16 das 31 pessoas da lista já entraram, 3 pedidos pagos (R$ 881,40) e 1 esperando pagamento.

**Segurança:** nota 86/100 na revisão de 26/11. O detalhe, com o que cada sócio faz, está no documento [Segurança do site Meranno](https://claude.ai/artifact/ThxoFbNNAT8fGGZHao59hv) (o Breno compartilha com os sócios).

## Para fazer agora

- [x] **Ligar os e-mails do site** (`GMAIL_SENHA_APP` na Vercel desde 7/12) · Breno · 5 min · **o mais importante antes de vender** (conferido em 7/12: `GMAIL_SENHA_APP` ainda não está na Vercel)
  - A senha normal do Gmail **não serve**: o Google só deixa um site mandar e-mail com uma "senha de app".
  - Entrar no navegador **com a conta contato.meranno@gmail.com** (não a pessoal). Uma janela anônima evita misturar as contas.
  - Ativar a **Verificação em duas etapas** em myaccount.google.com/signinoptions/twosv. Sem ela, a opção "Senhas de app" nem aparece (por isso não estava em Segurança).
  - Depois abrir direto **myaccount.google.com/apppasswords**, dar o nome "Site Meranno" e clicar em Criar. Aparecem 16 letras: copiar (os espaços não importam). Se a página disser que a opção não está disponível, a verificação em duas etapas ainda está desligada.
  - Na Vercel (vercel.com, mesma conta de sempre): projeto **merano** → **Settings** → **Environment Variables** → **Add New**. Key `GMAIL_SENHA_APP`, Value = as 16 letras, ambiente **só Production**, marcar **Sensitive**, **Save**.
  - Avisar o Claude: a variável só vale depois de publicar de novo. Ele publica e testa mandando um e-mail.
  - A senha vai direto na Vercel, nunca por WhatsApp ou chat.
  - Sem ela, nenhum e-mail do site sai: confirmação e andamento do pedido, estampa aprovada ou recusada, os avisos de limite para a equipe e, desde 7/12, o recibo de "Desistir da compra" (a lei pede que o cliente receba na hora a confirmação da desistência) e o aviso de devolução para a equipe.
  - Para quem compra sem estar logado na hora, o link da página do pedido (onde fica o botão de desistir) chega por esses e-mails.
- [x] **Pedir ao Google para ler a página inicial de novo** (solicitado em 22/12) (para o logo aparecer no lugar do globo) · Breno · 2 min
  - O ícone da Meranno já está no site (favicon desde 5/12); o Google só ainda não atualizou, porque o site ficou fechado até 6/12.
  - Google Search Console (search.google.com/search-console) → propriedade merannoclothing.com.br → **Inspeção de URL** → colar `https://merannoclothing.com.br/` → **Solicitar indexação**.
  - Pode levar de alguns dias a algumas semanas para o globo virar o logo na busca.
- [ ] **Tirar da estampa Match Point o que pode dar problema de direito autoral, de imagem ou de marca** (pedido do Breno em 22/12) · Breno decide a arte, o Claude troca no site
  - O que aparece hoje na arte: os nomes **Roger Federer** e **Marin Cilic** no placar (e de novo em "Challenges remaining"), um jogador **parecido com o Federer** e o **símbolo da Nike** nos tênis. O placar também escreve "MERANO", com um N só.
  - Trocar por coisas inventadas, no mesmo estilo de pincelada: jogador que não lembre ninguém, tênis e roupa lisos, placar sem nomes ou com MERANNO. Conferir também se a pintura não foi copiada de uma foto de jogo.
  - Onde a arte está: `public/personalizador/assets/house/match-point.png` e `previas/match-point.webp` (Personalizador), os recortes `casa-match-point-*` em `public/imagens/merano-assets/recortes/` (página inicial, `src/app/page.tsx` e `src/lib/shirt-stories.ts`). Procurar também no banner e nos posts já feitos.
  - Enquanto não troca, dá para tirar a estampa do ar. Vale confirmar com um advogado o que fazer com pedidos já vendidos com ela, se houver.
- [ ] **Vídeo 11, "Maleta no chão": ainda vai mudar** (pedido do Breno em 23/12) · Breno diz o que mudar, o Claude edita
  - É o Reels feito com as gravações IMG_9654 e IMG_9651 (ele larga a maleta no chão, o outro acha e sai correndo). A última versão é a v6, de 25,1 s: transição pelas folhas em 10,2 s, assinatura grande no centro em 22,8 s, ainda com o som da gravação (a música entra pelo Instagram).
  - Os outros 12 vídeos estão finalizados. A lista numerada e o projeto de edição deste estão no Drive do Breno, pasta "Videos Meranno - Finalizados".
- [ ] **Mandar as fotos dos modelos de costas** com Already Late, Verano e Lírio Azul (arquivo, não print) · Breno
  - Entram nos cartões "Estampas da casa" da página inicial, no lugar das camisetas sozinhas. Colocar na pasta `entregas` do projeto ou no Drive.
- [ ] **Testar um estorno com dinheiro de verdade** · Breno · 10 min
  - Cupom de 90% no `/admin` → compra no Pix → **Cancelar e estornar** no pedido → conferir se o Pix volta. Apagar o cupom depois.
  - 29/11 o Asaas recusou o estorno do MR-R7AK6J porque a conta ainda não estava aprovada. Se a antecipação já saiu, a conta deve estar aprovada: vale testar agora.
- [ ] **Recarregar o OpenRouter de novo hoje, 7/12** e **conferir a recarga automática** · Breno · 5 min
  - Recarregado na madrugada de 7/12 para o lançamento. Lembrete por e-mail às **16h de 7/12** (tarefa agendada no Claude: só sai com o app aberto e o computador ligado; senão, sai quando o app abrir).
  - 7/12: o chat do Personalizador respondeu no site no ar, então a chave está funcionando.
  - 6/12: a chave que está no computador do Claude tinha **US$ 8,95** de crédito e um **limite de US$ 20 por mês** na própria chave. A API não mostra se a recarga automática está ligada.
  - Em https://openrouter.ai/settings/credits: confirmar o **Auto top-up** (ex.: US$ 20 quando cair abaixo de US$ 5).
  - Em https://openrouter.ai/settings/keys: aumentar o **limite mensal** das chaves do site. Com 250 provas por dia, US$ 20 no mês pode acabar no primeiro dia.
  - O saldo de verdade (das chaves do site) aparece no `/admin` → Limites.

- [ ] **Fotos das camisetas do Personalizador na proporção da Remix** · Jun
  - O Personalizador desenha a regular, a oversized e a boxy com fotos (`public/personalizador/assets/garments/<corte>-v2.webp`, frente na metade esquerda, costas na direita, 1536 × 1024, fundo transparente). Hoje elas estão **mais compridas que a peça de verdade** (~25%): a regular M da Remix tem 53 cm de tórax e 73 de comprimento.
  - Medidas da Remix (remixondemand.com/catalogo, botão "Tabela de Medidas"): **Regular** P 50/70, M 53/73, G 56/76, GG 59/79 · **Oversized** P 52/70,5, M 55/73,5, G 58/76,5, GG 61/79,5 · **Boxy** P 57/66, M 60/69, G 63/72, GG 66/75 (tórax/comprimento, em cm). A Remix **não faz PP**: o PP saiu do site em 7/12.
  - Fazer cada foto no tamanho M, com tórax e comprimento nessa proporção. Depois de trocar, rodar `python docs/medir-camisetas.py` e passar os números para `FOTO` em `public/personalizador/js/garments.js` (ou pedir ao Claude).
  - As medidas que a equipe vê no `/admin` (Estampas → "Na camiseta") já saem em cm de verdade para o tamanho do cliente; as fotos novas só deixam a prévia igual.

- [x] **Medidas dos modelos em cada camiseta** (feito em 5/12): Arancia = Enzo Jun, Riviera e Why not = Zizal, Amore White = Yuri, Amore Black = Mateus. A linha fica embaixo dos tamanhos e nos detalhes do produto, sem nome e só com altura e peso (pedido do Breno): "Modelo da foto: 1,80 m · 65 kg · veste P", em `MODELOS` no `src/lib/products.ts`.
- [x] **Tórax do Mateus**: não precisa mais (5/12: o site mostra só altura e peso de todos os modelos).
- [x] **Pedidos já feitos em GG**: resolvido com a Remix (6/12). O GG fica só no Personalizador.

## Fotos dos modelos (5/12)

Lista para ir marcando, com as fotos que estão hoje no site separadas por modelo: [Pendências das fotos](https://claude.ai/artifact/59JgLGdyV4J8JGSAqVwSe7). As marcações ficam salvas na própria página.

- [x] **Arancia com a estampa certa** (fotos do Drive "Meranno", 5/12): catálogo, costas no modelo e recortes da página inicial, sem "Verão brasileiro" e "Em boa companhia". A Arancia saiu do antes/depois do Provador até ter uma imagem nova com a estampa certa.
- [x] **Costas de corpo inteiro com o tênis** em todas: Arancia (Jun), Amore White (Yuri), Amore Black (Mateus), Riviera e Why not (Zizal).
- [x] **Riviera: frente do Zizal com a camiseta certa.**
- [x] **Riviera: foto do catálogo de frente com o símbolo preto** (6/12, foto "riviera de frente sozinha" do Drive).
- [x] **Arancia de volta no antes e depois do Provador** (6/12), com a estampa certa.

## Com os sócios

- [x] **Artes e pedido do estoque na Remix**: feitos (6/12). Se a data de chegada mudar, avisar o Claude: é uma linha em `src/lib/entrega.ts` (`PEDIDO_REMIX`).
- [ ] **Confirmar o 2FA do Google de cada sócio** · cada sócio · 1 min
  - myaccount.google.com/security → "Verificação em duas etapas" tem que estar **ativada**. O painel confia no login do Google.
- [ ] **Perguntar ao contador** · quem cuida do MEI · 10 min
  - Nota fiscal: o MEI pode vender para pessoa física sem nota (só se o cliente pedir), mas confirmar se vale também para a camiseta personalizada e para o envio pela SuperFrete/Jadlog (nota ou declaração de conteúdo).
  - Se a atividade (CNAE) do MEI cobre venda de roupa pela internet e personalização.
  - O site já cumpre o que a lei do comércio eletrônico pede (Decreto 7.962/2013, revisado em 7/12): dados da empresa, resumo antes de pagar, desistência em 7 dias pelo próprio site, atendimento por e-mail, troca por defeito em 90 dias, Privacidade pela LGPD.
- [x] **Quem guarda o estoque** (7/12): o Breno e o Yuri, no mesmo condomínio. O `FRETE_CEP_ORIGEM` na Vercel já é o CEP de lá (conferido em 7/12). O endereço de casa não vai para o site: lá aparece só o endereço do MEI.

## Quando o estoque chegar (8/12)

- [ ] **Pesar e medir o pacote** · quem receber · 5 min
  - Pesar uma camiseta já embalada (g) e medir a caixa (comprimento × largura × altura, cm). O Claude troca o `PACOTE_CAMISETA` em `src/lib/frete.ts` (hoje 300 g e 28 × 20 × 5 cm) e publica.
- [ ] **Postar os pedidos da pré-venda** · quem embala
  - No `/admin`, cada pedido pago mostra "Postar até". Passo a passo da etiqueta no fim deste arquivo.

## Com o Claude, sem pressa

- [x] **Casa ou condomínio obrigatório no pagamento** (15/12): o cliente marca **Casa** ou **Condomínio ou prédio**; sem marcar, não finaliza. No condomínio, o apartamento, bloco ou torre é obrigatório. Em casa, o pedido já sai com "Casa" no complemento. O servidor confere também (`src/lib/moradia.ts`). Antes, 7 dos 29 pedidos pagos chegaram sem complemento.
- [x] **Bloqueio do firewall da Vercel ligado** (6/12): as 4 regras (cupom, pedidos, Provador e estampas, envio de avaliação) agora barram quem passa do limite por minuto do mesmo IP, em vez de só registrar. Nenhuma página do site chega perto desses limites.
- [x] **Animações mais leves no celular**: descartado em 6/12. A página inicial (antes e depois do Provador), a do produto (galeria e compra) e a loja (favoritos) também usam a biblioteca `motion`, então refazer só o menu, o carrinho e os favoritos não a tiraria do carregamento; o ganho não paga o risco.

## Antes da venda aberta

- [x] **Abertura**: o site abriu em 6/12 por volta das 20h (veja o topo).
- [x] **Antecipação no Asaas**: feita (6/12).
- [x] **Limite do Provador: 250 por dia** no site todo e 20 por pessoa (6/12), contado no banco. Os donos seguem sem limite. **Agora vocês mesmos mudam** no `/admin` → **Limites** (Provador por dia e por pessoa, Personalizador por dia), e vale em até 30 segundos.
- [x] **E-mail quando algo chega perto do limite** (6/12), para o contato.meranno@gmail.com:
  - Provador e Personalizador: com 80% do dia e no limite.
  - Saldo do OpenRouter abaixo de US$ 5 e abaixo de US$ 1, de cada chave. Conferido a cada uso, no máximo a cada 10 minutos.
  - Banco de dados e arquivos do Supabase: com 80% do plano Pro (8 GB e 100 GB; hoje 14 MB e 70 MB). Conferido todo dia às 9h.
  - Vercel não entra: o site não consegue ler o uso dela. A Vercel avisa sozinha o dono da conta por e-mail.
  - Só começa a mandar com a senha de app do Gmail (primeiro item).

## Feito em 6/12 (fim da noite)

- **Site aberto** para todo mundo (6/12, ~20h).
- **Home nova no fim da página, no estilo da Parla**: "03 / Provador virtual" e "04 / Personalizador", cada um em duas metades (de um lado a tela da ferramenta, pequena; do outro, fundo bege com título, três cartões e botão escuro), com espaço entre os dois. No Provador, a tela mostra o modelo trocando de camiseta e, embaixo, as 5 camisetas para escolher (o modelo gigante ocupando meia tela saiu, a pedido do Breno). No Personalizador, a tela do editor com a Match Point grande e três estampas da casa com o preço. Falta: as fotos dos modelos (item lá em cima).
- **Estampa da casa vai direto para o carrinho**: escolhida no Personalizador e só mudada de lugar, de tamanho ou de cor de camiseta, o botão vira "Adicionar ao carrinho", sem validação da equipe. O servidor confere que a arte é mesmo a da casa; se tiver texto ou imagem por cima, vira criação do cliente e vai para validação como antes. Ela também aparece em Minha conta → Peças personalizadas.
- **Personalizador com todos os tamanhos, P a GG** (o PP saiu em 7/12: a Remix não faz). O GG não estava conseguindo ser enviado (o arquivo de produção só aceitava P, M e G); corrigido.
- **Personalizador mais leve no computador**: mover e mudar o tamanho da estampa não trava nem pisca mais. No celular ainda falta melhorar.
- **Enviar para validação** aceita a arte inteira de 300 DPI (antes falhava acima de 12 MB).
- **Sem WhatsApp no site** (a Meranno ainda não tem número próprio): a bolinha verde saiu (fica só a do Instagram), e todo contato do cliente vai para o e-mail contato.meranno@gmail.com: página Contato, página do pedido ("Falar por e-mail"), Trocas, Termos, mensagens de erro e o e-mail de pedido entregue. O botão de WhatsApp do /admin, para a equipe chamar o cliente, continua. Quando tiver número, é só pedir para voltar.
- **Status do pedido**: "Pago" muda sozinho (o Asaas avisa o site; os 15 pedidos pagos mudaram assim). "Em preparo", "Enviado" e "Entregue" a equipe muda no /admin → Pedidos; ao salvar o código de rastreio, o pedido já vira "Enviado" e o cliente recebe o e-mail.
- **Provador: 5 provas por pessoa por dia**, contadas pela conta (sem conta, pela conexão). Quem passa vê "Você atingiu o limite de 5 provas por dia. Tente novamente amanhã." Uma prova que não gerou imagem não conta. O número muda em /admin → Limites.
- **Meus pedidos**: cada pedido tem o botão "Acompanhar pedido", que abre a página do pedido com as etapas e o código de rastreio.
- **Gastos lançados na Trajetória pessoal (o Jarvis)**: R$ 514,80 até 6/12; para o reembolso do Breno, R$ 512,82 (ou R$ 462,26 se os US$ 10 de 19/10 foram no cartão do Jun).

## Feito em 6/12 (noite)

- [x] **Pop-up do cupom de boas-vindas desligado**: aparecia para todo visitante novo mesmo sem cupom, só pedindo o e-mail. Os cupons continuam valendo no pagamento. Para voltar: `POPUP_PRIMEIRA_COMPRA` em `src/lib/consentimento.ts`.
- [x] **Acompanhamento do pedido**:
  - O cliente recebe um e-mail a cada etapa (pagamento confirmado, em preparo, enviado com o código de rastreio, entregue, cancelado pela equipe), sempre com o link da página do pedido. Os e-mails saem quando vocês mudam o status ou salvam o rastreio no `/admin`.
  - A página do pedido mostra as etapas ("Separação" virou "Em preparo") e, com o rastreio, um botão para copiar o código e outro para o site dos Correios ou da Jadlog, onde aparece postado, em trânsito, saiu para entrega.
  - O status da transportadora dentro do próprio site depende da "Etiqueta com um clique" (tabela abaixo).
- [x] **Trocas e devoluções conforme a lei** (página Trocas e devoluções, Termos, FAQ, Entrega e a caixinha do pagamento):
  - Devolução de qualquer peça em até 7 dias depois de receber, sem motivo, com tudo de volta, frete incluído. A postagem de volta é por conta da Meranno (CDC art. 49; Decreto 7.962/2013; entendimento do STJ).
  - Defeito: até **90 dias** para reclamar (antes o site dizia 30, menos que a lei). A Meranno resolve em até 30 dias com outra peça ou o dinheiro de volta.
  - Troca de tamanho sem defeito continua não existindo: a lei não obriga, e a devolução de 7 dias cobre.
  - A lei não abre exceção para a personalizada, então ela também pode ser devolvida.
- [x] **Sobre nós mais formal**: "quem nós somos", "Nós preparamos", "Não realizamos trocas, mas…".
- [x] **Linhas do Merano Fit no MacBook**: o Safari não mostrava as linhas de medida da camiseta. Agora aparecem, pontilhadas como no desenho original.
- [x] **Vídeo da home no computador**: a capa ficou 10rem mais baixa que a tela, então aparece o "01 / Summer Collection" e o topo das camisetas embaixo. O corte sai da parte de cima do vídeo (a parede escura), sem perder qualidade.

## Depois do lançamento (sem pressa)

| Melhoria | O que muda | Quem |
|---|---|---|
| Etiqueta com um clique | Botão "Gerar etiqueta" no `/admin`: compra a etiqueta pela API da SuperFrete e preenche o rastreio. Com isso, o site também pode mostrar sozinho "postado / em trânsito / entregue" e mudar o status | Claude (precisa do peso real) |
| Remix enviando direto ao cliente | A Remix manda direto para o cliente com a etiqueta da SuperFrete: uns 3 dias a menos na entrega | Sócios decidem |
| Regra de scripts (CSP) | Último cabeçalho de segurança que falta; precisa testar com Personalizador, Provador e Clarity | Claude |
| Cartão digitado no próprio site | Campos do cartão na nossa página (Mercado Pago Card Payment Brick); comparar taxas com o Asaas | Claude + decisão |
| Mapa de calor | Microsoft Clarity (grátis): `NEXT_PUBLIC_CLARITY_ID` na Vercel | Breno + Claude |
| Conteúdo | Estampa nova, número de contato (Yuri), detalhes do produto, nome da cor branca (Off White?) | Sócios mandam |
| Provador em duas etapas | Vestir uma camiseta regular lisa antes da estampa (cada prova custa o dobro) | Claude |
| GG/XXG de volta e estoque visível | `TAMANHOS_LOJA` em `src/lib/products.ts` (a Remix tem GG e XXG; o Personalizador usa `TAMANHOS_PERSONALIZADA`) | Claude, quando decidirem |
| Revisão jurídica dos Termos, Trocas e Privacidade | Seguem o CDC, o Decreto 7.962/2013 e a LGPD (Trocas revista em 6/12), mas sem revisão de advogado | Sócios, se quiserem |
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
