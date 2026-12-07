# Estampas da casa com cores trocáveis

Pedido dos donos em 7/12/2026: na estampa da casa, o cliente troca a cor de partes dela. Exemplos:

- Vodka & Friends: a garrafa e o drink numa cor, o resto da frase em outra.
- Surf, Verano, Already Late, Lírio azul.
- As costas seguem a mesma ideia.

## O que já está pronto (estrutura)

- `public/personalizador/js/house-colors.js` (`MerannoHouseColors`): lê as partes ("camadas") de cada estampa, confere se estão bem escritas e escolhe as cores válidas. Também desenha a estampa com as cores escolhidas, pintando cada parte por cima da outra.
- `house-prints.js`: cada estampa pode ganhar uma lista `camadas`. Hoje nenhuma tem, então o personalizador continua igual.
- O rascunho salvo guarda as cores escolhidas (`design.houseColors`, só `id da parte → #RRGGBB`).
- Os testes ficam em `tests/estampa-casa-cores.test.mjs`.

## Como preparar os PNGs (para o ChatGPT ou o designer)

Para cada estampa, um PNG por parte que muda de cor:

1. **Todos do mesmo tamanho**, o tamanho da estampa inteira, saídos do mesmo arquivo. Assim as partes se encaixam sozinhas.
2. **Fundo transparente**. Só a parte aparece, numa cor lisa qualquer (preto serve). O site pinta por cima, e a borda suave continua suave.
3. **Uma parte que nunca muda de cor**, como uma aquarela com vários tons, vai num PNG à parte com as cores dela. É a camada "fixa".
4. **Nome de cada arquivo = nome da parte**, em minúsculas e sem acento. Exemplo: `frase.png`, `garrafa.png`, `fixa.png`.
5. **Diga a cor inicial de cada parte**, a da estampa de hoje. Se uma parte só puder ter algumas cores, mande a lista.
6. **Resolução**: as artes de hoje são pequenas. A Vodka & Friends tem 513 × 538 px, e a Remix imprime a 300 DPI, até 36 × 45 cm (4200 × 5300 px). Peça as partes com pelo menos 3000 px de largura. Fica mais nítido na camiseta.

Os arquivos vão para `public/personalizador/assets/house/camadas/<estampa>/`. Em `house-prints.js`, a estampa ganha, por exemplo:

```js
camadas: [
  {id:'frase',   nome:'Frase',           arte:'assets/house/camadas/vodka-friends/frase.png',   cor:'#F1E6CF'},
  {id:'garrafa', nome:'Garrafa e drink', arte:'assets/house/camadas/vodka-friends/garrafa.png', cor:'#2F5DA8'},
  {id:'fixa',    nome:'Detalhes',        arte:'assets/house/camadas/vodka-friends/fixa.png',    cor:null},
]
```

A ordem é de baixo para cima. `cor:null` quer dizer que a parte fica com as cores dela.

## O que falta quando os PNGs chegarem

1. Em "Sua peça", mostrar uma fileira de cores para cada parte da estampa escolhida.
2. Ao aplicar a estampa, desenhar com `MerannoHouseColors.compor(item, cores)` no lugar do PNG único.
3. No servidor (`/api/estampa/registrar`), reconhecer a estampa recolorida: refazer as partes com as mesmas cores e comparar com a arte recebida. Assim ela continua indo direto para o carrinho, sem validação. Até lá, uma estampa da casa com cor trocada vai para a validação da equipe, como qualquer criação. É o caminho seguro.
