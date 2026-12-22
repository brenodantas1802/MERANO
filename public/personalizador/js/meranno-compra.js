/* MERANNO store: "Enviar para validação". Added by the site, not part of the programmer's delivery.
   Builds the production files with his MerannoProduction.build (300 DPI art, mockups, chest mark), sends them straight
   to Supabase Storage through one-time links from /api/estampa/envio and records the creation (/api/estampa/registrar).
   It does not go to the cart (owners, 2026-12-05): the team checks every print by hand within 24 to 48 hours, and an
   approved one is bought from Minha conta → Peças personalizadas.
   A house print only moved or resized on the tee is the exception (owners, 2026-12-06): "Adicionar ao carrinho". The
   server checks the art really is the house one, records it approved and it goes to the cart at once (the page around
   this frame adds it, personalizar-estampa/personalizador-frame.tsx). A word written over it makes it a creation of the
   customer's own, which the team validates. */
(() => {
  'use strict';
  const S = window.MerannoStudio, P = window.MerannoProduction, M = window.MERANNO;
  if (!S || !P || !M) return;
  const FIT_NAMES = { regular: 'Regular', oversized: 'Oversized', boxy: 'Boxy' };
  // The supplier's sizes, P to GG (owners, 2026-12-07: no PP, Remix doesn't make it).
  const SIZES = ['P', 'M', 'G', 'GG'];
  const MAX_UPLOAD = 25 * 1024 * 1024 - 64 * 1024; // the bucket's limit, with some room
  const price = Number(window.frameElement?.dataset.preco) || 215;
  const money = (value) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const $ = (selector, root = document) => root.querySelector(selector);
  // The house print as it came, on the back: only moved, resized or on another tee colour. Layers drop the house id.
  const houseOf = (design) => (design?.houseId && !design.manualLayers && design.placement === 'back' ? design.houseId : null);
  // "Retirar estampa" (Breno, 2026-12-14): the plain back, only the MERANNO mark on the front. Nothing of the customer's to
  // validate, so it goes to the cart like a house print, at the custom tee's price.
  const plainOf = (edit) => !!edit?.semEstampa && !edit.design;
  const el = (tag, attrs = {}, text) => { const node = document.createElement(tag); for (const [key, value] of Object.entries(attrs)) { if (key === 'class') node.className = value; else node.setAttribute(key, value); } if (text !== undefined) node.textContent = text; return node; };

  // ---------- dialog ----------
  const dialog = el('dialog', { class: 'connection-dialog compra-dialog', 'aria-labelledby': 'compra-title' });
  dialog.innerHTML = `<form method="dialog" id="compra-form">
    <h2 id="compra-title">Enviar para validação</h2>
    <p id="compra-resumo"></p>
    <fieldset class="compra-tamanhos"><legend>Tamanho</legend>${SIZES.map((size) => `<label><input type="radio" name="size" value="${size}" required><span>${size}</span></label>`).join('')}</fieldset>
    <p class="compra-nota" id="compra-nota"></p>
    <p id="compra-status" role="status" aria-live="polite"></p>
    <div class="compra-acoes"><button type="button" class="btn btn--ghost" id="compra-cancelar">Voltar</button><button type="submit" class="btn btn--solid" id="compra-confirmar">Enviar para validação</button></div>
  </form>
  <div id="compra-ok" class="compra-ok" hidden>
    <h2>Estampa enviada.</h2>
    <p>A equipe de supervisão da MERANNO vai verificar e validar a sua estampa em até 24 a 48 horas.</p>
    <p class="compra-nota">Quando ela for aprovada, aparece em Minha conta, em Peças personalizadas, pronta para comprar.</p>
    <div class="compra-acoes"><button type="button" class="btn btn--ghost compra-voltar">Continuar criando</button><a class="btn btn--solid" href="/conta#pecas" target="_top">Ver em Minha conta</a></div>
  </div>
  <div id="compra-entrar" class="compra-ok" hidden>
    <h2>Entre para continuar.</h2>
    <p>A peça fica guardada na sua conta, para a equipe validar e para você comprar.</p>
    <p class="compra-nota">A sua criação continua salva neste aparelho: depois de entrar, você volta para ela.</p>
    <div class="compra-acoes compra-acoes--entrar"><button type="button" class="btn btn--ghost compra-voltar">Voltar</button><a class="btn btn--ghost" href="/conta/criar?next=%2Fpersonalizar-estampa" target="_top">Criar conta</a><a class="btn btn--solid" href="/conta?next=%2Fpersonalizar-estampa" target="_top">Entrar</a></div>
  </div>
  <div id="compra-carrinho" class="compra-ok" hidden>
    <h2>Está no carrinho.</h2>
    <p>Sem validação: a peça vai para a confecção do jeito que está na prévia.</p>
    <p class="compra-nota">Ela também fica em Minha conta, em Peças personalizadas.</p>
    <div class="compra-acoes"><button type="button" class="btn btn--ghost compra-voltar">Continuar criando</button><a class="btn btn--solid" href="/carrinho" target="_top">Ver o carrinho</a></div>
  </div>`;
  document.body.append(dialog);
  // The feedback question (avisos.js) at the end, under the confirmation, in both endings (owners, 2026-12-07).
  // Owners, 2026-12-22: feedback is required at the end of every piece; the buttons open once it is sent, and a fresh
  // question comes each time (feedbackEm). Without the feedback script nothing is locked.
  let feedbackPendente = false;
  function feedbackEm(panel, momento) {
    if (!window.MerannoFeedback) return;
    panel.querySelector('.feedback')?.remove();
    const acoes = $('.compra-acoes', panel), box = window.MerannoFeedback.block(momento);
    acoes.after(box); acoes.hidden = true; feedbackPendente = true;
    box.addEventListener('meranno:feedback', () => { acoes.hidden = false; feedbackPendente = false; $('.compra-voltar', panel)?.focus(); }, { once: true });
  }
  dialog.addEventListener('cancel', (event) => { if (feedbackPendente) event.preventDefault(); });
  const form = $('#compra-form', dialog), status = $('#compra-status', dialog), confirm = $('#compra-confirmar', dialog), cancel = $('#compra-cancelar', dialog), done = $('#compra-ok', dialog), inCart = $('#compra-carrinho', dialog), login = $('#compra-entrar', dialog);
  // Anyone may create (2026-12-06); the piece is kept in an account, so sending or buying asks to sign in first. The
  // editor's own session check says whether there is one; the server checks again (401 below).
  async function signedIn() {
    try { const response = await fetch('/api/personalizador/creations/session', { cache: 'no-store', signal: AbortSignal.timeout(8000) }); return !!(await response.json()).authenticated; }
    catch { return true; }
  }
  dialog.querySelectorAll('.compra-voltar').forEach((button) => button.addEventListener('click', () => dialog.close()));
  const NOTES = {
    validation: 'Antes da compra, a equipe de supervisão da MERANNO confere cada estampa à mão. A resposta sai em até 24 a 48 horas. Aprovada, a peça vai para a confecção do jeito que está na prévia: posição, tamanho e cores (a cor impressa pode variar um pouco da tela).',
    plain: 'Sem estampa: costas lisas e a marca MERANNO na frente, sem validação. A peça vai para a confecção do jeito que está na prévia (a cor impressa pode variar um pouco da tela).',
    house: 'Estampa da casa: não precisa de validação. A peça vai para a confecção do jeito que está na prévia: posição, tamanho e cores (a cor impressa pode variar um pouco da tela).',
  };
  let house = null, plain = false;
  let working = false;
  cancel.addEventListener('click', () => { if (!working) dialog.close(); });
  dialog.addEventListener('cancel', (event) => { if (working) event.preventDefault(); });
  const say = (text, error = false) => { status.textContent = text; status.classList.toggle('is-error', error); };

  async function open() {
    const edit = S.getEditState();
    if (edit.busy) return S.toast('Aguarde a operação atual terminar.');
    plain = plainOf(edit); if (plain) house = null;
    if (!plain && (!edit.design?.aiImage || edit.design.manualHidden)) return S.toast('Crie ou escolha uma estampa antes de enviar.');
    const snap = await S.snapshot().catch(() => null);
    if (!snap) return S.toast('Não consegui ler a sua criação. Tente de novo.');
    if (plain) {
      $('#compra-title', dialog).textContent = 'Adicionar ao carrinho'; confirm.textContent = 'Adicionar ao carrinho';
      $('#compra-nota', dialog).textContent = NOTES.plain;
      $('#compra-resumo', dialog).textContent = `Camiseta ${FIT_NAMES[snap.fit]} ${M.colorById(snap.palette[0]).name.toLowerCase()}, costas sem estampa e ${{ logo: 'a logo', symbol: 'o símbolo' }[snap.brand.kind] || 'o nome'} MERANNO no peito.`;
      say(''); form.reset();
      const logged = await signedIn();
      form.hidden = !logged; done.hidden = true; inCart.hidden = true; login.hidden = logged;
      return dialog.showModal();
    }
    const fabric = M.colorById(snap.palette[0]);
    const where = { back: 'estampa nas costas', front: 'estampa na frente', both: 'estampa na frente e nas costas' }[snap.design.placement] || 'estampa nas costas';
    house = houseOf(snap.design);
    const label = house ? 'Adicionar ao carrinho' : 'Enviar para validação';
    $('#compra-title', dialog).textContent = label; confirm.textContent = label;
    $('#compra-nota', dialog).textContent = house ? NOTES.house : NOTES.validation;
    $('#compra-resumo', dialog).textContent = `Camiseta ${FIT_NAMES[snap.fit]} ${fabric.name.toLowerCase()}, ${house ? `${snap.design.houseName} nas costas` : where}${snap.brandVisible ? ` e ${{ logo: 'a logo', symbol: 'o símbolo' }[snap.brand.kind] || 'o nome'} MERANNO no peito` : ''}.`;
    say('');
    form.reset();
    const logged = await signedIn();
    form.hidden = !logged; done.hidden = true; inCart.hidden = true; login.hidden = logged;
    dialog.showModal();
  }

  // ---------- helpers ----------
  const loadImage = async (src) => { const image = new Image(); image.src = src; await image.decode(); return image; };
  // The cart keeps a small copy of the back mockup, as Minha conta does (360 px).
  async function thumbnail(bytes) {
    try {
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }));
      const scale = Math.min(1, 360 / Math.max(bitmap.width, bitmap.height)), canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      return canvas.toDataURL('image/jpeg', 0.82);
    } catch { return ''; }
  }
  async function api(path, body) {
    let response;
    try { response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) }); }
    catch { throw Error('Sem conexão com a loja. Confira a internet e tente de novo.'); }
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) throw Object.assign(Error(data.error || 'Entre na sua conta para continuar.'), { login: true });
    if (!response.ok) throw Error(data.error || 'Não deu certo agora. Tente de novo.');
    return data;
  }
  async function upload(url, bytes, type) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(url, { method: 'PUT', headers: { 'Content-Type': type, 'x-upsert': 'false' }, body: new Blob([bytes], { type }), signal: AbortSignal.timeout(120000) });
        if (response.ok) return;
      } catch { /* try once more */ }
    }
    throw Error('A arte não subiu. Confira a internet e tente de novo.');
  }

  // ---------- the plain back ----------
  async function sendPlain(size) {
    const snap = await S.snapshot();
    const fabric = M.colorById(snap.palette[0]);
    say('Preparando os arquivos da sua peça…');
    const pack = await P.buildPlain({ fit: snap.fit, fabric: fabric.hex, brand: snap.brand });
    const file = (name) => pack.files.find((item) => item.name === name)?.data;
    const front = file('mockup-frente-referencia.jpg'), back = file('mockup-costas-referencia.jpg'), mark = file('marca-frente-meranno.png');
    if (!front || !back || !mark) throw Error('Não consegui preparar os arquivos. Tente de novo.');
    say('Enviando…');
    const { envios } = await api('/api/estampa/envio', { tipos: ['png', 'jpg', 'jpg'] });
    await Promise.all([upload(envios[0].url, mark, 'image/png'), upload(envios[1].url, front, 'image/jpeg'), upload(envios[2].url, back, 'image/jpeg')]);
    say('Conferindo…');
    const b = pack.meta.brand, layout = { ...(b.layout || {}), widthCM: b.widthCM, heightCM: b.heightCM };
    const result = await api('/api/estampa/registrar', {
      arte: envios[0].caminho,
      arquivos: { mockupFrente: envios[1].caminho, mockupCostas: envios[2].caminho, marca: envios[0].caminho },
      tamanho: size,
      prompt: '',
      painel: { fit: snap.fit, fitName: FIT_NAMES[snap.fit], fabric: fabric.hex, fabricName: fabric.name, paleta: snap.palette.map((id) => M.colorById(id).hex), fonte: snap.font, marca: true, tipoMarca: snap.brand.kind, marcaDescricao: M.brandLabel(snap.brand), marcaCor: M.brandColor(snap.brand, fabric.hex), ...(snap.brand.kind === 'wordmark' ? { marcaFonte: M.brandFont(snap.brand.font).name } : {}), posicao: 'none' },
      producao: { id: pack.meta.id, arteCm: { largura: +b.widthCM.toFixed(2), altura: +b.heightCM.toFixed(2) }, artePx: { largura: b.width, altura: b.height }, arteOriginal: false, marcaCm: b.widthCM, layouts: { brand: layout }, layout: null, areaTopoCm: M.AREA_TOPO, referenciaCostas: 'costura' },
    });
    if (!result.aprovada) return false;
    window.parent.postMessage({ tipo: 'meranno:carrinho', criacaoId: result.id, tamanho: size, modelagem: FIT_NAMES[snap.fit], cor: fabric.name, imagem: await thumbnail(front) }, location.origin);
    return true;
  }

  // ---------- sending for validation ----------
  async function send(size) {
    if (plain) return sendPlain(size);
    await S.preparePrint();
    const snap = await S.snapshot();
    const design = snap.design;
    if (!design?.aiImage) throw Error('Crie ou escolha uma estampa antes de enviar.');
    const fabric = M.colorById(snap.palette[0]);
    const prepared = await P.prepareArt(await loadImage(design.aiImage));
    // Same width the programmer's production dialog starts with.
    const widthCM = design.layout?.widthCM ?? Math.min(28, 45 * prepared.width / prepared.height, prepared.width / 300 * 2.54);
    say('Preparando os arquivos da sua peça…');
    const pack = await P.build({ design, brandVisible: snap.brandVisible, brand: snap.brand, fit: snap.fit, fitName: FIT_NAMES[snap.fit], fabric: fabric.hex, fabricName: fabric.name },
      { size, quantity: 1, widthCM: Math.max(1, Math.floor(widthCM * 100) / 100), brandWidthCM: snap.brand.layout.widthCM, notes: '' }, prepared);
    const file = (name) => pack.files.find((item) => item.name === name)?.data;
    let art = file('estampa-costas.png') || file('estampa-frente.png');
    const front = file('mockup-frente-referencia.jpg'), back = file('mockup-costas-referencia.jpg'), mark = file('marca-frente-meranno.png');
    if (!art || !front || !back) throw Error('Não consegui preparar os arquivos. Tente de novo.');
    // A very large print at 300 DPI can pass the storage limit: then the art goes at its own resolution and the
    // order sheet keeps the size in cm, for the print shop to scale.
    let original = false;
    if (art.length > MAX_UPLOAD) { art = Uint8Array.from(atob(prepared.image.src.split(',')[1]), (c) => c.charCodeAt(0)); original = true; }
    if (art.length > MAX_UPLOAD) throw Error('A arte é grande demais para enviar. Gere uma versão mais simples ou menor.');

    say('Enviando a arte…');
    const extraFront=design.placement==='both'?file('estampa-frente.png'):null;
    const types = ['png', 'jpg', 'jpg', ...(mark ? ['png'] : []), ...(extraFront?['png']:[])];
    const { envios } = await api('/api/estampa/envio', { tipos: types });
    await Promise.all([upload(envios[0].url, art, 'image/png'), upload(envios[1].url, front, 'image/jpeg'), upload(envios[2].url, back, 'image/jpeg'), ...(mark ? [upload(envios[3].url, mark, 'image/png')] : []),...(extraFront?[upload(envios[mark?4:3].url,extraFront,'image/png')]:[])]);

    say(house ? 'Conferindo a estampa…' : 'Verificando o conteúdo e enviando para a equipe…');
    const meta = pack.meta;
    const result = await api('/api/estampa/registrar', {
      ...(house ? { casa: house, ...(design.houseColors ? { coresCasa: design.houseColors } : {}) } : {}),
      arte: envios[0].caminho,
      arquivos: { mockupFrente: envios[1].caminho, mockupCostas: envios[2].caminho, ...(mark ? { marca: envios[3].caminho } : {}),...(extraFront?{arteFrente:envios[mark?4:3].caminho}:{}) },
      tamanho: size,
      prompt: String(design.prompt || '').slice(0, 6000),
      painel: { fit: snap.fit, fitName: FIT_NAMES[snap.fit], fabric: fabric.hex, fabricName: fabric.name, paleta: snap.palette.map((id) => M.colorById(id).hex), fonte: snap.font, marca: snap.brandVisible, tipoMarca:snap.brand.kind, marcaDescricao:M.brandLabel(snap.brand), marcaCor:M.brandColor(snap.brand, fabric.hex), ...(snap.brand.kind==='wordmark' ? { marcaFonte:M.brandFont(snap.brand.font).name } : {}), posicao: design.houseId ? 'back' : design.placement || 'back', ...(design.houseName ? { colecao: String(design.houseName).slice(0, 100) } : {}) },
      producao: { id: meta.id, arteCm: { largura: +meta.art.widthCM.toFixed(2), altura: +meta.art.heightCM.toFixed(2) }, artePx: { largura: meta.art.width, altura: meta.art.height }, arteOriginal: original, marcaCm: snap.brandVisible ? meta.brand.widthCM : null, layouts:{...meta.applications,...(meta.brand?{brand:meta.brand.layout}:{})}, layout: meta.printLayout ? { offsetXCM: meta.printLayout.offsetXCM, offsetYCM: meta.printLayout.offsetYCM } : null, areaTopoCm: M.AREA_TOPO, referenciaCostas: 'costura' },
    });
    if (!result.aprovada) return false;
    // Approved already: the page around this frame puts it in the cart and opens it.
    window.parent.postMessage({ tipo: 'meranno:carrinho', criacaoId: result.id, tamanho: size, modelagem: FIT_NAMES[snap.fit], cor: fabric.name, imagem: await thumbnail(back) }, location.origin);
    return true;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (working) return;
    const size = new FormData(form).get('size');
    if (!SIZES.includes(size)) return say('Escolha o tamanho.', true);
    working = true; confirm.disabled = true; cancel.disabled = true; form.querySelectorAll('input').forEach((input) => { input.disabled = true; });
    try {
      const added = await send(size);
      say('');
      form.hidden = true;
      // A house print the server didn't recognise as one went to the team instead, like any other.
      const panel = added ? inCart : done;
      window.MerannoUso?.('enviou', added ? 'carrinho' : 'validacao');
      panel.hidden = false;
      feedbackEm(panel, added ? 'carrinho' : 'validacao');
      if (!feedbackPendente) $('.compra-voltar', panel).focus();
    } catch (error) {
      if (error?.login) { say(''); form.hidden = true; login.hidden = false; return; }
      say(error?.message || 'Não deu certo agora. Tente de novo.', true);
    } finally {
      working = false; confirm.disabled = false; cancel.disabled = false; form.querySelectorAll('input').forEach((input) => { input.disabled = false; });
    }
  });

  // ---------- buttons ----------
  // In the toolbar, always; and in the chat, in place of "Baixar para produção" (the production pack is for the
  // store, it goes to the owners' panel with the order).
  const bar = $('.creation-actions');
  const main = el('button', { type: 'button', id: 'comprar-peca', class: 'comprar-peca' }, 'Enviar para validação');
  main.addEventListener('click', open);
  bar?.append(main);
  const sync = () => {
    const edit = S.getEditState(), label = houseOf(edit.design) || plainOf(edit) ? 'Adicionar ao carrinho' : 'Enviar para validação';
    main.disabled = !edit.design?.aiImage && !plainOf(edit);
    for (const button of [main, ...document.querySelectorAll('.art-comprar')]) if (button.textContent !== label) button.textContent = label;
  };
  document.addEventListener('meranno:change', sync);
  sync();
  setInterval(sync, 1500);

  function swap(download) {
    if (download.dataset.compra) return;
    download.dataset.compra = '1';
    download.hidden = true;
    document.querySelectorAll('.art-comprar').forEach((old) => old.remove());
    const button = el('button', { type: 'button', class: 'art-comprar btn btn--solid' }, 'Enviar para validação');
    button.addEventListener('click', open);
    download.before(button);
    sync();
  }
  document.querySelectorAll('.art-download').forEach(swap);
  new MutationObserver((changes) => { for (const change of changes) for (const node of change.addedNodes) { if (!(node instanceof Element)) continue; if (node.matches('.art-download')) swap(node); node.querySelectorAll?.('.art-download').forEach(swap); } })
    .observe(document.body, { childList: true, subtree: true });
})();
