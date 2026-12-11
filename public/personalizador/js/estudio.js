/* Estúdio (2026-12-10, direction chosen by the owners, after the Oura site): one page that scrolls.
   Only presentation: the house prints as circles, the caption under the tee and the bottom bar with the summary, the
   price the page already passes (data-preco) and the store's own button from meranno-compra.js, moved into the bar.
   No change to the AI, moderation, price, validation, production or purchase. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const S = window.MerannoStudio;
  if (!S) return;
  const price = Number(window.frameElement?.dataset.preco) || 215;
  const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // House prints: a white circle with the light preview of the art, the name under it. All load at once (6 small WebP).
  document.querySelectorAll('#car-track .slide[data-house-id]').forEach((slide) => {
    const id = slide.dataset.houseId, item = (window.MerannoHousePrints || []).find((p) => p.id === id);
    if (!item?.art) return;
    const circle = document.createElement('span'); circle.className = 'estudio-circulo'; circle.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy'; img.src = item.art.replace('assets/house/', 'assets/house/previas/').replace(/\.png$/, '.webp');
    circle.append(img); slide.prepend(circle);
  });

  const bar = $('#barra-compra');
  const buy = $('#comprar-peca');
  if (buy && bar) bar.append(buy);
  $('#barra-preco').textContent = money(price);

  function sync() {
    const edit = S.getEditState(), st = S.getState();
    const peca = $('#stage-fabric')?.textContent || '';
    const estampa = st.hasDesign ? (edit.design?.houseName || 'Sua estampa') : 'Sem estampa';
    const texto = [estampa, ...peca.split(' · ')].filter(Boolean).join(' · ');
    $('#stage-legenda').textContent = texto;
    $('#barra-resumo').textContent = texto;
    const casa = edit.design?.houseId || null;
    document.querySelectorAll('#car-track .slide[data-house-id]').forEach((s) => s.classList.toggle('is-on', s.dataset.houseId === casa));
  }
  document.addEventListener('meranno:change', sync);
  sync();
})();
