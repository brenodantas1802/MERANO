/* Estúdio + painel (2026-12-10, approved by the owners; prototype v1b). Only layout: the editor's own pieces (house
   prints, Costas/Frente, the tee, the chat, the fit, colours, front mark, references, manual layers and the store's buy
   button) are moved into the new frame; their listeners go with them. The size picked here is pre-selected in the
   buy dialog (meranno-compra.js), which still asks for it. No change to the AI, moderation, price, validation,
   production or purchase. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const S = window.MerannoStudio, M = window.MERANNO;
  if (!S || !M) return;
  const price = Number(window.frameElement?.dataset.preco) || 215;
  const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 });
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const move = (node, into) => { if (node && into) into.append(node); return node; };
  const unfold = (node) => { node?.classList.remove('fechada'); node?.querySelectorAll(':scope > .dobra-cab .dobra, :scope > legend .dobra').forEach((b) => b.remove()); };

  // ---------- left card ----------
  const casa = $('#es-casa'), track = $('#car-track');
  move(track, casa);
  track.querySelectorAll('.slide[data-house-id]').forEach((slide) => {
    const item = (window.MerannoHousePrints || []).find((p) => p.id === slide.dataset.houseId);
    if (!item?.art) return;
    const c = el('span', 'es-circulo'); c.setAttribute('aria-hidden', 'true');
    const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.src = item.art.replace('assets/house/', 'assets/house/previas/').replace(/\.png$/, '.webp');
    c.append(img); slide.prepend(c);
  });
  const bar = $('#es-bar');
  bar.prepend($('.side-switch'));
  // "Retirar estampa" (Breno, 2026-12-14): takes the print off the back at once and keeps everything else (colour, fit,
  // size, the front mark). The plain back can be bought as it is (meranno-compra.js); ↶ brings the print back.
  const retirar = el('button', 'es-retirar', 'Retirar estampa'); retirar.type = 'button'; retirar.id = 'retirar-estampa';
  retirar.addEventListener('click', () => { if (S.semEstampa()) { document.querySelector('button[data-side=back]')?.click(); S.toast('Estampa retirada: costas lisas. A marca MERANNO continua na frente. ↶ traz a estampa de volta.'); } });
  bar.append(retirar);
  // ↶ belongs to "Montar à mão"; right after "Retirar estampa" it undoes that instead.
  $('#editor-undo')?.addEventListener('click', (e) => { const ed = S.getEditState(); if (ed.semEstampa && ed.canUndo) { e.stopImmediatePropagation(); S.undoDelete(); } }, true);
  const floor = $('#es-floor');
  floor.append(el('small', 'es-legenda'));
  move($('#viewer-back'), floor); move($('#viewer-front'), floor);
  const ia = $('#es-ia');
  move($('.chat'), ia);
  // The image button inside the field, the send button says "Criar".
  const form = $('#chat-form'), send = $('.send-btn');
  const img = el('button', 'es-img', '<span class="es-mais" aria-hidden="true">＋</span><span class="es-tx">Adicionar imagem</span>');
  img.type = 'button'; img.setAttribute('aria-label', 'Adicionar imagem');
  // The send button is disabled while the field is empty, so it can't gate this one (bug of 2026-12-14).
  // Two uses (Breno, 2026-12-14): print this exact image (goes through the same human review) or inspire the AI.
  const menu = el('div', 'es-img-menu'); menu.hidden = true;
  const opc = (titulo, sub, fn) => { const b = el('button', 'es-img-op', '<b>' + titulo + '</b><span>' + sub + '</span>'); b.type = 'button'; b.addEventListener('click', () => { menu.hidden = true; fn(); }); menu.append(b); };
  opc('Estampar esta imagem', 'A sua foto ou arte vai para a camiseta como está', () => { $('#manual-image').dataset.substituir = '1'; $('#manual-image').click(); });
  opc('Usar como referência', 'A IA cria uma estampa inspirada nela', () => { if (!$('#chat-attach-reference')?.disabled) $('#refs-input').click(); });
  img.addEventListener('click', () => { menu.hidden = !menu.hidden; });
  document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target) && !img.contains(e.target)) menu.hidden = true; });
  form.insertBefore(img, send);
  // Images added here showed only in the closed "Referências" section, so it looked like nothing happened (2026-12-14):
  // mirror them under the field, with a link that opens that section.
  const anexos = el('div', 'es-anexos'); anexos.hidden = true; form.after(anexos); form.after(menu);
  const espelhar = () => {
    const fotos = [...document.querySelectorAll('#refs img')];
    anexos.hidden = !fotos.length;
    anexos.replaceChildren(...fotos.map(f => { const i = document.createElement('img'); i.src = f.src; i.alt = ''; return i; }));
    const b = el('button', 'es-anexos-ver', (fotos.length === 1 ? '1 imagem adicionada' : fotos.length + ' imagens adicionadas') + ' · ver e ajustar');
    b.type = 'button';
    b.addEventListener('click', () => { const d = document.getElementById('refs-section')?.closest('details'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
    anexos.append(b);
  };
  const refsBox = document.getElementById('refs');
  if (refsBox) new MutationObserver(espelhar).observe(refsBox, { childList: true, subtree: true });
  send.innerHTML = 'Criar'; send.classList.add('es-criar');

  // ---------- the dark panel ----------
  const panel = $('#es-panel');
  const head = el('div', 'es-head', '<div class="es-tag">Sua peça</div><p class="es-ctx" id="es-ctx"></p>');
  const cor = el('div', 'es-bloco', '<div class="es-row">Cor da camiseta <b id="es-cor"></b></div>');
  move($('#fabric-colors'), cor);
  const fit = el('div', 'es-bloco', '<div class="es-row">Modelagem <b id="es-fit"></b></div>');
  move($('#fits'), fit);
  const SIZES = ['P', 'M', 'G', 'GG'];
  let size = 'M';
  const tam = el('div', 'es-bloco', '<div class="es-row">Tamanho <b id="es-tam"></b></div>');
  const sizes = el('div', 'es-g4'); sizes.setAttribute('role', 'radiogroup'); sizes.setAttribute('aria-label', 'Tamanho');
  for (const s of SIZES) { const b = el('button', 'es-opt', s); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.size = s; b.addEventListener('click', () => { size = s; paint(); }); sizes.append(b); }
  tam.append(sizes);
  const camadas = el('details', 'es-det es-camadas'); camadas.open = true;
  camadas.innerHTML = '<summary>Cores da estampa</summary>';
  const camadasBox = el('div'); move($('#house-colors'), camadasBox); camadas.append(camadasBox);
  const marca = el('details', 'es-det es-det--ouro'); marca.id = 'es-marca';
  marca.innerHTML = '<summary>Marca na frente <b id="es-marca-resumo"></b></summary>';
  const marcaBox = el('div'); const brand = $('#brand-choice'); unfold(brand); move(brand, marcaBox); marca.append(marcaBox);
  const extra = (title, node) => { const d = el('details', 'es-det es-det--ouro'); d.innerHTML = `<summary>${title}</summary>`; const box = el('div'); unfold(node); move(node, box); d.append(box); return d; };
  const fonte = extra('Fonte da escrita', $('#font-options'));
  const refs = extra('Referências', $('#refs-section'));
  const manual = extra('Montar à mão', $('#manual-tools'));
  const buy = $('#comprar-peca');
  // Owners, 2026-12-12: the price shows only in the cart, not in the personalizer.
  const note = el('p', 'es-note');
  const links = el('div', 'es-links');
  for (const id of ['save-creation', 'my-creations', 'new-creation', 'prefs-reset']) move(document.getElementById(id), links);
  panel.append(head, cor, fit, tam, camadas, marca, fonte, refs, manual, buy, note, links);

  // Going to the front shows the mark's choices.
  document.querySelectorAll('.side-switch [data-side]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.side === 'front') marca.open = true; }));

  // The size picked here is ticked in the buy dialog (it still asks, and the customer can change it there).
  new MutationObserver(() => {
    const d = $('.compra-dialog');
    if (d?.open) { const r = d.querySelector(`input[name=size][value="${size}"]`); if (r && !d.querySelector('input[name=size]:checked')) r.checked = true; }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  function paint() {
    const edit = S.getEditState(), st = S.getState(), d = edit.design;
    const house = d?.houseId && !d.manualLayers && d.placement === 'back';
    const peca = ($('#stage-fabric')?.textContent || '').split(' · ');
    retirar.hidden = !d; retirar.disabled = !!edit.busy;
    if (edit.semEstampa && edit.canUndo && $('#editor-undo')) $('#editor-undo').disabled = false;
    $('#es-ctx').textContent = edit.semEstampa ? 'Sem estampa · costas lisas, marca MERANNO na frente' : !st.hasDesign ? 'Escolha uma estampa ou crie com IA' : house ? `${d.houseName} · estampa da casa` : 'Criação sua · a equipe aprova em até 48 h';
    $('#es-fit').textContent = peca[0] || '';
    $('#es-cor').textContent = peca[1] || '';
    $('#es-tam').textContent = size;
    sizes.querySelectorAll('.es-opt').forEach((b) => { const on = b.dataset.size === size; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    $('.es-legenda').textContent = `${peca[1] || ''} · ${document.body.dataset.editorSide === 'front' ? 'Frente' : 'Costas'}`;
    camadas.hidden = $('#house-colors').hidden || !$('#house-colors').childElementCount;
    $('#es-marca-resumo').textContent = M.brandLabel(edit.brand).split(' · ').slice(0, 2).join(' · ');
    note.textContent = (house || edit.semEstampa ? (house ? 'Estampa da casa' : 'Sem estampa') + ': vai direto ao carrinho.' : 'A equipe aprova a estampa em até 48 h antes de produzir.') + ' Postagem em até 9 dias úteis.';
    track.querySelectorAll('.slide[data-house-id]').forEach((s) => s.classList.toggle('on', !!house && s.dataset.houseId === d.houseId));
  }
  document.addEventListener('meranno:change', paint);
  document.addEventListener('click', () => setTimeout(paint, 0));
  paint();
  // The site's light or dark theme (html[data-tema] on the page around this frame, lib/tema).
  try {
    const top = window.parent.document.documentElement, copy = () => { if (top.dataset.tema) document.documentElement.dataset.tema = top.dataset.tema; else delete document.documentElement.dataset.tema; };
    copy(); new MutationObserver(copy).observe(top, { attributes: true, attributeFilter: ['data-tema'] });
  } catch { /* another origin: keep light */ }
  document.body.classList.add('es-pronto');
})();
