/* MERANNO store: two small pop-ups (owners, 2026-12-07).
   1. On a phone, once per visit: the Personalizador is still being developed; for the best experience, a computer.
   2. At the end (the piece went to the cart or to validation): would you like to give feedback? A note from 1 to 5 and
      a few words, sent to /api/personalizador/feedback (table feedback_personalizador in Supabase). The question sits
      in the same pop-up that confirms the piece (meranno-compra.js calls MerannoFeedback.block). */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const phone = () => matchMedia('(max-width: 820px) and (pointer: coarse)').matches;

  // ---------- 1. Aviso no celular ----------
  const SEEN = 'meranno:aviso-celular';
  // A quiet line under the tee instead of a pop-up (2026-12-10: the store, not an app).
  function phoneNotice() {
    try { if (sessionStorage.getItem(SEEN)) return; } catch {}
    if (!phone()) return;
    const anchor = $('.side-switch'); if (!anchor) return;
    const line = document.createElement('p');
    line.className = 'dica-celular';
    line.innerHTML = 'No computador fica mais fácil ajustar cada detalhe. <button type="button" aria-label="Fechar dica">×</button>';
    anchor.after(line);
    $('button', line).addEventListener('click', () => { try { sessionStorage.setItem(SEEN, '1'); } catch {} line.remove(); });
  }

  // ---------- 2. Feedback ao fim ----------
  const LABELS = ['Muito ruim', 'Ruim', 'Regular', 'Boa', 'Ótima'];
  let sequence = 0;
  function block(momento) {
    const id = 'feedback-' + (++sequence);
    const box = document.createElement('section');
    box.className = 'feedback';
    box.setAttribute('aria-labelledby', id + '-titulo');
    box.innerHTML = `<h3 id="${id}-titulo">Você gostaria de dar um feedback?</h3>
      <p class="feedback-sub">Isso nos ajuda a melhorar a sua experiência e o Personalizador.</p>
      <fieldset class="feedback-notas"><legend>Como foi criar a sua peça?</legend>
        ${LABELS.map((label, i) => `<label title="${label}"><input type="radio" name="${id}-nota" value="${i + 1}"><span aria-hidden="true">★</span><b class="vh">${i + 1} de 5, ${label}</b></label>`).join('')}
      </fieldset>
      <p class="feedback-nome" aria-live="polite"></p>
      <label class="feedback-texto"><span>O que podemos melhorar? (opcional)</span><textarea rows="3" maxlength="1000" placeholder="Conte o que achou, o que foi difícil ou o que sentiu falta."></textarea></label>
      <p class="feedback-status" role="status" aria-live="polite"></p>
      <div class="compra-acoes"><button type="button" class="btn btn--solid feedback-enviar">Enviar feedback</button></div>`;
    const stars = [...box.querySelectorAll('input[type=radio]')], name = $('.feedback-nome', box), status = $('.feedback-status', box), send = $('.feedback-enviar', box), text = $('textarea', box);
    const paint = () => { const n = Number(stars.find((s) => s.checked)?.value || 0); stars.forEach((s, i) => s.parentElement.classList.toggle('is-on', i < n)); name.textContent = n ? LABELS[n - 1] : ''; };
    stars.forEach((s) => s.addEventListener('change', () => { paint(); if (status.classList.contains('is-error')) { status.textContent = ''; status.classList.remove('is-error'); } }));
    send.addEventListener('click', async () => {
      const nota = Number(stars.find((s) => s.checked)?.value || 0);
      if (!nota) { status.textContent = 'Escolha uma nota de 1 a 5 estrelas.'; status.classList.add('is-error'); return; }
      send.disabled = true; status.classList.remove('is-error'); status.textContent = 'Enviando…';
      try {
        const response = await fetch('/api/personalizador/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nota, texto: text.value.trim(), momento, celular: phone() }), signal: AbortSignal.timeout(10000) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw Error(result.error || 'Não consegui enviar agora. Tente de novo.');
        box.innerHTML = '<h3>Obrigado pelo feedback!</h3><p class="feedback-sub">A sua opinião nos ajuda a deixar o Personalizador cada vez melhor.</p>';
      } catch (error) {
        status.textContent = error?.name === 'TimeoutError' ? 'Não consegui enviar agora. Tente de novo.' : (error?.message || 'Não consegui enviar agora. Tente de novo.');
        status.classList.add('is-error'); send.disabled = false;
      }
    });
    return box;
  }
  window.MerannoFeedback = { block };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', phoneNotice); else phoneNotice();
})();
