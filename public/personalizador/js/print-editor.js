(()=>{
 const S=MerannoStudio,L=MerannoLayout,$=s=>document.querySelector(s);let pending=false,error='';
 const num=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:1}),cm=n=>num(n)+' cm';
 function render(){const edit=S.getEditState();for(const option of $('#print-part').options){option.disabled=option.value==='brand'?true:!edit.design||!(edit.design.placement===option.value||edit.design.placement==='both');}const s=S.getPrintState();$('#print-editor').hidden=!s.source;if(!s.source)return;
  $('#print-part').value=s.part;$('#print-target-name').textContent={back:'Estampa das costas',front:'Estampa da frente',brand:'Marca frontal'}[s.part];
  const ready=s.layout&&s.bounds,blocked=!ready||s.busy||pending;
  for(const id of ['print-width','print-x','print-y','print-center','print-reset'])$('#'+id).disabled=blocked;
  if(!ready)return;const layout=L.normalize(s.layout,s.bounds),limits=L.limits(layout,s.bounds),place=MERANNO.describePlace(layout,s.part);
  // Real cm on a size M tee: the width, how far from the middle and how far down from the collar (owners, 2026-12-07).
  for(const[id,value,min,max,text]of[['print-width',layout.widthCM,1,limits.widthMax,cm(layout.widthCM)],['print-x',layout.offsetXCM,-limits.xMax,limits.xMax,place.horizontal],['print-y',layout.offsetYCM,0,limits.yMax,place.vertical]]){const f=$('#'+id);f.min=min;f.max=max;f.value=value;$('#'+id+'-value').textContent=text;}
  $('#print-height').textContent=`Altura: ${cm(layout.heightCM)} · máximo ${num(L.MAX.widthCM)} × ${num(L.MAX.heightCM)} cm. Medidas reais numa camiseta M.`;
  $('#print-quality').textContent=error||'Posição e escala preservadas nos arquivos. A equipe confere nitidez, transparência e conteúdo antes da produção.';
 }
 // Under the tee, while a print or the mark is picked: its size and place in real cm, and how big it can get
 // (owners, 2026-12-07: "entender qual a altura, largura, tamanho ... de como vai ficar na camiseta real").
 // Shown under the tee being edited, only while the print or mark is picked (direct-editor.js draws its dashed box).
 function measures(){const s=S.getPrintState(),picked=document.querySelector('.art-selection')?.dataset.editPart,side=s.part==='back'?'back':'front';let text='';
  try{if(picked===s.part&&s.source&&s.layout&&s.bounds)text=MERANNO.measuresText(L.normalize(s.layout,s.bounds),s.part)+` · até ${num(L.MAX.widthCM)} × ${num(L.MAX.heightCM)} cm, camiseta M`;}catch{text='';}
  for(const box of document.querySelectorAll('[data-medidas]')){const own=box.dataset.medidas===side&&!!text;box.textContent=own?text:'';box.hidden=!own;}}
 window.MerannoMeasures=measures;
 async function update(){render();measures();const s=S.getPrintState();if(pending||s.busy||!s.source||s.part==='brand'||s.layout&&s.bounds)return;pending=true;try{await S.preparePrint();error='';}catch(e){error=e.message;}finally{pending=false;render();measures();}}
 document.addEventListener('meranno:change',update);$('#print-part').onchange=e=>S.setEditPart(e.target.value);
 for(const id of ['print-width','print-x','print-y'])$('#'+id).oninput=()=>{const s=S.getPrintState();if(!s.layout)return;const v={...s.layout},f=$('#'+id);let n=+f.value;
  // The slider moves 0.1 cm at a time, so it may stop just short of an edge (35.5 of 35.56 cm): within a step, take the edge.
  if(+f.max-n<.1)n=+f.max;else if(n-+f.min<.1)n=+f.min;v[{'print-width':'widthCM','print-x':'offsetXCM','print-y':'offsetYCM'}[id]]=n;S.setPrintLayout(v);};
 $('#print-center').onclick=()=>{const s=S.getPrintState();if(s.layout)S.setPrintLayout({...s.layout,offsetXCM:0,offsetYCM:(45-s.layout.heightCM)/2});};
 $('#print-reset').onclick=()=>{const s=S.getPrintState();if(s.dimensions)S.setPrintLayout(s.part==='brand'?{widthCM:12,...MERANNO.BRAND_START}:L.initial(s.dimensions,s.bounds));};
 update();
})();
