/* 2026-12-10 (prévia "loja, não app"): on every screen, Marca na frente, Fonte da escrita, Montar à mão and Referências start folded;
   Modelagem and the tee colour stay open (css/loja-previa.css).
   Before: phones (owners, 2026-12-06): "Estampas da casa" stays open; the other sections of "Sua peça" start folded and open
   downwards with a small arrow, so the page reads: tee and its colours, the choices, the chat, the house prints.
   "Referências" stays open too (2026-12-07: "sempre tem que estar aberto").
   Each section gets an arrow button in its heading (the whole heading opens it too). On wider screens the arrows are
   hidden and nothing folds (estilo-app.css). A missing choice the chat points at opens its section (app.js). */
(()=>{
 const $=s=>document.querySelector(s);
 // cab: the heading that holds the arrow; alvo: what carries .fechada (the CSS hides what follows it).
 const grupos=[
  {nome:'Marca na frente',cab:'#brand-choice > legend',alvo:'#brand-choice'},
  {nome:'Modelagem',cab:'#fit-heading',alvo:'#fit-heading',corpo:'#fits'},
  {nome:'Fonte da escrita',cab:'#font-options > .block__row',alvo:'#font-options'},
  {nome:'Montar à mão',cab:'#manual-tools > .block__title',alvo:'#manual-tools'},
  {nome:'Referências',cab:'#refs-section > .block__row',alvo:'#refs-section'},
 ].map(g=>({...g,cab:$(g.cab),alvo:$(g.alvo),corpo:g.corpo?$(g.corpo):null})).filter(g=>g.cab&&g.alvo);
 function mostrar(g,aberto){g.alvo.classList.toggle('fechada',!aberto);g.botao.setAttribute('aria-expanded',String(aberto));g.botao.setAttribute('aria-label',(aberto?'Fechar: ':'Abrir: ')+g.nome);}
 for(const g of grupos){
  const b=document.createElement('button');b.type='button';b.className='dobra';b.innerHTML='<span aria-hidden="true"></span>';g.botao=b;
  if(g.corpo?.id)b.setAttribute('aria-controls',g.corpo.id);else if(g.alvo.id)b.setAttribute('aria-controls',g.alvo.id);
  b.onclick=e=>{e.stopPropagation();mostrar(g,g.alvo.classList.contains('fechada'));};
  g.cab.classList.add('dobra-cab');g.cab.append(b);
  g.cab.addEventListener('click',e=>{if(e.target.closest('a,input,select,textarea,button:not(.dobra)'))return;b.click();});
  mostrar(g,false);
 }
 // the card under the chat on phones: its button attaches references like the chat's own (index.html .chat-extra)
 $('#chat-extra-refs')?.addEventListener('click',()=>{if(!$('#chat-attach-reference')?.disabled)$('#refs-input').click();});
 window.MerannoDobras={abrir(el){for(const g of grupos)if(g.alvo.classList.contains('fechada')&&(g.alvo===el||g.alvo.contains(el)||g.corpo===el||g.corpo?.contains(el)))mostrar(g,true);}};
})();
