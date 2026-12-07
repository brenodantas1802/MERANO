/* House prints whose parts change colour (owners, 2026-12-07: "Vodka and Friends ... trocar a cor de azul, tanto na
   garrafa quanto no drink ... e trocar a cor separadamente do resto da frase"; Surf, Verano, Already Late, Lírio azul,
   and the same on the back). Structure only, ready for the layer PNGs the owners are preparing: no house print has
   layers yet, so nothing on the page changes until one does (docs/ESTAMPAS-DA-CASA-CORES.md says how to add them).

   A house print with layers lists them in house-prints.js, bottom to top:
     camadas: [
       {id:'frase',   nome:'Frase',             arte:'assets/house/camadas/vodka-friends/frase.png',   cor:'#F1E6CF'},
       {id:'garrafa', nome:'Garrafa e drink',   arte:'assets/house/camadas/vodka-friends/garrafa.png', cor:'#2F5DA8'},
       {id:'detalhes',nome:'Detalhes',          arte:'assets/house/camadas/vodka-friends/detalhes.png',cor:null},
     ]
   Every layer PNG has the size of the whole print, transparent around its part. A layer with a colour (cor, its
   starting colour) is painted in one flat colour the customer picks, keeping the PNG's own transparency (soft edges
   stay soft); a layer with cor:null keeps its own colours and can't be changed. `opcoes` (optional) limits a layer to
   some colours, like ['#2F5DA8','#551E2B']. */
(() => {
  'use strict';
  const HEX = /^#[0-9A-F]{6}$/;
  const ID = /^[a-z0-9-]{1,30}$/;
  const ARTE = /^assets\/house\/camadas\/[a-z0-9-]{1,40}\/[a-z0-9-]{1,40}\.png$/;
  const MAX_CAMADAS = 8;

  const camadas = (item) => (Array.isArray(item?.camadas) ? item.camadas : []);
  // The layers that take a colour (the ones the customer can change).
  const coloriveis = (item) => camadas(item).filter((c) => c.cor);

  // A house print's layers as written in house-prints.js, checked once when the page loads: a mistake there throws
  // with the print and the layer named, instead of a print that silently draws wrong.
  function conferir(item) {
    const lista = camadas(item);
    if (!lista.length) return true;
    if (lista.length > MAX_CAMADAS) throw Error(`${item.id}: no máximo ${MAX_CAMADAS} camadas.`);
    const vistos = new Set();
    for (const c of lista) {
      if (!ID.test(c?.id || '') || vistos.has(c.id)) throw Error(`${item.id}: camada sem id válido ou repetida (${c?.id}).`);
      vistos.add(c.id);
      if (!ARTE.test(c.arte || '')) throw Error(`${item.id}/${c.id}: a arte precisa estar em assets/house/camadas/<estampa>/<parte>.png.`);
      if (c.cor !== null && !HEX.test(c.cor || '')) throw Error(`${item.id}/${c.id}: cor inicial precisa ser #RRGGBB ou null.`);
      if (c.opcoes !== undefined && (!Array.isArray(c.opcoes) || !c.opcoes.length || !c.opcoes.every((h) => HEX.test(h)) || (c.cor && !c.opcoes.includes(c.cor))))
        throw Error(`${item.id}/${c.id}: opcoes precisa ser uma lista de #RRGGBB que inclua a cor inicial.`);
    }
    if (!coloriveis(item).length) throw Error(`${item.id}: nenhuma camada pode mudar de cor.`);
    return true;
  }

  // The colours to draw: one for each layer that takes a colour, from what was asked (a saved draft, the customer's
  // pick) when it is a valid colour allowed for that layer, else the layer's own starting colour. Unknown layers drop.
  function normalizar(item, pedidas) {
    const cores = {};
    for (const c of coloriveis(item)) {
      const pedida = typeof pedidas?.[c.id] === 'string' ? pedidas[c.id].toUpperCase() : '';
      cores[c.id] = HEX.test(pedida) && (!c.opcoes || c.opcoes.includes(pedida)) ? pedida : c.cor;
    }
    return cores;
  }

  // Whether the colours differ from the print as the brand made it (a changed print is no longer the house file).
  const mudou = (item, pedidas) => { const cores = normalizar(item, pedidas); return coloriveis(item).some((c) => cores[c.id] !== c.cor); };

  // Draws the print with these colours: each layer, bottom to top, painted in its colour (or as it is) on a canvas of
  // the print's size. Returns a PNG data URL at the size of the layer files, for the same path a house print takes
  // today (it replaces item.art). Browser only.
  async function compor(item, pedidas, carregar = carregarImagem) {
    conferir(item);
    const lista = camadas(item), cores = normalizar(item, pedidas);
    const imagens = await Promise.all(lista.map((c) => carregar(c.arte)));
    const largura = imagens[0].naturalWidth || imagens[0].width, altura = imagens[0].naturalHeight || imagens[0].height;
    const tela = document.createElement('canvas'), apoio = document.createElement('canvas');
    tela.width = apoio.width = largura; tela.height = apoio.height = altura;
    const ctx = tela.getContext('2d'), tinta = apoio.getContext('2d');
    lista.forEach((c, i) => {
      const img = imagens[i];
      if ((img.naturalWidth || img.width) !== largura || (img.naturalHeight || img.height) !== altura)
        throw Error(`${item.id}/${c.id}: a camada precisa ter o mesmo tamanho das outras (${largura} × ${altura}).`);
      if (!c.cor) { ctx.drawImage(img, 0, 0); return; }
      tinta.globalCompositeOperation = 'source-over';
      tinta.clearRect(0, 0, largura, altura);
      tinta.drawImage(img, 0, 0);
      tinta.globalCompositeOperation = 'source-in';
      tinta.fillStyle = cores[c.id];
      tinta.fillRect(0, 0, largura, altura);
      ctx.drawImage(apoio, 0, 0);
    });
    return tela.toDataURL('image/png');
  }

  function carregarImagem(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(Error('Não foi possível abrir uma parte da estampa. Tente novamente.'));
      img.src = src;
    });
  }

  globalThis.MerannoHouseColors = { camadas, coloriveis, conferir, normalizar, mudou, compor, MAX_CAMADAS };
  for (const item of globalThis.MerannoHousePrints || []) conferir(item);
})();
