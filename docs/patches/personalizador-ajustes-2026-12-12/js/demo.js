/* MERANNO store: the owners' test mode (2026-12-11, src/lib/modo-demo.ts). Only with ?demo=1, which the page adds when
   NEXT_PUBLIC_MODO_DEMO=1. Loaded before every script that talks to the server, it answers their calls here:
   - the AI (chat, art, the content check of Montar à mão), sending for validation, orders and payments: refused ("Versão de teste"), nothing leaves the device;
   - Salvar estampa / Minhas estampas: kept in this browser only (IndexedDB), never in the account;
   - the final button: an order summary instead of the buy dialog.
   The server refuses the same calls on its own (src/proxy.ts), so this is the friendly side, not the lock. */
(() => {
  'use strict';
  if (new URLSearchParams(window.location.search).get('demo') !== '1') return;
  const fetchReal = window.fetch;
  const AVISO = 'Versão de teste: nada é gravado, cobrado ou enviado.';
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

  // ---------- the device's own shelf ----------
  const memoria = new Map();
  const banco = typeof indexedDB === 'undefined' ? null : new Promise((resolve) => {
    try { const r = indexedDB.open('meranno-demo', 1); r.onupgradeneeded = () => r.result.createObjectStore('itens'); r.onsuccess = () => resolve(r.result); r.onerror = () => resolve(null); } catch { resolve(null); }
  });
  async function guardar(chave, valor) {
    const db = banco && await banco; if (!db) { if (valor === undefined) memoria.delete(chave); else memoria.set(chave, valor); return; }
    await new Promise((ok, falha) => { const tx = db.transaction('itens', 'readwrite'), loja = tx.objectStore('itens'); if (valor === undefined) loja.delete(chave); else loja.put(valor, chave); tx.oncomplete = ok; tx.onerror = () => falha(tx.error); });
  }
  async function pegar(chave) {
    const db = banco && await banco; if (!db) return memoria.get(chave);
    return new Promise((ok) => { const r = db.transaction('itens').objectStore('itens').get(chave); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); });
  }

  // ---------- Salvar estampa / Minhas estampas, on this device ----------
  async function estampas(caminho, metodo, corpo) {
    const lista = (await pegar('lista')) || [];
    if (caminho === '/session') return json({ authenticated: true, storageReady: true, scope: 'demo' });
    if (caminho === '/envio' && metodo === 'POST') return json({ url: 'demo:envio/' + corpo.id });
    if ((caminho === '' || caminho.startsWith('?')) && metodo === 'GET') return json({ creations: lista, nextCursor: null });
    if (caminho === '' && metodo === 'POST') {
      const snapshot = await pegar('arquivo/' + corpo.id); if (!snapshot) return json({ error: 'A estampa não foi enviada. Tente de novo.' }, 400);
      const item = { id: corpo.id, title: String(corpo.title || 'Minha estampa').slice(0, 80), cover: corpo.cover || null, createdAt: new Date().toISOString(), summary: { fit: snapshot.fit, fabric: snapshot.palette?.[0] } };
      await guardar('lista', [item, ...lista.filter((i) => i.id !== item.id)]);
      return json({ creation: item });
    }
    const id = decodeURIComponent(caminho.slice(1)), item = lista.find((i) => i.id === id);
    if (metodo === 'DELETE') { await guardar('lista', lista.filter((i) => i.id !== id)); await guardar('arquivo/' + id, undefined); return json({ ok: true }); }
    if (metodo === 'GET' && item) return json({ creation: { ...item, url: 'demo:arquivo/' + id } });
    return json({ error: 'Estampa não encontrada.' }, 404);
  }

  window.fetch = async function (entrada, init = {}) {
    const url = typeof entrada === 'string' ? entrada : entrada?.url || String(entrada);
    const metodo = String(init.method || entrada?.method || 'GET').toUpperCase();
    if (url.startsWith('demo:envio/')) { const texto = typeof init.body === 'string' ? init.body : await init.body.text(); await guardar('arquivo/' + url.slice(11), JSON.parse(texto)); return json({ ok: true }); }
    if (url.startsWith('demo:arquivo/')) { const s = await pegar('arquivo/' + url.slice(13)); return s ? json(s) : json({ error: 'Estampa não encontrada.' }, 404); }
    let caminho; try { caminho = new URL(url, 'http://local/').pathname + new URL(url, 'http://local/').search; } catch { return fetchReal.call(this, entrada, init); }
    if (!caminho.startsWith('/api/')) return fetchReal.call(this, entrada, init);
    // The chat field works; the AI answers that it is off here (and never asks for a key).
    if (caminho === '/api/personalizador/config') return json({ configured: true });
    if (caminho === '/api/personalizador/feedback') return json({ ok: true });
    // Montar à mão checks each text and image with the AI before it goes on the tee; here nothing is produced or sent,
    // so it passes on the device and the AI is not called.
    if (caminho === '/api/personalizador/moderate') return json({ ok: true, policy: { demo: true } });
    if (caminho.startsWith('/api/personalizador/creations')) {
      let corpo = {}; try { corpo = init.body ? JSON.parse(init.body) : {}; } catch { /* no body */ }
      return estampas(caminho.slice('/api/personalizador/creations'.length), metodo, corpo);
    }
    const ia = caminho.startsWith('/api/personalizador/');
    return json({ error: ia ? 'Versão de teste: a IA fica desligada. Use as estampas da casa ou monte à mão.' : AVISO }, 403);
  };

  // ---------- the final button: the order summary ----------
  const texto = (seletor) => (document.querySelector(seletor)?.textContent || '').trim();
  function resumo(botao) {
    const camadas = [...document.querySelectorAll('#house-colors .house-colors__name')].map((n) => n.textContent.trim());
    const linhas = [
      ['Estampa', texto('#es-ctx')],
      ['Cores da estampa', camadas.join(' · ') || 'Originais'],
      ['Cor da camiseta', texto('#es-cor')],
      ['Modelagem', texto('#es-fit')],
      ['Tamanho', texto('#es-tam')],
      ['Marca na frente', texto('#es-marca-resumo')],
    ].filter(([, v]) => v);
    let caixa = document.querySelector('.es-demo-resumo');
    if (!caixa) { caixa = document.createElement('dialog'); caixa.className = 'creations-dialog es-demo-resumo'; caixa.setAttribute('aria-labelledby', 'es-demo-titulo'); document.body.append(caixa); caixa.addEventListener('click', (e) => { if (e.target === caixa) caixa.close(); }); }
    caixa.replaceChildren();
    const h = document.createElement('h2'); h.id = 'es-demo-titulo'; h.textContent = 'Resumo do pedido';
    const dl = document.createElement('dl');
    for (const [k, v] of linhas) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); }
    const nota = document.createElement('p'); nota.className = 'es-demo-nota'; nota.textContent = 'Versão de teste · nada é cobrado. Nenhum pedido foi criado e nada foi enviado.';
    const fechar = document.createElement('button'); fechar.type = 'button'; fechar.className = 'btn btn--solid'; fechar.textContent = 'Continuar criando'; fechar.onclick = () => caixa.close();
    caixa.append(h, dl, nota, fechar);
    caixa.showModal(); fechar.focus();
  }
  document.addEventListener('click', (evento) => {
    // The panel's button and the one the chat shows under a finished art (js/meranno-compra.js).
    const botao = evento.target?.closest?.('#comprar-peca, .art-comprar');
    if (!botao) return;
    evento.preventDefault(); evento.stopImmediatePropagation();
    if (!botao.disabled) resumo(document.querySelector('#comprar-peca') || botao);
  }, true);
  document.documentElement.dataset.demo = '1';
  window.MerannoDemo = { ativo: true };
})();
