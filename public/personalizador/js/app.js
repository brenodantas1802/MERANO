/* MERANNO — Personalizador */
(function () {
  'use strict';
  const M = window.MERANNO;
  const $ = (s, r = document) => r.querySelector(s);
  const h = (tag, attrs = {}, html = '') => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    if (html) el.innerHTML = html;
    return el;
  };
  const escHTML = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const changed = () => document.dispatchEvent(new Event('meranno:change'));
  let printGeometryCache={source:null,promise:null};
  function inspectPrint(source){
    if(printGeometryCache.source!==source){printGeometryCache={source,promise:(async()=>{
      const image=new Image();image.src=source;await image.decode();const dims=MerannoLayout.dimensions({width:image.naturalWidth,height:image.naturalHeight});
      let bounds={x:0,y:0,...dims},transparent=true;try{bounds=MerannoProduction.inspectArt(image).bounds;}catch{transparent=false;}
      return {dims,bounds,transparent};
    })()};}return printGeometryCache.promise;
  }

  async function moderateImage(source,text){
    await window.MerannoAI.ready;if(!window.MerannoAI.ensure())throw Error('Conecte a IA para verificar o conteúdo da imagem.');
    const image=new Image();image.src=source;await image.decode();const canvas=document.createElement('canvas'),ratio=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    await window.MerannoAI.call('moderate',{preferences:{},references:[canvas.toDataURL('image/png')],text,artworkOnly:true});
  }
  // ---------- dados ----------
  const FITS = [
    { id: 'regular', name: 'Regular', desc: 'Ombro alinhado, corte reto', img: 'assets/fits/regular.jpg' },
    { id: 'oversized', name: 'Oversized', desc: 'Ombro caído, mangas amplas', img: 'assets/fits/oversized.jpg' },
    { id: 'boxy', name: 'Boxy', desc: 'Larga e mais curta', img: 'assets/fits/boxy.jpg' },
  ];
  const DEFAULTS = { fit: 'regular', palette: ['preto', 'offwhite', 'vermelho'], font: 'cormorant' };
  const MAX_COLORS = 6;
  const MAX_REFS = 3;
  const STYLE_DESC = {
    mesa: 'enquadramento aberto com número serifado e naipes',
    naipe: 'naipe grande com texto em arco',
    fichas: 'ficha de cassino com texto circular',
    losango: 'losango da casa sobre padrão de pequenos losangos',
    carta: 'carta de baralho com índices nos cantos',
    jazz: 'teclas de piano com texto de jazz club',
  };
  const hex = (id) => M.colorById(id).hex;

  const SUGGESTIONS = window.MerannoHousePrints;
  const houseAssets = new Map();

  const state = {
    fit: DEFAULTS.fit,
    palette: [...DEFAULTS.palette],
    font: DEFAULTS.font,
    refs: [], // Prepared images with actual pixel palettes.
    refsLoading: false,
    design: null,
    review: null,
    busy: false,
    adding: false,
    slide: 0,
    suggestions: [],
    creativeBrief: {},
    chatReady: false,
    // Fixed choices of "Sua peça" (owners, 2026-11-30): the chat only prepares the prompt once the fit, the shirt colour
    // and, if the art has lettering (fonteObrigatoria, said by the chat), the font were picked there.
    // 2026-12-10 (Breno): the fit and colour on screen already count as chosen; the server still checks them.
    escolhas: { fit: true, cor: true, fonte: false },
    fonteObrigatoria: false,
    pedirEscolhas: false,
    history: [], // {role:'user'|'assistant', text}
    restoredPrompt: null,
    brandVisible: true,
    // "Sem estampa" (Breno, 2026-12-14): the customer chose the plain back. Any print put on the tee ends it.
    semEstampa: false,
    brand: M.frontBrand(),
    editPart: "back",
    deleted: null,
  };

  // ---------- toast ----------
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('is-on'), 3200);
  }

  // =====================================================================
  // PRÉVIA: zoom e pan com suavização
  // =====================================================================
  class PanZoom {
    constructor(root) {
      this.root = root;
      this.canvas = $('.viewer__canvas', root);
      this.content = $('.viewer__content', root);
      this.label = $('.zoom-val', root);
      this.t = { x: 0, y: 0, s: 1 };
      this.c = { x: 0, y: 0, s: 1 };
      this.ptrs = new Map();
      this.raf = 0;
      this.bind();
      new ResizeObserver(()=>this.refresh()).observe(this.canvas);
    }
    bind() {
      const cv = this.canvas;
      cv.addEventListener('wheel', (e) => {
        // One scrolling page (2026-12-10): the wheel scrolls it; pinch or Ctrl + wheel zooms the tee.
        // Zoomed in, the plain wheel also zooms (zooming out back to the whole tee), so it is easy to leave the zoom.
        if (!e.ctrlKey && this.t.s <= 1.01) return;
        e.preventDefault();
        const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025));
        this.zoomAt(this.local(e), this.t.s * k);
      }, { passive: false });
      // Phones (owners, 2026-12-06: "às vezes não desce"): the tee lets a swipe scroll the page (touch-action pan-y in
      // estilo-app.css); a finger on the print, the mark or a handle, two fingers, or a zoomed-in view stay in the editor.
      cv.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1 || this.t.s > 1.01 || e.target.closest?.('[data-edit-part],[data-art-resize],[data-manual-index],[data-manual-handle]')) e.preventDefault();
      }, { passive: false });
      cv.addEventListener('pointerdown', (e) => {
        cv.setPointerCapture(e.pointerId);
        this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        cv.classList.add('is-dragging');
      });
      cv.addEventListener('pointermove', (e) => {
        if (!this.ptrs.has(e.pointerId)) return;
        const prev = this.ptrs.get(e.pointerId);
        if (this.ptrs.size === 1) {
          this.t.x += e.clientX - prev.x; this.t.y += e.clientY - prev.y;
          this.clamp(); this.kick();
        } else if (this.ptrs.size === 2) {
          const [a, b] = [...this.ptrs.values()];
          const other = a === prev ? b : a;
          const d0 = Math.hypot(prev.x - other.x, prev.y - other.y);
          const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
          const mid = this.local({ clientX: (e.clientX + other.x) / 2, clientY: (e.clientY + other.y) / 2 });
          if (d0 > 0) this.zoomAt(mid, this.t.s * (d1 / d0));
        }
        this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      });
      const up = (e) => { this.ptrs.delete(e.pointerId); if (!this.ptrs.size) cv.classList.remove('is-dragging'); };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('dblclick', (e) => {if(e.defaultPrevented||e.target.closest('[data-manual-index]')||window.MerannoManual?.isTextSelected())return;this.zoomAt(this.local(e), this.t.s > 1.4 ? 1 : 2.4);});
      cv.addEventListener('keydown', (e) => {
        const step = 40;
        if (e.key === '+' || e.key === '=') this.zoomAt({ x: 0, y: 0 }, this.t.s * 1.3);
        else if (e.key === '-') this.zoomAt({ x: 0, y: 0 }, this.t.s / 1.3);
        else if (e.key === '0') this.reset();
        else if (e.key.startsWith('Arrow')) {
          this.t.x += e.key === 'ArrowLeft' ? step : e.key === 'ArrowRight' ? -step : 0;
          this.t.y += e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0;
          this.clamp(); this.kick();
        } else return;
        e.preventDefault();
      });
      this.root.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
        const z = b.dataset.zoom;
        if (z === 'fit') this.reset();
        else this.zoomAt({ x: this.t.x * 0, y: 0 }, this.t.s * (z === 'in' ? 1.5 : 1 / 1.5));
      }));
    }
    local(e) {
      const r = this.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
    }
    maxZoom() {
      const svg=this.content.firstElementChild;if(!svg)return 1;
      const rect=svg.getBoundingClientRect(), unit=Math.min(rect.width/400,rect.height/414);
      if(!unit)return 1;
      const garment=M.GARMENTS[svg.dataset.garment];
      let pixelsPerUnit=Math.min(1/garment.sx,1/garment.sy);
      const art=svg.querySelector('.garment-print image');
      if(art){
        if(this.artNode!==art){this.artNode=art;const url=art.getAttribute('href');if(this.artURL!==url){this.artURL=url;this.artImage=new Image();this.artImage.onload=()=>this.refresh();this.artImage.src=url;}}
        if(!this.artImage.naturalWidth)return 1;
        const viewport=art.parentElement;
        pixelsPerUnit=Math.min(pixelsPerUnit,Math.max(this.artImage.naturalWidth/+viewport.getAttribute('width'),this.artImage.naturalHeight/+viewport.getAttribute('height')));
      }
      // Owners, 2026-12-15 ("zoom meio ruim"): the limit by the photo's sharpness stopped zoom at ~1.5×; now at least 4×.
      return Math.max(4,Math.min(6,pixelsPerUnit/(unit*(window.devicePixelRatio||1))));
    }
    refresh(){this.t.s=Math.min(this.t.s,this.maxZoom());this.c.s=Math.min(this.c.s,this.t.s);this.clamp();this.kick();}
    zoomAt(p, s) {
      s = Math.min(this.maxZoom(), Math.max(1, s));
      const k = s / this.t.s;
      this.t.x = p.x - (p.x - this.t.x) * k;
      this.t.y = p.y - (p.y - this.t.y) * k;
      this.t.s = s;
      this.clamp(); this.kick();
    }
    clamp() {
      const r = this.canvas.getBoundingClientRect();
      // Zoomed in, the tee can be moved until its edge reaches the middle of the frame, never lost off screen.
      const mx = (r.width * (this.t.s - 1)) / 2 + r.width * 0.1;
      const my = (r.height * (this.t.s - 1)) / 2 + r.height * 0.1;
      if (this.t.s === 1) { this.t.x *= 0; this.t.y *= 0; }
      this.t.x = Math.max(-mx, Math.min(mx, this.t.x));
      this.t.y = Math.max(-my, Math.min(my, this.t.y));
    }
    reset() { this.t = { x: 0, y: 0, s: 1 }; this.kick(); }
    kick() { if (!this.raf) this.raf = requestAnimationFrame(() => this.step()); }
    step() {
      const a = reduceMotion ? 1 : 0.2;
      const c = this.c, t = this.t;
      c.x += (t.x - c.x) * a; c.y += (t.y - c.y) * a; c.s += (t.s - c.s) * a;
      const done = Math.abs(t.x - c.x) < 0.1 && Math.abs(t.y - c.y) < 0.1 && Math.abs(t.s - c.s) < 0.001;
      if (done) Object.assign(c, t);
      const svg=this.content.firstElementChild;
      if(svg){
        const rect=svg.getBoundingClientRect(),unit=Math.min(rect.width/400,rect.height/414)||1;
        // The whole tee, centred, with a small margin (frame from garments.js); zoom and pan start from there.
        const f=window.MERANNO?.GARMENTS?.[svg.dataset.garment]?.frame||[0,0,400,414],pad=1.08;
        const camera=Math.min(400/(f[2]*pad),414/(f[3]*pad)),cx=f[0]+f[2]/2,cy=f[1]+f[3]/2;
        const w=rect.width/(unit*c.s*camera),h=rect.height/(unit*c.s*camera);
        const box=[cx-w/2-c.x/(unit*c.s*camera),cy-h/2-c.y/(unit*c.s*camera),w,h].join(' ');
        if(svg.getAttribute('viewBox')!==box)svg.setAttribute('viewBox',box);
      }
      const zoomIn=this.root.querySelector('[data-zoom="in"]');
      zoomIn.disabled=this.t.s>=this.maxZoom()-.01;
      zoomIn.title=zoomIn.disabled?'Resolução máxima da imagem':'Ampliar';
      this.label.textContent = Math.round(c.s * 100) + '%';
      this.raf = done ? 0 : requestAnimationFrame(() => this.step());
    }
  }
  const viewBack = new PanZoom($('#viewer-back'));
  const viewFront = new PanZoom($('#viewer-front'));

  // Draws a shirt over the one on screen changing only what differs (owners, 2026-12-06: moving or resizing the print
  // stalled and the screen flickered). Replacing the whole drawing made the browser decode the art again, several MB,
  // and show the shirt without it for a moment. Same structure: attributes and text are patched in place, and the
  // images already shown keep their pixels. Different structure (another fit, art added or removed): replaced.
  function patchNode(current,next){
    if(current.nodeType!==next.nodeType||current.nodeName!==next.nodeName)return false;
    if(current.nodeType===3){if(current.data!==next.data)current.data=next.data;return true;}
    if(current.nodeType!==1)return true;
    for(const {name,value} of [...next.attributes])if(current.getAttribute(name)!==value)current.setAttribute(name,value);
    for(const {name} of [...current.attributes])if(!next.hasAttribute(name))current.removeAttribute(name);
    const a=current.childNodes,b=next.childNodes;if(a.length!==b.length)return false;
    for(let i=0;i<a.length;i++)if(!patchNode(a[i],b[i]))return false;
    return true;
  }
  function drawShirt(view,html){
    const template=document.createElement('template');template.innerHTML=html.trim();
    const next=template.content.firstElementChild,current=view.content.firstElementChild;
    if(current&&next&&current.nodeName===next.nodeName&&current.childNodes.length){
      // The editors' own marks are drawn again after the change; the camera (viewBox) belongs to the zoom.
      current.querySelectorAll('.art-selection,.manual-selection').forEach(el=>el.remove());
      next.setAttribute('viewBox',current.getAttribute('viewBox'));
      if(patchNode(current,next))return;
    }
    view.content.replaceChildren(next);
  }
  // Moving or resizing the print only moves it on the drawing already on screen, for every step of a drag.
  function movePrint(part,live){
    const design=state.design,layout=design?.layouts?.[part];
    if(!layout||design.manualLayers||!design.artDimensions)return false;
    const view=part==='front'?viewFront:viewBack,svg=view.content.firstElementChild,print=svg?.querySelector('.garment-print[data-laid-out]');
    if(!print)return false;
    const visible=MerannoLayout.bounds(design.printBounds,MerannoLayout.dimensions(design.artDimensions));
    const [x,y,w,h]=M.printBox(svg.dataset.garment,MerannoLayout.normalize(layout,visible),part);
    print.setAttribute('x',x);print.setAttribute('y',y);print.setAttribute('width',w);print.setAttribute('height',h);
    if(!live)view.refresh();
    return true;
  }
  function moveBrand(live){
    const svg=viewFront.content.firstElementChild,mark=svg?.querySelector('.front-wordmark');if(!mark)return false;
    const [x,y,w,h]=M.printBox(svg.dataset.garment,state.brand.layout,'front');
    mark.setAttribute('x',x);mark.setAttribute('y',y);mark.setAttribute('width',w);mark.setAttribute('height',h);
    const hit=svg.querySelector('.front-wordmark-hit');if(hit){const [hx,hy,hw,hh]=M.brandHitBox(x,y,w,h);hit.setAttribute('x',hx);hit.setAttribute('y',hy);hit.setAttribute('width',hw);hit.setAttribute('height',hh);}
    if(!live)viewFront.refresh();return true;
  }
  // ---------- Marca na frente: tiles drawn on the tee's colour, in the mark's colour ----------
  let brandOptionsKey='',brandTurn=0;
  function renderBrandOptions(fabric){
    // While the editor is busy the whole panel is inert (setBusy), so the tiles need no disabled state of their own.
    const b=state.brand,key=[fabric,b.kind,b.font,b.color].join('|');
    if(key===brandOptionsKey)return;brandOptionsKey=key;
    const color=M.brandColor(b,fabric),svg=art=>`<svg viewBox="0 0 ${art.width} ${art.height}" aria-hidden="true">${art.markup}</svg>`;
    const tile=(on,label,preview,name,choice)=>{const el=h('button',{type:'button',role:'radio','aria-checked':String(on),'aria-label':label,class:'brand-tile'+(on?' is-on':'')});el.style.setProperty('--malha',fabric);el.style.setProperty('--marca',color);el.innerHTML=`<i>${preview}</i><span>${name}</span>`;el.addEventListener('click',()=>window.MerannoStudio.setBrand(choice));return el;};
    $('#brand-kinds').replaceChildren(...M.BRAND_KINDS.map(k=>tile(b.kind===k.id,k.name+' MERANNO',svg(M.brandArt({...b,kind:k.id},fabric)),k.name,{kind:k.id})));
    $('#brand-fonts-row').hidden=b.kind!=='wordmark';
    if(b.kind==='wordmark')$('#brand-fonts').replaceChildren(...M.BRAND_FONTS.map(f=>tile(b.font===f.id,'Fonte '+f.name,f.family?`<b style="font-family:${f.family};font-weight:${f.weight};--k:${f.k||1}">MERANNO</b>`:svg(M.brandArt({kind:'wordmark',font:'oficial',color:b.color},fabric)),f.name,{font:f.id})));
    /* 6 fonts in view, the rest behind 'Ver todas' (2026-12-10); the chosen one always shows. */{const grid=$('#brand-fonts');if(b.kind==='wordmark'){[...grid.children].forEach((t,i)=>t.classList.toggle('is-extra',i>=6&&t.getAttribute('aria-checked')!=='true'));let more=$('#brand-fonts-more');if(!more){more=h('button',{type:'button',id:'brand-fonts-more',class:'ver-todas-btn','aria-expanded':'false'});more.addEventListener('click',()=>{const open=!grid.classList.contains('ver-todas');grid.classList.toggle('ver-todas',open);more.setAttribute('aria-expanded',String(open));more.textContent=open?'Ver menos':'Ver todas ('+M.BRAND_FONTS.length+')';});grid.after(more);}if(!grid.classList.contains('ver-todas'))more.textContent='Ver todas ('+M.BRAND_FONTS.length+')';}}
    $('#brand-font-name').textContent=M.brandFont(b.font).name;
    $('#brand-colors').replaceChildren(...M.BRAND_COLORS.map(c=>{const id=c.hex||'auto',on=b.color===id,el=h('button',{type:'button',role:'radio','aria-checked':String(on),'aria-label':'Cor '+c.name,title:c.name,class:'brand-color'+(c.hex?'':' brand-color--auto')+(on?' is-on':'')});if(c.hex)el.style.background=c.hex;el.addEventListener('click',()=>window.MerannoStudio.setBrand({color:id}));return el;}));
    $('#brand-color-name').textContent=M.brandColorName(b);
  }
  function renderShirts(reveal) {
    const focusPart=document.activeElement?.dataset?.editPart;
    state.brandVisible=true;state.brand=M.frontBrand(state.brand);
    if(state.design)state.semEstampa=false;
    invalidateIfChanged();
    const fabric = hex(state.palette[0]);
    renderBrandOptions(fabric);
    const fitName = FITS.find((f) => f.id === state.fit).name;
    drawShirt(viewBack, M.shirtSVG({ fit: state.fit, side: 'back', fabric, brandVisible:state.brandVisible,brand:state.brand, design: state.design, label: `Verso da camiseta ${fitName}` }));
    drawShirt(viewFront, M.shirtSVG({ fit: state.fit, side: 'front', fabric, brandVisible:state.brandVisible,brand:state.brand, design: state.design, label: `Frente da camiseta ${fitName}` }));
    viewBack.refresh(); viewFront.refresh();
    changed();
    if(focusPart)document.querySelector('[data-edit-part="'+focusPart+'"]')?.focus({preventScroll:true});
    if (reveal && !reduceMotion) {
      [viewBack, viewFront].forEach((v) => {
        v.content.classList.remove('is-reveal'); void v.content.offsetWidth; v.content.classList.add('is-reveal');
      });
    }
  }
  // While the print is being made (owners, 2026-12-22) the message field says "Criando…". No cancel button: the image
  // already asked for would still be charged by OpenRouter (owners, 2026-12-22).
  const geracao=null;
  // Today's creations, always in view above the field (owners, 2026-12-22): 3 a day, +3 for each piece bought today.
  let limiteHoje=null;
  async function atualizarLimite(){
    try{const r=await fetch('/api/personalizador/limite',{cache:'no-store'});if(!r.ok)return;limiteHoje=await r.json();}catch{return;}
    const el=$('#limite-dia');if(!el)return;
    if(limiteHoje.equipe){el.hidden=false;el.textContent='Equipe MERANNO · criações ilimitadas';el.classList.remove('is-fim');return;}
    const resta=Math.max(0,limiteHoje.limite-limiteHoje.usadas);
    el.hidden=false;el.classList.toggle('is-fim',resta===0);
    el.textContent=resta?'Criações de hoje: '+resta+' de '+limiteHoje.limite+' disponíveis · comprou uma personalizada? Libera +3 na hora':'Você usou as '+limiteHoje.limite+' criações de hoje · amanhã libera de novo, ou compre uma personalizada e ganhe +3 na hora';
  }
  atualizarLimite();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')atualizarLimite();});
  function setGenerating(on) {
    if(!on)atualizarLimite();
    $('.stage').querySelectorAll('.viewer__canvas').forEach((c) => c.classList.toggle('is-generating', on));
    const input=$('#chat-input');
    if(on){input.dataset.placeholder??=input.placeholder;input.placeholder='Criando…';input.disabled=true;}
    else{if(input.dataset.placeholder!==undefined){input.placeholder=input.dataset.placeholder;delete input.dataset.placeholder;}input.disabled=false;}
  }

  // =====================================================================
  // MODELAGEM
  // =====================================================================
  function renderFits() {
    invalidateIfChanged();
    const el = $('#fits'); el.innerHTML = '';
    FITS.forEach((f) => {
      el.append(h('button', {
        class: 'fit', type: 'button', role: 'radio', 'aria-checked': String(state.fit === f.id),
        onclick: () => { if (state.busy||state.refsLoading) return; state.escolhas.fit = true; if (state.fit !== f.id) { state.fit = f.id; ensureFabric(true); } renderAll(); },
      }, `<span class="fit__name">${f.name}</span><span class="fit__desc">${f.desc}</span>`));
    });
  }

  // a 1ª cor da paleta é a malha: precisa existir na modelagem escolhida
  function ensureFabric(announce) {
    const ok = (id) => M.colorById(id).fits.includes(state.fit);
    if (ok(state.palette[0])) return;
    const old = M.colorById(state.palette[0]).name;
    const fitName = FITS.find((f) => f.id === state.fit).name;
    state.palette[0] = M.COLORS.find((c) => c.id === 'preto' && ok(c.id))?.id || M.COLORS.find(c => ok(c.id)).id;
    state.escolhas.cor = false;
    if (announce) toast(`${old} não existe na ${fitName}. A malha agora é ${M.colorById(state.palette[0]).name}.`);
  }

  function chooseFabric(id) {
    if (!M.colorById(id)?.fits.includes(state.fit)) return;
    state.palette[0] = id; state.escolhas.cor = true;
    renderFabricColors(); renderPalette(); renderShirts(); renderEscolhas();
  }
  function renderFabricColors() {
    const colors = M.COLORS.filter(c => c.fits.includes(state.fit));
    const root = $('#fabric-colors'); root.innerHTML = '';
    $('#fabric-name').textContent = M.colorById(state.palette[0]).name;
    root.setAttribute('aria-label', `Cores da camiseta ${FITS.find(f => f.id === state.fit).name}`);
    colors.forEach((color, index) => {
      const selected = color.id === state.palette[0];
      const button = h('button', {
        type: 'button', class: 'fabric-swatch', role: 'radio', 'aria-label': color.name,
        'aria-checked': String(selected), 'data-color': color.id, title: color.name,
        tabindex: selected ? '0' : '-1', style: `--fabric-color:${color.hex}`,
        onclick: () => { chooseFabric(color.id); $('#fabric-colors').querySelector(`[data-color="${color.id}"]`).focus({ preventScroll: true }); },
      });
      button.addEventListener('keydown', e => {
        let next;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + 1) % colors.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (index - 1 + colors.length) % colors.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = colors.length - 1;
        else return;
        e.preventDefault(); chooseFabric(colors[next].id);
        $('#fabric-colors').querySelector(`[data-color="${colors[next].id}"]`).focus({ preventScroll: true });
      });
      root.append(button);
    });
    renderStageColors(colors);
  }
  // The same colours under the tee on phones, with the cut and colour over it (index.html .stage-foot).
  function renderStageColors(colors) {
    const fabric = M.colorById(state.palette[0]);
    $('#stage-fabric').textContent = `${FITS.find(f => f.id === state.fit).name} · ${fabric.name}`;
    $('#stage-colors').replaceChildren(...colors.map(color => h('button', {
      type: 'button', class: 'stage-cor', role: 'radio', 'aria-label': 'Camiseta ' + color.name, title: color.name,
      'aria-checked': String(color.id === state.palette[0]), style: `--c:${color.hex}`,
      onclick: () => { if (!state.busy && !state.refsLoading) chooseFabric(color.id); },
    })));
  }

  // =====================================================================
  // PALETA
  // =====================================================================
  // The fabric palette only changes the garment. Text has its own color picker.
  function renderPalette(){invalidateIfChanged();changed();}
  $('#palette-toggle').addEventListener('click',()=>{
    const open=$('#fabric-palette').hidden;
    $('#fabric-palette').hidden=!open;
    $('#palette-toggle').setAttribute('aria-expanded',String(open));
  });
  M.onBrandFont=()=>{brandOptionsKey='';renderShirts();};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden)closeModal();});

  // =====================================================================
  // FONTES
  // =====================================================================
  function renderFonts() {
    invalidateIfChanged();
    const el = $('#fonts'); el.innerHTML = '';
    M.FONTS.forEach((f) => el.append(h('button', {
      class: 'font-btn', type: 'button', role: 'radio', 'aria-checked': String(state.escolhas.fonte && state.font === f.id),
      style: `font-family:${f.family};font-weight:${f.weight};font-size:${Math.round(17 * f.k)}px`,
      onclick: () => { if (state.busy||state.refsLoading) return; state.font = f.id; state.escolhas.fonte = true; renderFonts(); },
    }, escHTML(f.name))));
    renderEscolhas();
    changed();
  }

  // ---------- escolhas fixas de "Sua peça" ----------
  const ALVO_ESCOLHA = { modelagem: '#fits', cor: '#fabric-palette', fonte: '#font-options' };
  const NOME_ESCOLHA = { modelagem: 'Escolher a modelagem', cor: 'Escolher a cor da camiseta', fonte: 'Escolher a fonte' };
  function faltantes() {
    const faltam = [];
    if (!state.escolhas.fit) faltam.push('modelagem');
    if (!state.escolhas.cor) faltam.push('cor');
    if (state.fonteObrigatoria && !state.escolhas.fonte) faltam.push('fonte');
    return faltam;
  }
  function marcar(id, estado, texto) { const el = $(id); if (el) { el.dataset.estado = estado; el.textContent = texto; } }
  function renderEscolhas() {
    marcar('#fit-status', state.escolhas.fit ? 'ok' : 'falta', state.escolhas.fit ? 'Escolhida' : 'Escolha');
    marcar('#fabric-status', state.escolhas.cor ? 'ok' : 'falta', state.escolhas.cor ? 'Escolhida' : 'Escolha');
    marcar('#font-status', state.escolhas.fonte ? 'ok' : state.fonteObrigatoria ? 'falta' : 'opcional', state.escolhas.fonte ? 'Escolhida' : state.fonteObrigatoria ? 'Escolha · tem escrita' : 'Só se tiver escrita');
    const faltam = state.pedirEscolhas ? faltantes() : [];
    for (const [item, alvo] of Object.entries(ALVO_ESCOLHA)) $(alvo)?.classList.toggle('escolha-pendente', faltam.includes(item));
    $('#stage-colors')?.classList.toggle('escolha-pendente', faltam.includes('cor'));
    if (state.pedirEscolhas) renderChips();
  }
  // Takes the customer to a missing choice and makes it blink once.
  function irParaEscolha(item) {
    const celular = matchMedia('(max-width:960px)').matches;
    if (item === 'cor' && !celular && $('#fabric-palette').hidden) $('#palette-toggle').click();
    const el = $(item === 'cor' && celular ? '#stage-colors' : ALVO_ESCOLHA[item]); if (!el) return;
    window.MerannoDobras?.abrir(el);
    el.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    el.classList.remove('escolha-piscar'); void el.offsetWidth; el.classList.add('escolha-piscar');
  }

  // =====================================================================
  // SUGESTÕES (carrossel)
  // =====================================================================
  const visibleSuggestions=SUGGESTIONS;
  function renderCarousel() {
    const track=$('#car-track');track.innerHTML='';
    visibleSuggestions.forEach((item,i)=>{
      const ready=!!item.art;
      const card=h(ready?'button':'div',{class:'slide'+(ready?'':' slide--pending'),...(ready?{type:'button',tabindex:i===state.slide?'0':'-1','aria-label':'Usar '+item.name}:{}),'data-house-id':item.id});
      if(item.mockup){const img=h('img',{src:item.mockup,alt:item.name,loading:'lazy'});img.style.cssText='width:100%;height:180px;object-fit:contain';card.append(img);}
      else if(ready){card.innerHTML=M.shirtSVG({fit:'regular',side:'back',fabric:hex(item.fabric)});card._mostrarArte=()=>{if(card._arte)return;card._arte=true;loadHouse(item,true).then(design=>{card.querySelector('svg').outerHTML=M.shirtSVG({fit:'regular',side:'back',fabric:hex(item.fabric),design});}).catch(()=>{card.disabled=true;card.querySelector('.slide__cta').textContent='Arte indisponível';});};}
      else card.append(h('span',{class:'ms','aria-hidden':'true'},'image'));
      const name=h('span',{class:'slide__name'});name.textContent=item.name;card.append(name);
      const caption=h('span',{class:'slide__cta'});caption.textContent=ready?'Aplicar e personalizar':'Aguardando a arte final';card.append(caption);
      if(ready)card.addEventListener('click',()=>applySuggestion(item));track.append(card);
    });
    $('#carousel').hidden=!visibleSuggestions.length;
    $('#carousel').querySelectorAll('.car-arrow').forEach(b=>b.disabled=visibleSuggestions.length<2);
    moveCarousel(0);
    let note=$('#house-note');if(!note){note=h('p',{id:'house-note',class:'house-note'});$('#carousel').after(note);}
    note.textContent='Personalize as costas. A frente sempre leva a marca MERANNO: o nome, a logo ou o símbolo.';
  }
  function moveCarousel(dir) {
    const n=visibleSuggestions.length;if(!n){$('#sugg-count').textContent='0 resultados';return;}
    state.slide=(state.slide+dir+n)%n;
    $('#car-track').style.transform='translateX('+(-state.slide*100)+'%)';
    $('#car-track').querySelectorAll('.slide[data-house-id]').forEach((el,i)=>{if(el.tagName==='BUTTON')el.tabIndex=i===state.slide?0:-1;});
    $('#sugg-count').textContent=(state.slide+1)+' de '+n;
    // The art of the slide in view and of the next one; the others load when the customer gets to them.
    const slides=$('#car-track').querySelectorAll('.slide[data-house-id]');[state.slide,(state.slide+1)%n].forEach(i=>slides[i]?._mostrarArte?.());
  }
  $('#carousel').querySelectorAll('.car-arrow').forEach(b=>b.addEventListener('click',()=>moveCarousel(+b.dataset.dir)));
  let swipeStart=null;
  const houseViewport=$('#carousel .car-viewport');
  houseViewport.addEventListener('pointerdown',e=>{swipeStart={x:e.clientX,y:e.clientY};});
  houseViewport.addEventListener('pointerup',e=>{if(!swipeStart)return;const dx=e.clientX-swipeStart.x,dy=e.clientY-swipeStart.y;swipeStart=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){moveCarousel(dx<0?1:-1);houseViewport.dataset.swiped='true';setTimeout(()=>delete houseViewport.dataset.swiped,0);}});
  houseViewport.addEventListener('pointercancel',()=>{swipeStart=null;});
  houseViewport.addEventListener('click',e=>{if(houseViewport.dataset.swiped){e.preventDefault();e.stopImmediatePropagation();}},true);

  // preview: the carousel shows a light WebP (assets/house/previas); the PNG at print quality loads only when applied.
  async function loadHouse(item,preview){
    const chave=item.id+(preview?':previa':'');
    if(!houseAssets.has(chave))houseAssets.set(chave,(async()=>{
      const response=await fetch(preview?item.art.replace('assets/house/','assets/house/previas/').replace(/\.png$/,'.webp'):item.art);if(!response.ok)throw Error('Não foi possível abrir a arte. Tente novamente.');
      const blob=await response.blob();if(!preview&&blob.type!=='image/png')throw Error('A estampa precisa ser um PNG transparente.');
      const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Não foi possível ler a arte.'));reader.readAsDataURL(blob);});
        const image=new Image();image.src=url;await image.decode();
        const prepared=await window.MerannoProduction.prepareArt(image);
        return {aiImage:prepared.image.src,houseId:item.id,houseName:item.name,placement:'back',prompt:item.description,approvedAt:new Date().toISOString()};
    })().catch(error=>{houseAssets.delete(chave);throw error;}));
    return houseAssets.get(chave);
  }
  function addDownload(message,design){
    const download=h('button',{class:'art-download btn btn--solid',type:'button'});download.textContent='Baixar para produção';
    download.addEventListener('click',async()=>{if(state.busy||state.refsLoading)return;download.disabled=true;try{if(design===state.design)await window.MerannoStudio.preparePrint();await window.MerannoProduction.open({design,brandVisible:state.brandVisible,brand:state.brand,fit:state.fit,fitName:FITS.find(f=>f.id===state.fit).name,fabric:hex(state.palette[0]),fabricName:M.colorById(state.palette[0]).name});}catch(error){toast(error.message);}finally{download.disabled=false;}});message.append(download);
    // The artwork itself is the editing surface; no numeric editor is opened.

  }
  // Phones (owners, 2026-11-30): the chat comes first and the shirt sits below it, so once a print is on the shirt
  // the page goes down to show it. The shirt sits under #es-bar since estudio.js; .stage is empty there.
  function mostrarCamiseta(){if(matchMedia('(max-width:960px)').matches)($('#es-bar')||$('.stage')).scrollIntoView({block:'start',behavior:reduceMotion?'auto':'smooth'});}
  async function applySuggestion(item) {
    if(state.busy||state.refsLoading)return toast('Aguarde a operação atual terminar.');
    invalidateReview();setBusy(true);
    try{
      const design=await loadHouse(item);
      ensureFabric(false);
      state.design={...design};state.deleted=null;state.history=[];state.creativeBrief={};state.suggestions=[];state.chatReady=false;state.restoredPrompt=null;log.innerHTML='';renderAll();
      viewBack.reset();viewFront.reset();
      const msg='“'+item.name+'” aplicada nas costas. Use o editor da peça para mover ou apagar; o chat pode criar variações.';
      const message=pushMsg('ai',msg);addDownload(message,state.design);
      state.history.push({role:'assistant',text:'Estampa selecionada: '+item.name+'. '+msg});
      renderChips();
      if(matchMedia('(max-width:960px)').matches)mostrarCamiseta();else $('#chat-input').focus({preventScroll:true});
    }catch(error){toast(error.message);}finally{setBusy(false);}
  }

  // =====================================================================
  // REFERÊNCIAS
  // =====================================================================
  function referenceColors() {
    return $('#refs-use-colors').checked ? window.MerannoReferences.palette(state.refs) : [];
  }
  function updateReferenceInspiration() {
    const colors = referenceColors();
    if (state.design && !state.design.aiImage && (colors.length || state.design.referenceColors)) {
      state.design.inks = colors.length ? colors : state.palette.slice(1).map(hex);
      state.design.referenceColors = colors.length > 0;
      renderShirts(true);
    }
  }
  function refsFeedback(message, error = false) {
    $('#refs-feedback').textContent = message;
    $('#refs-feedback').classList.toggle('is-error', error);
  }
  function renderRefs() {
    invalidateIfChanged();
    const el = $('#refs'); el.innerHTML = '';
    state.refs.forEach((r, i) => {
      const box = h('div', { class: 'ref' }, `<img src="${r.url}" alt="${escHTML(r.name)}"><span class="ref__name" title="${escHTML(r.name)}">${escHTML(r.name)}</span>`);
      box.append(h('button', {
        class: 'ref__rm', type: 'button', disabled: state.busy || state.refsLoading, 'aria-label': `Remover referência ${i + 1}`,
        onclick: () => {
          if (state.busy || state.refsLoading) return;
          URL.revokeObjectURL(r.url); state.refs = state.refs.filter(ref => ref.id !== r.id);
          renderRefs(); updateReferenceInspiration();
          refsFeedback(state.refs.length ? 'Referência removida. A inspiração foi atualizada.' : 'Envie uma imagem para inspirar sua estampa.');
        },
      }, '<span class="ms">close</span>'));
      el.append(box);
    });
    if (state.refs.length < MAX_REFS) {
      const add = h('button', { class: 'ref-add', type: 'button', disabled: state.busy || state.refsLoading, onclick: () => $('#refs-input').click() },
        `<span class="ms">upload</span>${state.refsLoading ? 'Preparando…' : state.refs.length ? 'Adicionar' : 'Enviar referências'}`);
      el.append(add);
      for (let k = state.refs.length + 1; k < MAX_REFS; k++) el.append(h('div', { class: 'ref-slot', 'aria-hidden': 'true' }));
    }
    $('#refs-count').textContent = `${state.refs.length} de ${MAX_REFS}`;
    $('#ref-direction').hidden = !state.refs.length;
    $('#ref-colors').innerHTML = window.MerannoReferences.palette(state.refs).map(color => `<span style="background:${color}" title="${color}" aria-label="Cor ${color}" role="img"></span>`).join('');
    $('#refs-apply').disabled = state.busy || state.refsLoading;
    $('#refs-notes').disabled = state.busy || state.refsLoading;
    $('#refs-use-colors').disabled = state.busy || state.refsLoading;
    $('.send-btn').disabled = (state.busy || state.refsLoading) && !geracao;
    $('#prefs-reset').disabled = state.busy || state.refsLoading;
    $('#refs').setAttribute('aria-busy', String(state.refsLoading));
    changed();
  }
  async function addRefs(files) {
    if (state.busy || state.refsLoading) return toast('Aguarde a operação atual terminar.');
    if (!files.length) return;
    state.refsLoading = true; renderRefs();
    refsFeedback('Preparando imagens e extraindo as cores…');
    const errors = []; let added = 0;
    try {
      for (const file of [...files]) {
        if (state.refs.length >= MAX_REFS) { errors.push('Cabem até 3 referências. Remova uma para trocar.'); break; }
        const fingerprint = [file.name, file.size, file.lastModified].join(':');
        if (state.refs.some(ref => ref.fingerprint === fingerprint)) { errors.push('Essa imagem já foi adicionada.'); continue; }
        try { state.refs.push(await window.MerannoReferences.prepare(file)); added++; }
        catch (error) { errors.push(error.message); }
      }
      updateReferenceInspiration();
    } finally {
      state.refsLoading = false; renderRefs();
      const success = added ? `${added} referência(s) pronta(s) para orientar a conversa e o próximo prompt.` : '';
      refsFeedback([success, ...new Set(errors)].filter(Boolean).join(' '), errors.length > 0);
    }
    // Owners, 2026-12-22: attaching references is enough to go on; no need to write. What is in the field goes with
    // them; otherwise the assistant reads the images and draws its own conclusions.
    if (added) {
      const field = $('#chat-input'), typed = field.value.trim();
      const text = typed || (added === 1 ? 'Anexei uma referência.' : 'Anexei ' + added + ' referências.') + ' Tire as suas conclusões a partir delas e siga com a criação.';
      if (await send(text) && typed && field.value.trim() === typed) { field.value = ''; field.dispatchEvent(new Event('input')); }
    }
  }
  $('#refs-input').addEventListener('change', (e) => { addRefs(e.target.files); e.target.value = ''; });
  ['dragenter', 'dragover'].forEach(event => $('#refs').addEventListener(event, e => {
    e.preventDefault(); $('#refs').classList.add('is-over');
  }));
  $('#refs').addEventListener('dragleave', e => { if (!$('#refs').contains(e.relatedTarget)) $('#refs').classList.remove('is-over'); });
  $('#refs').addEventListener('drop', e => {
    e.preventDefault(); $('#refs').classList.remove('is-over'); addRefs(e.dataTransfer.files);
  });
  document.addEventListener('paste', e => {
    if (e.clipboardData?.files.length) { e.preventDefault(); addRefs(e.clipboardData.files); }
  });
  // Do not let a missed drop navigate away from the unsaved creation.
  ['dragover', 'drop'].forEach(event => document.addEventListener(event, e => {
    if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault();
  }));
  $('#refs-use-colors').addEventListener('change', () => {
    invalidateIfChanged();
    updateReferenceInspiration();
    refsFeedback($('#refs-use-colors').checked ? 'As cores das referências estão ativas.' : 'A estampa usará as cores escolhidas na paleta.');
    changed();
  });
  $('#refs-notes').addEventListener('input', () => { invalidateIfChanged(); changed(); });
  document.addEventListener('meranno:connection', invalidateReview);
  $('#refs-apply').addEventListener('click', () => {
    if (state.refs.length) send($('#refs-notes').value.trim() || 'Use as cores das minhas referências como base');
  });

  // =====================================================================
  // CHAT
  // =====================================================================
  const log = $('#chat-log');
  const INTRO = 'Qual é a ideia da sua estampa? Pode ser só um começo.';
  // 2026-12-10: fewer words. 'Tenho uma referência' opens the file picker instead of sending text.
  const CHIPS = ['Tenho uma frase', 'Tenho uma referência', 'Me dê ideias'];
  const REF_CHIP = 'Tenho uma referência';

  function pushMsg(kind, text, prompt) {
    const li = h('li', { class: `msg msg--${kind}` });
    li.textContent = text;
    if (prompt) {
      const d = h('details', { class: 'msg__prompt' });
      d.append(h('summary', {}, '<span class="ms">chevron_right</span>Ver direção da criação'));
      const box = h('div'); box.textContent = prompt; d.append(box);
      li.append(d);
    }
    log.append(li);
    log.scrollTop = log.scrollHeight;
    renderChips();
    changed();
    return li;
  }
  function typing() {
    const li = h('li', { class: 'msg msg--ai', 'aria-label': 'Escrevendo' }, '<span class="typing"><i></i><i></i><i></i></span>');
    log.append(li); log.scrollTop = log.scrollHeight;
    return li;
  }
  function renderChips() {
    const el = $('#chat-chips'); el.innerHTML = '';
    if(state.chatReady)return;
    if(state.pedirEscolhas){
      const faltam=faltantes();
      if(faltam.length)faltam.forEach(item=>el.append(h('button',{class:'chip chip--escolha',type:'button',onclick:()=>irParaEscolha(item)},escHTML(NOME_ESCOLHA[item]))));
      else el.append(h('button',{class:'chip chip--escolha',type:'button',disabled:state.busy,onclick:()=>send('Pronto, já escolhi em “Sua peça”. Pode preparar o prompt.')},'Pronto, já escolhi'));
      return;
    }
    const choices=state.history.length?state.suggestions:CHIPS;
    choices.forEach(c=>el.append(h('button',{class:'chip',type:'button',disabled:state.busy,onclick:()=>(!state.history.length&&c===REF_CHIP)?$('#refs-input').click():send(c)},escHTML(c))));
    el.append(h('button',{class:'chip',type:'button',disabled:state.busy,id:'chat-attach-reference',onclick:()=>$('#refs-input').click()},'📎 Anexar referência'));
  }
  function resetChat() {
    invalidateReview();
    state.design = null;
    state.restoredPrompt = null;
    state.history=[];state.creativeBrief={};state.suggestions=[];state.chatReady=false;state.pedirEscolhas=false;state.fonteObrigatoria=false;
    log.innerHTML = '';
    pushMsg('ai', INTRO);
    renderShirts();
  }

  function setBusy(on,allowText=false) {
    state.busy = on;
    $('.prefs').inert = on&&!allowText;
    $('#connect-ai').disabled = on;
    $('.send-btn').disabled = on && !geracao;
    $('#chat-reset').disabled = on;
    $('#prefs-reset').disabled = on || state.refsLoading;
    renderRefs();renderChips();
  }

  // Conversation and image generation are separate actions and separate endpoints.
  function prefsSummary() {
    return {marcaFrontal:state.brandVisible,tipoMarca:state.brand.kind,marca:M.brandLabel(state.brand),fit: FITS.find(f=>f.id===state.fit).name,
      malha: M.colorById(state.palette[0]).name + ' ' + hex(state.palette[0]),
      coresDasReferencias: referenceColors(),
      escolhas: { modelagem: state.escolhas.fit ? FITS.find(f=>f.id===state.fit).name : null, corDaCamiseta: state.escolhas.cor ? M.colorById(state.palette[0]).name : null, fonte: state.escolhas.fonte ? M.fontById(state.font).name : null },
      fontesDisponiveis: M.FONTS.map(f=>f.name),
      estampaDaCasa:state.design?.houseId||null, frenteFixa:!!state.design?.houseId,
      arteAtual:state.design?.aiImage?'A primeira imagem é a arte atual das costas. Edite apenas o que o cliente pedir, preservando os demais elementos.':null,
      orientacaoReferencias: state.refs.length ? $('#refs-notes').value.trim() : '',
      usarCoresDasReferencias: $('#refs-use-colors').checked};
  }
  // The front mark is not part of the art: changing it keeps an approved prompt.
  function fingerprint() { const {tipoMarca,marca,...prefs}=prefsSummary(); return JSON.stringify([prefs,state.refs.map(r=>r.id),state.design?.aiImage]); }
  function invalidateReview() {
    const review=state.review;if(!review)return;
    state.restoredPrompt={prompt:review.element.querySelector('textarea').value,placement:review.element.querySelector('select').value};
    review.element.classList.add('review-expired');
    review.element.querySelectorAll('button,textarea,select').forEach(el=>el.disabled=true);
    review.status.textContent='Esta revisão foi substituída. Continue a conversa para montar um novo prompt.';
    state.review=null;
  }
  function invalidateIfChanged() { if(state.review && state.review.fingerprint!==fingerprint())invalidateReview(); }
  async function requestContext() {
    const references=await Promise.all(state.refs.map(async ref=>{
      if(ref.dataURL)return ref.dataURL;
      const bitmap=await createImageBitmap(ref.file);
      try {
        const canvas=document.createElement('canvas');const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
        canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
        const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
        ref.dataURL=canvas.toDataURL('image/jpeg',.88);
      } finally {bitmap.close();}
      return ref.dataURL;
    }));
    if(state.design?.aiImage){
      const image=new Image();image.src=state.design.aiImage;await image.decode();
      const canvas=document.createElement('canvas'),ratio=Math.min(1,1280/Math.max(image.width,image.height));
      canvas.width=Math.round(image.width*ratio);canvas.height=Math.round(image.height*ratio);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      references.unshift(canvas.toDataURL('image/webp',.92));
    }
    return {preferences:prefsSummary(),references,brief:structuredClone(state.creativeBrief)};
  }
  function showReview(result,context) {
    invalidateReview();
    state.restoredPrompt = null;
    const element=h('li',{class:'prompt-review'});
    const title=h('h3');title.textContent='Confira sua estampa';
    const intro=h('p');intro.textContent='Edite se quiser. Só geramos após sua aprovação. '+(limiteHoje&&!limiteHoje.equipe?'Você tem '+Math.max(0,limiteHoje.limite-limiteHoje.usadas)+' de '+limiteHoje.limite+' criações hoje, então confira tudo antes de aprovar.':'Confira tudo antes de aprovar.');
    const escolhidas=context.preferences.escolhas||{};
    const resumo=h('p',{class:'review-escolhas'});resumo.textContent=['Camiseta '+[escolhidas.modelagem,escolhidas.corDaCamiseta].filter(Boolean).join(' · '),result.draft.fonte?'Fonte da escrita: '+result.draft.fonte:'Sem escrita'].join(' · ');
    const id='prompt-'+crypto.randomUUID();
    const label=h('label',{for:id});label.textContent='Prompt da estampa';
    const area=h('textarea',{id,maxlength:'7000','aria-label':'Prompt final para aprovação'});area.value=result.draft.prompt;
    const placementLabel=h('label',{for:id+'-side'});placementLabel.textContent='Aplicar a arte em';
    const placement=h('select',{id:id+'-side'});
    (state.design?.houseId?[['back','Costas · frente fixa']]:[['back','Costas · padrão'],['front','Frente'],['both','Frente e costas (mesma arte)']]).forEach(([value,text])=>{const opt=h('option',{value});opt.textContent=text;placement.append(opt);});placement.value=result.draft.placement || 'back';
    const brandNote=h('p',{class:'brand-note'});brandNote.textContent='A frente sempre leva a marca MERANNO escolhida nas opções da camiseta. A prévia e os arquivos passarão por revisão humana antes da produção.';
    const status=h('p',{class:'review-status',role:'status','aria-live':'polite'});
    status.textContent='Aguardando sua aprovação.';
    const save=h('button',{class:'btn btn--ghost',type:'button',hidden:true});save.textContent='Salvar revisão do prompt';
    const approve=h('button',{class:'btn btn--solid',type:'button'});approve.textContent='Aprovar prompt e gerar prévia';
    element.append(title,intro,resumo,label,area,placementLabel,placement,brandNote,status,save,approve);log.append(element);
    const review={element,status,context,fingerprint:fingerprint(),draft:result.draft,token:result.reviewToken,approve};state.review=review;
    const dirty=()=>{approve.disabled=true;save.hidden=false;status.textContent='Você alterou o prompt. Salve a revisão antes de aprovar.';};
    area.addEventListener('input',()=>{dirty();changed();});placement.addEventListener('change',()=>{dirty();changed();});
    save.addEventListener('click',async()=>{
      if(state.busy || state.review!==review)return;
      setBusy(true);save.disabled=true;area.disabled=true;placement.disabled=true;
      try{
        const update=await window.MerannoAI.call('review',{...context,reviewToken:review.token,draft:{prompt:area.value.trim(),placement:placement.value,aspectRatio:review.draft.aspectRatio,fonte:review.draft.fonte??null}});
        review.draft=update.draft;review.token=update.reviewToken;save.hidden=true;approve.disabled=false;status.textContent='Revisão salva. Confira e aprove para gerar.';
      }catch(error){status.textContent=error.message;}
      finally{save.disabled=false;area.disabled=false;placement.disabled=false;setBusy(false);}
    });
    approve.addEventListener('click',async()=>{
      if(state.busy || state.review!==review)return;
      invalidateIfChanged();if(state.review!==review)return;
      if(!window.MerannoAI.ensure())return;
      setBusy(true);setGenerating(true);approve.disabled=true;area.disabled=true;placement.disabled=true;save.disabled=true;
      status.textContent='Gerando a estampa aprovada. Isso pode levar alguns minutos.';
      try{
        const result=await window.MerannoAI.generate({...context,reviewToken:review.token,draft:review.draft,approved:true},message=>{status.textContent=message;});
        const generatedImage=new Image();generatedImage.src=result.image;await generatedImage.decode();await MerannoProduction.prepareArt(generatedImage);
        state.design={houseId:state.design?.houseId,houseName:state.design?.houseName,layout:state.design?.layout,layouts:structuredClone(state.design?.layouts||{}),aiImage:result.image,placement:state.design?.houseId?'back':result.placement,prompt:review.draft.prompt,approvedAt:new Date().toISOString(),costUSD:result.costUSD};state.review=null;
        renderShirts(true);status.textContent='Estampa criada e aplicada na prévia da camiseta.';approve.textContent='Prévia gerada';
        const completedDesign=state.design;
        const message=pushMsg('ai','Sua prévia está pronta. Arraste a arte ou ajuste tamanho e posição no editor. A produção depende de revisão humana.');
        if(typeof result.costUSD==='number') {const cost=h('p',{class:'generation-cost'});cost.textContent='Custo da imagem: '+new Intl.NumberFormat('pt-BR',{style:'currency',currency:'USD',minimumFractionDigits:4}).format(result.costUSD)+' · conversa à parte';message.append(cost);}
        addDownload(message,completedDesign);mostrarCamiseta();
        state.history.push({role:'assistant',text:'Estampa gerada após aprovação. Prompt usado: '+review.draft.prompt});
      }catch(error){status.textContent=error?.name==='AbortError'?'Criação cancelada. Você pode ajustar o pedido e criar de novo.':error.message;approve.disabled=false;area.disabled=false;placement.disabled=false;save.disabled=false;}
      finally{setGenerating(false);setBusy(false);}
    });
    log.scrollTop=log.scrollHeight;
  }
  async function send(text) {
    text=text.trim();if(!text || state.busy)return false;
    if(text.length>6000){toast('Envie uma mensagem com até 6.000 caracteres.');return false;}
    if(state.refsLoading){toast('Aguarde as referências terminarem de carregar.');return false;}
    await window.MerannoAI.ready;if(!window.MerannoAI.ensure())return false;
    invalidateReview();state.chatReady=false;setBusy(true);pushMsg('user',text);
    setGenerating(true);
    const message={role:'user',text};state.history.push(message);const tp=typing();
    try{
      const context=await requestContext();
      const result=await window.MerannoAI.call('chat',{...context,messages:state.history});
      state.creativeBrief=result.brief||state.creativeBrief;state.chatReady=result.ready===true;state.suggestions=Array.isArray(result.suggestions)?result.suggestions:[];
      if(typeof result.fonteObrigatoria==='boolean')state.fonteObrigatoria=result.fonteObrigatoria;
      state.pedirEscolhas=Array.isArray(result.pendencias)&&result.pendencias.length>0;
      tp.remove();pushMsg('ai',result.reply);state.history.push({role:'assistant',text:result.reply+(result.ready?'\nPrompt proposto: '+result.draft.prompt:'')});
      renderEscolhas();
      if(state.pedirEscolhas)irParaEscolha(faltantes()[0]||result.pendencias[0]);
      if(result.ready){showReview(result,context);if(state.autoGerar&&state.review?.approve)setTimeout(()=>{if(!state.busy&&!state.review?.approve.disabled)state.review?.approve.click();},0);}
      return true;
    }catch(error){tp.remove();state.history.pop();if(error?.name==='AbortError'){pushMsg('note','Cancelado. Você pode mudar o pedido e mandar de novo.');return false;}const errorMessage=pushMsg('note',error.message);const retry=h('button',{class:'chip',type:'button'});retry.textContent='Tentar novamente';retry.addEventListener('click',()=>{if(!state.busy){retry.disabled=true;send(text);}});errorMessage.append(document.createElement('br'),retry);return false;}
    finally{setGenerating(false);setBusy(false);}
  }

  const input = $('#chat-input');
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(140, input.scrollHeight) + 'px'; input.style.overflowY = input.scrollHeight > 140 ? 'auto' : 'hidden'; };
  input.addEventListener('input', () => { grow(); changed(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#chat-form').requestSubmit(); }
  });
  $('#chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.busy || state.refsLoading) return;
    const v = input.value;
    // "Criar" with nothing written (owners, 2026-12-22: "só quero clicar em criar e ir"): a prompt ready to approve is
    // generated; a conversation or references already there go on to the prompt.
    if (!v.trim()) {
      if (state.review?.approve && !state.review.approve.disabled) { state.review.approve.click(); return; }
      if (state.history.length || state.refs.length || state.restoredPrompt) { state.autoGerar = true; send('Pode criar a estampa com o que já combinamos, sem mais perguntas.').finally(() => { state.autoGerar = false; }); return; }
      toast('Descreva a sua ideia ou toque em ＋ para enviar uma imagem.'); input.focus(); return;
    }
    send(v).then(sent => { if (sent && input.value === v) { input.value = ''; grow(); changed(); } });
  });

  // ---------- reset do chat (com confirmação) ----------
  let lastFocus = null;
  const TEXTO_MODAL = $('#modal-text').textContent;
  function openModal() {
    lastFocus = document.activeElement;
    // Already saved in Minhas estampas (owners, 2026-12-22): only "Nova estampa" or "Restaurar padrões".
    const salva = !!window.MerannoSalva?.();
    $('#modal-text').textContent = salva ? 'Esta estampa já está salva em Minhas estampas. Comece uma nova ou volte a peça para os padrões.' : TEXTO_MODAL;
    $('#modal-save').hidden = salva; $('#modal-restore').hidden = !salva;
    $('#modal-confirm').textContent = salva ? 'Nova estampa' : 'Começar sem salvar';
    $('#modal').hidden = false; $('#modal-cancel').focus();
  }
  $('#modal-restore').addEventListener('click', () => { closeModal(); $('#prefs-reset').click(); });
  function closeModal() { $('#modal').hidden = true; lastFocus?.focus?.(); }
  $('#chat-reset').addEventListener('click', openModal);
  $('#modal-cancel').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  $('#modal-confirm').addEventListener('click', () => { closeModal(); resetChat(); toast('Nova estampa. Suas escolhas da peça continuam.'); });
  $('#modal').addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...$('#modal').querySelectorAll('button:not([hidden])')];
    const i = f.indexOf(document.activeElement);
    e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  });

  // ---------- reset das preferências ----------
  $('#prefs-reset').addEventListener('click', () => {
    if (state.busy || state.refsLoading) return;
    invalidateReview();state.design=null;state.semEstampa=false;state.brandVisible=true;state.deleted=null;state.history=[];state.creativeBrief={};state.suggestions=[];state.chatReady=false;state.restoredPrompt=null;
    log.innerHTML='';input.value='';grow();
    state.fit = DEFAULTS.fit; state.palette = ['offwhite',...DEFAULTS.palette.slice(1)]; state.font = DEFAULTS.font; state.escolhas = { fit: true, cor: true, fonte: false }; state.brand = M.frontBrand();
    viewBack.reset();viewFront.reset();
    state.refs.forEach((r) => URL.revokeObjectURL(r.url)); state.refs = [];
    $('#refs-notes').value = ''; $('#refs-use-colors').checked = true;
    updateReferenceInspiration();
    refsFeedback('Arraste as imagens para cá ou clique para escolher.');
    state.adding = false;
    renderAll();
    toast('Camiseta branca e sem aplicações.');
  });

  function renderAll() { renderFits(); renderFabricColors(); renderPalette(); renderFonts(); renderRefs(); renderShirts(); }
  window.MerannoStudio = {
    async commitManual(design,check=true,allowText=false){
      if(state.busy||state.refsLoading)throw Error('Aguarde a operação atual.');
      setBusy(true,allowText);try{if(design&&check)await moderateImage(design.aiImage,'Estampa manual, incluindo os textos visíveis.');invalidateReview();state.restoredPrompt=null;state.design=design;state.editPart='back';renderShirts();}finally{setBusy(false);}
    },

    getEditState:()=>({busy:state.busy||state.refsLoading,semEstampa:state.semEstampa&&!state.design,brandVisible:state.brandVisible,brand:state.brand,editPart:state.editPart,design:state.design,canUndo:!!state.deleted}),
    deletePart(part){
      if(state.busy||state.refsLoading||part==='brand'||!part)return;
      state.deleted={design:structuredClone(state.design),brandVisible:state.brandVisible};invalidateReview();state.restoredPrompt=null;
      if(part==='brand')state.brandVisible=true;
      else if(state.design?.placement==='both')state.design={...state.design,placement:part==='back'?'front':'back'};
      else state.design=null;
      document.querySelectorAll('.art-download,.art-adjust').forEach(el=>el.remove());renderShirts();
    },
    // The plain back: the print comes off (undo brings it back), the front keeps the MERANNO mark, as always.
    semEstampa(){
      if(state.busy||state.refsLoading)return false;
      if(state.design){state.deleted={design:structuredClone(state.design),brandVisible:state.brandVisible};invalidateReview();state.restoredPrompt=null;state.design=null;document.querySelectorAll('.art-download,.art-adjust,.art-comprar').forEach(el=>el.remove());}
      state.semEstampa=true;state.brandVisible=true;state.editPart='back';
      renderShirts();return true;
    },
    undoDelete(){if(!state.deleted||state.busy||state.refsLoading)return;invalidateReview();Object.assign(state,state.deleted);state.deleted=null;renderShirts();},
    showBrand(){this.setBrandVisible(true);},
    setBrandVisible(){state.brandVisible=true;renderShirts();},
    async uploadArt(file){
      if(state.busy||state.refsLoading)return;if(!file||file.type!=='image/png'||file.size>9000000)throw Error('Envie um PNG transparente de até 9 MB.');
      setBusy(true);try{const url=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Não foi possível ler a arte.'));r.readAsDataURL(file);});
      await moderateImage(url,'Arte enviada para estampa');
      const image=new Image();image.src=url;await image.decode();MerannoLayout.dimensions({width:image.naturalWidth,height:image.naturalHeight});await MerannoProduction.prepareArt(image);
      invalidateReview();state.restoredPrompt=null;state.design={aiImage:url,placement:'back',houseName:file.name.slice(0,100),prompt:''};state.deleted=null;renderShirts();
      }finally{setBusy(false);}
    },
    async downloadCurrent(){if(!state.design||state.busy||state.refsLoading)return;try{await this.preparePrint();await MerannoProduction.open({design:state.design,brandVisible:state.brandVisible,brand:state.brand,fit:state.fit,fitName:FITS.find(f=>f.id===state.fit).name,fabric:hex(state.palette[0]),fabricName:M.colorById(state.palette[0]).name});}catch(error){toast(error.message);}},
    getState: () => ({ busy:state.busy||state.refsLoading, hasDesign:!!state.design&&!state.design.manualHidden, reopened:!!state.design&&state.design===state.reopenedDesign, name:state.design?.houseName||'Minha criação' }),
    setEditPart(part){if(!['back','front','brand'].includes(part)||state.editPart===part)return;state.editPart=part;changed();},
    // The colours of the parts of a house print that has them (house-colors.js; owners, 2026-12-07: Vodka & Friends with
    // the phrase and the drink each in its own colour). Only the colours change: the art keeps its size and its place.
    async setHouseColors(pedidas){
      const C=window.MerannoHouseColors,design=state.design,item=design?.houseId&&!design.manualLayers&&(window.MerannoHousePrints||[]).find(p=>p.id===design.houseId);
      if(state.busy||state.refsLoading||!item||!C?.coloriveis(item).length)return false;
      const cores=C.normalizar(item,pedidas),mudou=C.mudou(item,cores);setBusy(true);
      try{
        let aiImage;
        if(mudou){const image=new Image();image.src=await C.compor(item,cores);await image.decode();aiImage=(await window.MerannoProduction.prepareArt(image)).image.src;}
        else aiImage=(await loadHouse(item)).aiImage;
        if(state.design!==design)return false;
        design.aiImage=aiImage;if(mudou)design.houseColors={...cores};else delete design.houseColors;
        renderShirts();return true;
      }catch(error){toast(error.message);return false;}finally{setBusy(false);changed();}
    },
    setPlacement(placement){if(state.busy||!state.design||state.design.houseId||!['back','front','both'].includes(placement))return;state.design.placement=placement;state.editPart=placement==='front'?'front':'back';invalidateReview();renderShirts();},
    // The front mark: name, logo or symbol, the name's font and the colour (owners, 2026-12-06). It doesn't touch the
    // print, so an approved prompt stays valid. The front comes into view, to see the change.
    async setBrand(choice){
      if(state.busy||state.refsLoading)return;
      // Same mark in another colour keeps its place and size; another mark (or font) keeps its place, at its own size.
      const prev=state.brand,next={kind:prev.kind,font:prev.font,color:prev.color,...choice},turn=++brandTurn;
      next.layout=next.kind===prev.kind&&next.font===prev.font?prev.layout:{offsetXCM:prev.layout.offsetXCM,offsetYCM:prev.layout.offsetYCM};
      if(next.kind==='wordmark')await M.loadBrandFont(next.font);
      if(turn!==brandTurn)return;
      state.brand=M.frontBrand(next);state.brandVisible=true;
      if(document.body.dataset.editorSide!=='front')document.querySelector('button[data-side=front]')?.click();
      renderShirts();
    },
    getPrintState(){
      const part=state.editPart;
      if(part==='brand')return {part,busy:state.busy||state.refsLoading,source:state.brandVisible?M.brandSource(hex(state.palette[0]),state.brand):null,layout:MerannoLayout.normalize(state.brand.layout,state.brand.dimensions),dimensions:state.brand.dimensions,bounds:{x:0,y:0,...state.brand.dimensions},placement:'front'};
      const exists=state.design&&(state.design.placement===part||state.design.placement==='both');
      return {part,busy:state.busy||state.refsLoading,source:exists?state.design.aiImage:null,placement:state.design?.placement||'back',layout:state.design?.layouts?.[part]||(part==='back'?state.design?.layout:null),dimensions:state.design?.artDimensions||null,bounds:state.design?.printBounds||null};
    },
    async preparePrint(){
      if(state.busy||state.refsLoading||!state.design?.aiImage)return null;const design=state.design,geometry=await inspectPrint(design.aiImage);
      if(state.design!==design||state.busy||state.refsLoading)return null;
      const before=JSON.stringify(design.layouts);design.layouts=design.layouts||{};
      for(const side of ['back','front'])if(design.placement===side||design.placement==='both')design.layouts[side]=MerannoLayout.normalize(design.layouts[side]||(side==='back'?design.layout:null)||MerannoLayout.initial(geometry.dims,geometry.bounds),geometry.bounds);
      design.artDimensions=geometry.dims;design.printBounds=geometry.bounds;design.layout=design.layouts.back||design.layouts.front;
      if(JSON.stringify(design.layouts)!==before)renderShirts();return {transparent:geometry.transparent};
    },
    // live: a step of a drag (direct-editor.js). Only the drawing moves; the last step is sent again without it.
    setPrintLayout(value,part=state.editPart,live=false){
      if(state.busy||state.refsLoading)return false;
      // The front mark moves and resizes in the same area as the prints (owners, 2026-12-06).
      if(part==='brand'){if(!state.brandVisible)return false;state.brand={...state.brand,layout:M.brandLayout(state.brand,value)};if(moveBrand(live)){if(!live)changed();}else renderShirts();return true;}
      if(!state.design?.artDimensions)return false;state.design.layouts=state.design.layouts||{};state.design.layouts[part]=MerannoLayout.normalize(value,state.design.printBounds||state.design.artDimensions);state.design.layout=state.design.layouts.back||state.design.layouts.front;if(movePrint(part,live)){if(!live){invalidateIfChanged();changed();}}else renderShirts();return true;
    },
    async snapshot() {
      const captured={version:1,creativeBrief:structuredClone(state.creativeBrief),brandVisible:state.brandVisible,brand:state.brand,fit:state.fit,palette:[...state.palette],font:state.font,escolhas:{...state.escolhas},fonteObrigatoria:state.fonteObrigatoria,design:structuredClone(state.design),history:structuredClone(state.history),referenceNotes:$('#refs-notes').value,useReferenceColors:$('#refs-use-colors').checked,messageDraft:input.value};
      const sourceRefs=[...state.refs];
      let reviewDraft=state.restoredPrompt?{...state.restoredPrompt}:null;
      if(state.review)reviewDraft={prompt:state.review.element.querySelector('textarea').value,placement:state.review.element.querySelector('select').value};
      const refs=await Promise.all(sourceRefs.map(async ref=>{
        if(!ref.savedDataURL)ref.savedDataURL=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Não foi possível salvar uma referência.'));reader.readAsDataURL(ref.file);});
        return {name:ref.name,dataURL:ref.savedDataURL};
      }));
      return MerannoSnapshot.normalize({...captured,refs,reviewDraft});
    },
    async restore(raw) {
      if(state.busy||state.refsLoading)throw Error('Aguarde a operação atual terminar.');
      const snapshot=MerannoSnapshot.normalize(raw),prepared=[];setBusy(true);
      try {
        for(const ref of snapshot.refs){const blob=await(await fetch(ref.dataURL)).blob(),item=await MerannoReferences.prepare(new File([blob],ref.name,{type:blob.type}));item.savedDataURL=ref.dataURL;prepared.push(item);}
        invalidateReview();state.refs.forEach(ref=>URL.revokeObjectURL(ref.url));
        if(snapshot.brand.kind==='wordmark')await M.loadBrandFont(snapshot.brand.font);
        state.brand=M.frontBrand(snapshot.brand);state.editPart="back";state.brandVisible=true;state.deleted=null;state.fit=snapshot.fit;state.palette=[...snapshot.palette];state.font=snapshot.font;state.escolhas={...snapshot.escolhas};state.fonteObrigatoria=snapshot.fonteObrigatoria;state.pedirEscolhas=false;state.design=snapshot.design;state.refs=prepared;state.history=snapshot.history;state.creativeBrief=snapshot.creativeBrief||{};state.suggestions=[];state.chatReady=false;state.restoredPrompt=snapshot.reviewDraft;
        $('#refs-notes').value=snapshot.referenceNotes;$('#refs-use-colors').checked=snapshot.useReferenceColors;input.value=snapshot.messageDraft;grow();
        log.innerHTML='';for(const msg of state.history)pushMsg(msg.role==='user'?'user':'ai',msg.text);if(!state.history.length)pushMsg('ai',INTRO);
        if(state.restoredPrompt){const note=pushMsg('note','Prompt salvo. Peça uma nova revisão no chat antes de gerar.');note.classList.add('saved-prompt');const area=h('textarea',{'aria-label':'Prompt salvo para retomar',readonly:true});area.value=state.restoredPrompt.prompt;note.append(area);}
        if(state.design){const note=pushMsg('ai','Sua estampa foi recuperada. Você pode continuar a criação.');addDownload(note,state.design);}
        renderAll();renderChips();viewBack.reset();viewFront.reset();
      } catch(error) { if(state.refs!==prepared)prepared.forEach(ref=>URL.revokeObjectURL(ref.url));throw error; }
      finally {state.reopenedDesign=state.design;setBusy(false);changed();}
    },
    toast,
  };

  // ---------- início ----------
  renderAll();
  renderCarousel();
  pushMsg('ai', INTRO);
  addEventListener('resize', () => { viewBack.refresh();viewFront.refresh(); });
})();
