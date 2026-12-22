# Estilo aprovado e reprovado

## O que o Breno pediu

- Bastante movimento, gancho forte, 16 segundos, tipografia cinética, transição suave entre formas e textos, elementos em 3D e movimento de câmera.
- Começar pelo problema e só depois mostrar a solução.
- Mostrar a IA do site funcionando: a pessoa escreve, a estampa nasce, a camiseta aparece vestida.
- Camiseta inteira no quadro e grande.
- Um clima por vídeo: não misturar fotos de lugares com fotos de estúdio e com a coleção no mesmo vídeo sem motivo.
- Entregar com e sem música.

## O que ele reprovou

- Primeira versão: "muita cara de IA". Fundo e camiseta que não pareciam reais e pouco movimento.
- Sons sintetizados: "muito genéricos" e sem combinar com a cena. Desde então, só gravações reais.
- Camiseta pequena no quadro.
- Voz com cara de robô.

## O que faz não parecer IA

- Pessoa e camiseta são fotos reais. A estampa é aplicada seguindo as dobras, a luz e o grão da foto (`prep/*.py`).
- Movimento com borrão de velocidade de verdade: vários subquadros somados por quadro.
- Lente: brilho, aberração cromática leve, vinheta e grão, tudo com picos nas passagens (`lens.*`).
- Nada para completamente: câmera e luz seguem andando devagar enquanto o texto é lido.
- Um assunto por vez na tela e texto fora do rosto e da estampa.

## Identidade

- Cores: vinho `#551E2B`, vermelho-vinho `#B3203F`, branco quebrado `#F1EFEC`, creme `#E9DFCF`.
- Barlow Condensed 600 nos títulos, Barlow nos textos pequenos.
- Assinatura: `fecho(s, t0, frase)` em 14,0 s, com o símbolo se formando, a frase, o site e o perfil.

## Vídeos feitos

| Nº | Nome | Problema | Solução |
|---|---|---|---|
| 1 | Personalizador (tigre) | Essa camiseta ainda não existe | Escreve, a IA desenha, veste |
| 2 | Provador | Ele não trocou de camiseta | Provador virtual |
| 3 | Personalizador (tênis) | Igual ao 1 | Igual ao 1, com estampa de tênis original |
| 4 | Rabisco | Tem a ideia e não sabe desenhar | Escreve, a IA desenha |
| 5 | Todos iguais | Todo mundo com a mesma camiseta | A sua conta a sua história |
| 6 | Segunda-feira | Notificações às sete da manhã | Praia, Riviera, zero pressa |
| 7 | Paris | Tudo planejado, camiseta de sempre | Wine not? |
| 8 | Chute | Comprar camiseta online é um chute | Prove antes, golaço |
| 9 | Presente | Meia. De novo | E se fosse a história dele? |
