/* Usage counting (owners, 2026-12-14): opened, made a print, sent it. Same anonymous id as the rest of the site
   (localStorage "meranno-visitante"); the server skips owners and counts each person once a day per event. */
(() => {
  let id = null;
  try { id = localStorage.getItem('meranno-visitante'); if (!id) { id = crypto.randomUUID(); localStorage.setItem('meranno-visitante', id); } } catch { /* no id, no count */ }
  const enviar = (evento, origem) => { if (!id) return; fetch('/api/uso', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitante: id, ferramenta: 'personalizador', evento, origem }) }).catch(() => {}); };
  window.MerannoUso = enviar;
  enviar('abriu');
  let criou = false;
  // A draft that reopens by itself is not a new print: count only once the person changes or makes one.
  document.addEventListener('meranno:change', () => { const s = window.MerannoStudio?.getState?.(); if (!criou && s?.hasDesign && !s.busy && !s.reopened) { criou = true; enviar('criou'); } });
})();
