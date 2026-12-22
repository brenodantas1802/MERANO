# Receitas

Unidades: o quadro tem 1080 x 1920 no plano z = 0, com a origem no centro e a câmera a 2400 (`D0`). `t` está em segundos.

## Motor (`motor.js`)

- `scene(inicio, fim, s => { ...cria...; return t => { ...anima... } })`: as cenas se sobrepõem nas passagens.
- `P(t, inicio, duracao)` vai de 0 a 1. `E.ex` chega rápido e assenta, `E.io` vai e volta suave, `E.i` acelera na saída, `sp` é mola. `K(t, [[t, valor], ...])` é curva por pontos.
- `s.cam(x, y, distancia, inclinaX, inclinaY, giro)`: chegar perto demais corta a imagem.
- `words(s, 'texto', {y, size, col, acc:{indice:cor}})` e `.go(t, entra, sai, {st, d, ex})`: cada palavra entra em sequência.
- `flood(s, cor)`: tinta que toma a tela. É a passagem principal entre cenas.
- `morph(s, formaA, formaB)` com `sdf(desenho)`: uma forma vira outra.
- `cloth` balança a camiseta como tecido. `slab` é bloco 3D com quina. `panel` é tela desenhada em canvas.
- `lens.bar` (lente aberta), `lens.bloom`, `lens.ca`, `lens.vig`, `lens.grain`: pico curto na passagem e perto de zero durante a leitura.

## Cenas prontas (`cenas.js`)

- `digitar`: a pessoa escreve o pedido no cartão do Personalizador.
- `desenhar`: a estampa nasce em traço e ganha cor.
- `vestir`: a câmera recua e a estampa está nas costas do modelo.
- `cores`, `colecao`: troca de cor da peça e desfile da coleção.
- `foto`: foto real em profundidade, com fundo e pessoa separados.
- `papel`: folha que amassa. `cartao`: foto com moldura e espessura. `veu`: sombra no topo para o texto ler.

## Foto real em profundidade

1. Recorte da pessoa com `u2net_human_seg` (projeto rembg, no GitHub).
2. Fundo refeito sem a pessoa com o modelo LaMa em ONNX. Só borrar o fundo deixa um halo em volta.
3. Fundo a z = -300 e pessoa a z = 0. A câmera se move pouco (até 100 de lado).
4. Para o "antes", a estampa é apagada da foto com `cv2.inpaint` e grão por cima (`prep/fotos.py`).

## Estampa nova no modelo

1. Gere a estampa no Personalizador do próprio site, com o fundo transparente.
2. Copie `prep/caramelo.py`, troque o nome e ajuste centro, topo e altura. A saída é `a/nome-tecido.png`, já com dobra, luz e grão.

## Armadilhas já vividas

- O three.js desenha os objetos opacos antes dos transparentes. Malha própria precisa de `transparent:true` e `renderOrder`.
- `lista.js` precisa da palavra `folha` e de seis argumentos.
- Em `words`, o destaque `acc` conta as palavras a partir de 0, atravessando as linhas.
- Sombra de objeto precisa estar atrás dele em z e na ordem de criação.
- Render dividido em partes iguais deixa um processo sozinho no fim. `render2.js` usa blocos de 40 quadros.
- Desfoque ao vivo em muitas camadas trava o render (o vídeo 5 fazia uns 4 quadros por minuto). Gere a versão borrada uma vez, em textura, e use a textura (`assado` no `video5.js`).
- Pessoa cortada na cintura no escuro denuncia a colagem. Um degradê escuro na frente e outro atrás esconde o corte e parece luz de palco (`sombra`, `frente` e `chao` no `video5.js`).
- Objeto que enche a lente deixa a tela lisa por alguns quadros. Cubra com `flood` na cor da marca logo antes da passagem (vídeo 8, 3,7 s).
