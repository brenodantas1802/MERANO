/* Save/restore only. No provider credentials or generation approvals persisted.
   MERANNO store (owners, 2026-12-04): "Salvar estampa", "Minhas estampas" and "Nova estampa". Saved prints live in
   the site's account (/api/personalizador/creations, lib/personalizador-salvas.ts): the creation's JSON goes straight
   to Supabase Storage through a one-time link, then the server records it with a small cover. The draft on this
   device keeps working as before (IndexedDB). */
(()=>{
 'use strict';
 const S=MerannoStudio,$=selector=>document.querySelector(selector);
 let session={authenticated:false,storageReady:false,scope:'guest'},initializing=true,cloudActive=false,localAvailable=true,timer,writing=null,revision=0,persisted=-1,pendingSave=null;
 const studio=$('.studio'),status=$('#draft-status');
 const dialog=document.createElement('dialog');dialog.className='creations-dialog';dialog.setAttribute('aria-label','Salvar e abrir estampas');document.body.append(dialog);
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 const node=(tag,attrs={},text)=>{const el=document.createElement(tag);for(const[key,value]of Object.entries(attrs)){if(key==='class')el.className=value;else if(value===true)el.setAttribute(key,'');else if(value!==false&&value!=null)el.setAttribute(key,value);}if(text!==undefined)el.textContent=text;return el;};
 const setStatus=text=>{if(status.textContent!==text)status.textContent=text;};
 const FITS={regular:'Regular',oversized:'Oversized',boxy:'Boxy'};
 const corDe=id=>window.MERANNO?.colorById?.(id);
 function controls(){const blocked=initializing||cloudActive||S.getState().busy;for(const id of ['#save-creation','#my-creations','#new-creation'])if($(id))$(id).disabled=blocked;}
 function show(title){dialog.replaceChildren();const head=node('div',{class:'creations-dialog-head'}),heading=node('h2',{},title),close=node('button',{type:'button',class:'creations-close','aria-label':'Fechar'},'×');close.onclick=()=>dialog.close();head.append(heading,close);const content=node('div',{class:'creations-dialog-body'}),feedback=node('p',{class:'creations-feedback',role:'status'});dialog.append(head,content,feedback);if(!dialog.open)dialog.showModal();return {content,feedback};}
 function feedback(view,text,error=false){if(!view.feedback.isConnected)return;view.feedback.textContent=text;view.feedback.classList.toggle('is-error',error);}
 async function api(path='',body,method){let result;const verb=method||(body?'POST':'GET');try{result=await fetch('/api/personalizador/creations'+path,{method:verb,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(verb==='GET'?30000:60000)});}catch{throw Error('Não foi possível acessar suas estampas. Confira a conexão e tente novamente.');}let data;try{data=await result.json();}catch{throw Error('O servidor não respondeu. Tente novamente.');}if(!result.ok){const error=Error(data.error||'Não foi possível concluir.');error.status=result.status;throw error;}return data;}
 const dbPromise=new Promise((resolve,reject)=>{let request;try{request=indexedDB.open('meranno-creations',1);}catch(error){reject(error);return;}request.onupgradeneeded=()=>request.result.createObjectStore('drafts');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('Feche outras abas antigas do personalizador e tente novamente.'));});
 // Attach rejection handling immediately so unavailable storage never breaks the editor.
 dbPromise.catch(()=>{});
 async function localGet(name='current'){const db=await dbPromise;return new Promise((resolve,reject)=>{const request=db.transaction('drafts').objectStore('drafts').get(name+':'+session.scope);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
 async function localPut(value,name='current'){const db=await dbPromise;return new Promise((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(value,name+':'+session.scope);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('O rascunho não foi salvo.'));});}
 async function flush(){
  clearTimeout(timer);if(initializing||S.getState().busy||!localAvailable)return;
  if(writing){await writing;if(persisted!==revision)return flush();return;}
  if(persisted===revision)return;
  const target=revision;setStatus('Salvando rascunho neste aparelho…');
  writing=(async()=>{try{const snapshot=await S.snapshot();await localPut({snapshot,savedAt:Date.now()});persisted=target;setStatus(persisted===revision?'Rascunho salvo neste aparelho':'Salvando alterações…');}catch(error){setStatus('Rascunho automático indisponível. Use Salvar estampa.');}})();
  await writing;writing=null;if(persisted!==revision&&persisted===target)timer=setTimeout(flush,0);
 }
 // The revision last saved to the account (owners, 2026-12-22): "Nova estampa" then doesn't ask to save it again.
 let salvaEm=-1;window.MerannoSalva=()=>salvaEm===revision;
 function changed(){controls();if(initializing)return;revision++;if(!S.getState().busy){setStatus('Salvando rascunho neste aparelho…');clearTimeout(timer);timer=setTimeout(flush,250);}}
 document.addEventListener('meranno:change',changed);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});
 window.addEventListener('pagehide',()=>{flush();});
 const entrar='/conta?next='+encodeURIComponent('/personalizar-estampa');
 function needAccount(){if(session.authenticated&&session.storageReady)return true;const view=show(session.authenticated?'Salvar estampas':'Entre para salvar');view.content.append(node('p',{},session.authenticated?'Salvar na conta não está disponível agora. O rascunho neste aparelho continua guardado.':'Com a sua conta, suas estampas ficam guardadas e abrem em qualquer aparelho. O rascunho atual continua aqui enquanto você entra.'));if(!session.authenticated)view.content.append(node('a',{href:entrar,target:'_top',class:'btn btn--solid creations-signin'},'Entrar ou criar conta'));return false;}
 // Small cover for the list: the art over the shirt colour, about 40 KB.
 async function capaDe(snapshot){
  const art=snapshot?.design?.aiImage;if(!art)return null;
  try{const image=new Image();image.src=art;await image.decode();const canvas=document.createElement('canvas');canvas.width=320;canvas.height=400;const ctx=canvas.getContext('2d');ctx.fillStyle=corDe(snapshot.palette?.[0])?.hex||'#F6F2E6';ctx.fillRect(0,0,320,400);const scale=Math.min(250/image.naturalWidth,320/image.naturalHeight);const w=image.naturalWidth*scale,h=image.naturalHeight*scale;ctx.drawImage(image,(320-w)/2,(400-h)/2,w,h);for(const quality of [.82,.6,.4]){const url=canvas.toDataURL('image/webp',quality);if(url.startsWith('data:image/webp')&&url.length<380000)return url;}return null;}catch{return null;}
 }
 async function salvarNaConta({id,title,snapshot}){
  const corpo=JSON.stringify(snapshot);if(corpo.length>20000000)throw Error('Esta criação ficou grande demais para salvar. Tire uma referência e tente de novo.');
  const {url}=await api('/envio',{id});
  let envio;try{envio=await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json','x-upsert':'true'},body:new Blob([corpo],{type:'application/json'}),signal:AbortSignal.timeout(120000)});}catch{throw Error('A estampa não foi enviada. Confira a conexão e tente de novo.');}
  if(!envio.ok)throw Error('A estampa não foi enviada. Tente de novo.');
  return api('',{id,title,cover:await capaDe(snapshot)});
 }
 function comecarNova(){$('#modal-confirm').click();}
 async function abrirSalvar(depois){
  if(cloudActive||initializing||S.getState().busy||!needAccount())return;
  cloudActive=true;controls();let snapshot;
  try{snapshot=await S.snapshot();}catch(error){S.toast(error.message);cloudActive=false;controls();return;}
  const view=show(depois==='nova'?'Salvar e começar outra':'Salvar estampa'),form=node('form',{class:'creations-form'}),label=node('label',{},'Nome da estampa'),input=node('input',{name:'title',maxlength:'80',required:true,autocomplete:'off',placeholder:'Ex.: Laranjas da Sicília'}),button=node('button',{type:'submit',class:'btn btn--solid'},depois==='nova'?'Salvar e começar outra':'Salvar estampa');
  const capa=node('div',{class:'creations-cover-preview'});capaDe(snapshot).then(url=>{if(url)capa.append(node('img',{src:url,alt:''}));else capa.remove();});
  input.value=S.getState().name==='Minha criação'?'':S.getState().name;label.append(input);form.append(label,button);view.content.append(capa,node('p',{class:'creations-hint'},'Guarda a camiseta, a estampa, as referências e a conversa. Ela fica em Minhas estampas, em qualquer aparelho.'),form);input.focus();input.select();
  cloudActive=false;controls();let submitting=false;
  form.addEventListener('submit',async event=>{
   event.preventDefault();if(submitting)return;const title=input.value.trim();if(!title){feedback(view,'Dê um nome à estampa.',true);input.focus();return;}
   const signature=JSON.stringify([title,snapshot]);if(pendingSave?.signature!==signature)pendingSave={signature,id:crypto.randomUUID(),title,snapshot};
   submitting=true;cloudActive=true;controls();input.disabled=true;button.disabled=true;button.classList.add('is-loading');feedback(view,'Salvando…');
   try{const result=await salvarNaConta(pendingSave);pendingSave=null;salvaEm=revision;
    if(depois==='nova'){dialog.close();comecarNova();S.toast('“'+result.creation.title+'” foi salva. Pode começar a próxima!');return;}
    form.remove();capa.classList.add('is-saved');feedback(view,'');
    const done=node('div',{class:'creations-done'}),again=node('button',{type:'button',class:'btn btn--solid'},'Começar uma nova estampa'),stay=node('button',{type:'button',class:'btn btn--ghost'},'Continuar nesta');
    again.onclick=()=>{dialog.close();comecarNova();};stay.onclick=()=>dialog.close();
    done.append(node('p',{class:'creations-ok'},'✓ “'+result.creation.title+'” foi salva em Minhas estampas.'),again,stay);view.content.append(done);
   }
   catch(error){feedback(view,error.message,true);input.disabled=false;button.disabled=false;button.classList.remove('is-loading');submitting=false;}
   finally{cloudActive=false;controls();}
  });
 }
 $('#save-creation').addEventListener('click',()=>abrirSalvar());
 async function restoreLocalBackup(view){
  if(cloudActive||S.getState().busy)return;cloudActive=true;controls();
  try{const previous=await localGet('previous');if(!previous)throw Error('Não há rascunho anterior disponível.');initializing=true;await S.restore(previous.snapshot);initializing=false;revision++;await flush();dialog.close();S.toast('Rascunho anterior recuperado.');}
  catch(error){feedback(view,error.message,true);}finally{initializing=false;cloudActive=false;controls();}
 }
 async function openCreation(id,view){
  if(cloudActive||S.getState().busy)return;cloudActive=true;controls();feedback(view,'Abrindo estampa…');
  try{const result=await api('/'+id);let snapshot;try{snapshot=await (await fetch(result.creation.url,{signal:AbortSignal.timeout(60000)})).json();}catch{throw Error('Não foi possível abrir esta estampa. Tente novamente.');}
   const previous=await S.snapshot();try{await localPut({snapshot:previous,savedAt:Date.now()},'previous');}catch{}
   initializing=true;await S.restore(snapshot);initializing=false;revision++;await flush();dialog.close();S.toast('“'+result.creation.title+'” aberta. Continue de onde parou.');}
  catch(error){feedback(view,error.message,true);}finally{initializing=false;cloudActive=false;controls();}
 }
 async function removeCreation(item,card,view){
  if(!confirm('Excluir “'+item.title+'”? Ela sai de Minhas estampas e não dá para recuperar.'))return;
  card.classList.add('is-removing');
  try{await api('/'+item.id,undefined,'DELETE');card.addEventListener('transitionend',()=>card.remove(),{once:true});card.classList.add('is-gone');setTimeout(()=>card.remove(),400);}
  catch(error){card.classList.remove('is-removing');feedback(view,error.message,true);}
 }
 $('#my-creations').addEventListener('click',async()=>{
  if(cloudActive||initializing||S.getState().busy||!needAccount())return;const view=show('Minhas estampas'),list=node('div',{class:'creations-grid'}),more=node('button',{type:'button',class:'btn btn--ghost creations-more',hidden:true},'Carregar mais');view.content.append(list,more);
  let cursor=null,loading=false;
  for(let i=0;i<3;i++)list.append(node('div',{class:'creation-card is-skeleton','aria-hidden':'true'}));
  async function load(){if(loading)return;loading=true;more.disabled=true;
   try{const data=await api(cursor?'?before='+encodeURIComponent(cursor):'');list.querySelectorAll('.is-skeleton').forEach(el=>el.remove());
    if(!data.creations.length&&!cursor){const empty=node('div',{class:'creations-empty'}),start=node('button',{type:'button',class:'btn btn--solid'},'Salvar a estampa atual');start.onclick=()=>abrirSalvar();empty.append(node('p',{},'Você ainda não salvou nenhuma estampa.'),start);list.replaceWith(empty);}
    for(const item of data.creations){
     const card=node('article',{class:'creation-card'}),cover=node('button',{type:'button',class:'creation-cover','aria-label':'Abrir '+item.title}),cor=corDe(item.summary?.fabric);
     cover.style.background=cor?.hex||'#F6F2E6';if(item.cover)cover.append(node('img',{src:item.cover,alt:'',loading:'lazy'}));else cover.append(node('span',{},'Sem arte ainda'));
     const info=node('div',{class:'creation-info'}),actions=node('div',{class:'creation-card-actions'}),open=node('button',{type:'button',class:'btn btn--solid'},'Abrir'),del=node('button',{type:'button',class:'creation-delete','aria-label':'Excluir '+item.title},'Excluir');
     info.append(node('h3',{},item.title),node('p',{},[FITS[item.summary?.fit],cor?.name,new Date(item.createdAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})].filter(Boolean).join(' · ')));
     cover.onclick=open.onclick=()=>openCreation(item.id,view);del.onclick=()=>removeCreation(item,card,view);actions.append(open,del);card.append(cover,info,actions);list.append(card);
    }
    cursor=data.nextCursor;more.hidden=!cursor;feedback(view,'');}
   catch(error){list.querySelectorAll('.is-skeleton').forEach(el=>el.remove());feedback(view,error.message,true);more.hidden=false;more.textContent='Tentar novamente';}
   finally{loading=false;more.disabled=false;}}
  more.onclick=load;await load();try{if(await localGet('previous')){const backup=node('button',{type:'button',class:'text-btn creations-backup'},'Voltar ao rascunho anterior deste aparelho');backup.onclick=()=>restoreLocalBackup(view);view.content.append(backup);}}catch{}
 });
 // "Nova estampa": the same confirmation as the restart button, which now also offers to save first.
 $('#new-creation')?.addEventListener('click',()=>$('#chat-reset').click());
 $('#modal-save')?.addEventListener('click',()=>{$('#modal').hidden=true;abrirSalvar('nova');});
 async function start(){
  studio.inert=true;controls();
  try{const data=await api('/session');session={authenticated:!!data.authenticated,storageReady:!!data.storageReady,scope:data.scope||'guest'};}catch{session={authenticated:false,storageReady:false,scope:'guest'};}
  // Drafts used to be kept under "guest" for everyone; a signed-in person's current one is picked up from there once.
  try{let draft=await localGet();if(!draft&&session.scope!=='guest'){const scope=session.scope;session.scope='guest';try{draft=await localGet();}finally{session.scope=scope;}}if(draft?.snapshot){await S.restore(draft.snapshot);setStatus('Rascunho recuperado deste aparelho');}else setStatus('Seu rascunho será salvo neste aparelho');}
  catch{localAvailable=false;setStatus('Rascunho automático indisponível. Use Salvar estampa.');}
  finally{initializing=false;studio.inert=false;controls();}
  revision++;await flush();
 }
 window.MerannoCreations={ready:start(),flush};
})();
