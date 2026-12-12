// MERANNO is always written with two Ns (owners, 2026-12-12): a customer typed "Merano" in a print and the team had to
// refuse it and ask for a new one. Whatever the customer types in the editor (chat, manual text, reference notes) is
// fixed as they type: merano, meranno, merannno… become meranno, keeping their capitals (MERANO → MERANNO, Merano →
// Meranno). Only the whole word changes, so "meranos" or "emerano" stay as typed. The server applies the same rule
// (src/lib/personalizador/worker/marca.js), so text that never passes through these fields is fixed there too.
(function () {
  const PALAVRA = /(?<![\p{L}\p{N}])(m)(e)(r)(a)(n+)(o)(?![\p{L}\p{N}])/giu;
  function corrigirMarca(texto) {
    if (typeof texto !== 'string') return texto;
    return texto.replace(PALAVRA, (_, m, e, r, a, n, o) => m + e + r + a + n[0] + n[0] + o);
  }
  window.MerannoNome = { corrigirMarca };
  if (typeof document === 'undefined' || !document.addEventListener) return;
  // Capture phase: the field is fixed before the editor's own listeners read it.
  document.addEventListener('input', event => {
    const campo = event.target;
    if (!campo || !(campo.tagName === 'TEXTAREA' || (campo.tagName === 'INPUT' && campo.type === 'text'))) return;
    const antes = campo.value, depois = corrigirMarca(antes);
    if (depois === antes) return;
    const fim = campo.selectionEnd ?? antes.length;
    const cursor = fim + corrigirMarca(antes.slice(0, fim)).length - fim;
    campo.value = depois;
    try { campo.setSelectionRange(cursor, cursor); } catch {}
  }, true);
})();
