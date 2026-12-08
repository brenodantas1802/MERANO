# Estampas da casa com cores trocáveis

Pedido dos donos em 7/12/2026: na estampa da casa, o cliente troca a cor de partes dela. Exemplos:

- Vodka & Friends: a frase numa cor, o Drink Vodka (e o rótulo da garrafa) em outra. Cada uma muda sozinha.
- Surf, Verano, Already Late e Lírio azul: a cor do desenho ou do texto (no Lírio, só o texto).
- As costas seguem a mesma ideia.

## Vodka & Friends: pronta (7/12/2026)

As variações vieram de `OneDrive\MERANO\Meranno_variacoes.pdf`. Nelas, ou só a frase muda de cor (o drink fica azul), ou só o drink muda (a frase fica branca). As partes foram separadas a partir das máscaras do próprio PDF, então o cliente pode combinar as duas como quiser:

| Parte | Arquivo | Cor inicial | Pode ser |
|---|---|---|---|
| Garrafa (vidro, sombras, tampa) | `garrafa.png` | as dela | não muda |
| Frase | `frase.png` | branco `#FFFFFF` | branco + as 9 outras cores da marca |
| Drink Vodka e rótulo | `drink.png` | azul `#0151F9` | azul + as 10 cores da marca |

Os arquivos estão em `public/personalizador/assets/house/camadas/vodka-friends/`, todos com 513 × 538 px, o tamanho da arte de hoje. Com as duas cores iniciais, a estampa fica igual à original: a diferença máxima é de 27/255 num pixel de borda.

Como funciona:

- **Em "Sua peça"**, abaixo das estampas da casa, aparece "Cores da estampa", com uma fileira de bolinhas de cor para cada parte (`js/house-colors-ui.js`).
- **Ao escolher uma cor**, o navegador redesenha a estampa (`MerannoStudio.setHouseColors`). O rascunho e o pedido guardam as cores (`design.houseColors`, `coresCasa`).
- **No servidor** (`/api/estampa/registrar`), `src/lib/personalizador/cores-casa.mjs` refaz a estampa com as mesmas cores e compara com a arte recebida. Se bate, ela continua sendo estampa da casa e vai direto para o carrinho, sem validação da equipe. Qualquer outra combinação de cores, ou uma arte mexida, não bate e vai para a validação, como uma criação.
- **O pedido no painel** mostra as cores escolhidas (`coresDaEstampa`).

A lista de partes existe em dois lugares: `house-prints.js` (navegador) e `cores-casa.mjs` (servidor). O teste `tests/estampa-casa-cores-servidor.test.mjs` confere que os dois são iguais.

## Verano, Already Late, Surf e Lírio azul: prontas (8/12/2026)

Mesmo PDF de variações. As três primeiras são de uma cor só; no Lírio, a flor em aquarela fica e só o texto muda.

| Estampa | Parte | Cor inicial (a de hoje) | Arquivo |
|---|---|---|---|
| Verano | Lettering | `#690109` | `camadas/verano/lettering.png` |
| Already Late | Números e frase | `#F81728` | `camadas/already-late/texto.png` |
| Surf | Desenho | `#040403` | `camadas/surf/desenho.png` |
| Lírio azul | Lírio (não muda) | as dela | `camadas/lirio-azul/flor.png` |
| Lírio azul | MERANNO™ e EST. 2026 | `#12181D` | `camadas/lirio-azul/texto.png` |

Todas oferecem a cor de hoje + as 10 da marca. Cada camada de uma cor só é a própria arte da casa, no mesmo tamanho, guardando só a opacidade. No Lírio, a flor embaixo das letras foi refeita a partir dos vizinhos. Os veios da flor que passam por cima das letras continuam por cima, como na variação branca do PDF.

Match Point não está no PDF de variações, então continua numa cor só.

## Como preparar os PNGs das próximas (para o ChatGPT ou o designer)

Para cada estampa, um PNG por parte que muda de cor:

1. **Todos do mesmo tamanho**, o tamanho da estampa inteira, saídos do mesmo arquivo. Assim as partes se encaixam sozinhas.
2. **Fundo transparente**. Só a parte aparece, numa cor lisa qualquer (preto serve). O site pinta por cima, e a borda suave continua suave.
3. **Uma parte que nunca muda de cor**, como uma aquarela com vários tons, vai num PNG à parte com as cores dela. É a camada "fixa".
4. **Nome de cada arquivo = nome da parte**, em minúsculas e sem acento. Exemplo: `frase.png`, `garrafa.png`, `fixa.png`.
5. **Diga a cor inicial de cada parte**, a da estampa de hoje. Se uma parte só puder ter algumas cores, mande a lista.
6. **Resolução**: as artes de hoje são pequenas. A Vodka & Friends tem 513 × 538 px, e a Remix imprime a 300 DPI, até 35,56 × 44,87 cm (4200 × 5300 px). Peça as partes com pelo menos 3000 px de largura. Fica mais nítido na camiseta.

Um PDF de variações, como o da Vodka, também serve: cada variação mostra onde fica uma parte, e dá para separar as camadas a partir dele.

Os arquivos vão para `public/personalizador/assets/house/camadas/<estampa>/`. A estampa ganha a lista `camadas` em `house-prints.js` e a mesma lista em `src/lib/personalizador/cores-casa.mjs`. Por exemplo:

```js
camadas: [
  {id:'garrafa', nome:'Garrafa',              arte:'assets/house/camadas/vodka-friends/garrafa.png', cor:null},
  {id:'frase',   nome:'Frase',                arte:'assets/house/camadas/vodka-friends/frase.png',   cor:'#FFFFFF', opcoes:[...]},
  {id:'drink',   nome:'Drink Vodka e rótulo', arte:'assets/house/camadas/vodka-friends/drink.png',   cor:'#0151F9', opcoes:[...]},
]
```

A ordem é de baixo para cima. `cor:null` quer dizer que a parte fica com as cores dela. `opcoes` é a lista de cores que o cliente pode escolher, começando pela cor inicial.
