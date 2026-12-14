/* Under the house prints: a row of colours for each part of the applied house print that can change (house-colors.js;
   owners, 2026-12-07: "na drink vodka, a gente consiga mudar especificamente um e mudar especificamente o outro").
   The original colour comes first, then the brand's 10. Shown only for a house print with such parts. */
(() => {
  'use strict';
  const S = window.MerannoStudio, C = window.MerannoHouseColors, box = document.getElementById('house-colors');
  if (!S || !C || !box) return;
  const nomes = Object.fromEntries((window.MERANNO?.BRAND_COLORS || []).filter((c) => c.hex).map((c) => [c.hex, c.name]));
  let desenhado = '';
  function render() {
    const estado = S.getEditState(), d = estado.design;
    const item = d?.houseId && !d.manualLayers && (window.MerannoHousePrints || []).find((p) => p.id === d.houseId);
    const partes = item ? C.coloriveis(item) : [];
    box.hidden = !partes.length;
    if (!partes.length) { box.replaceChildren(); desenhado = ''; return; }
    const cores = C.normalizar(item, d.houseColors), chave = item.id + JSON.stringify(cores) + estado.busy;
    if (chave === desenhado) return;
    desenhado = chave;
    const titulo = document.createElement('p');
    titulo.className = 'house-colors__title';
    titulo.textContent = 'Cores da estampa';
    const linhas = partes.map((parte) => {
      const linha = document.createElement('div');
      linha.className = 'house-colors__row';
      linha.setAttribute('role', 'radiogroup');
      linha.setAttribute('aria-label', parte.nome);
      // A layer may name its own colours (Vodka & Friends: the names of its PDF).
      const nome = (hex) => (hex === parte.cor ? 'Original' : parte.nomes?.[hex] || nomes[hex] || hex);
      const rotulo = document.createElement('span');
      rotulo.className = 'house-colors__name';
      rotulo.textContent = `${parte.nome} · ${nome(cores[parte.id])}`;
      const amostras = (parte.opcoes || [parte.cor]).map((hex) => {
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'house-colors__swatch';
        botao.style.background = hex;
        botao.setAttribute('role', 'radio');
        botao.setAttribute('aria-checked', String(cores[parte.id] === hex));
        botao.setAttribute('aria-label', `${parte.nome}: ${nome(hex)}`);
        botao.title = nome(hex);
        botao.disabled = estado.busy;
        botao.onclick = () => S.setHouseColors({ ...cores, [parte.id]: hex });
        return botao;
      });
      const fileira = document.createElement('div');
      fileira.className = 'house-colors__swatches';
      fileira.append(...amostras);
      linha.append(rotulo, fileira);
      return linha;
    });
    box.replaceChildren(titulo, ...linhas);
  }
  document.addEventListener('meranno:change', render);
  render();
})();
