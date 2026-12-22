/* Photographic garment surfaces. Original image alpha and cotton detail are preserved. */
(() => {
  'use strict';
  const M = window.MERANNO;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let sequence = 0;
  // Shared camera scale, with fit-specific physical proportions and aligned collars.
  const GARMENTS = {
    regular: { sx: .43, sy: .33, top: 67, back: [129, 96, 142, 170.4], front: [218, 101, 62, 31] },
    oversized: { sx: .49, sy: .38564, top: 92, back: [120, 100, 160, 192], front: [220, 109, 66, 33] },
    boxy: { sx: .49, sy: .42523, top: 187, back: [126, 94, 148, 177.6], front: [220, 101, 64, 32] },
  };
  function tintTable(channel) {
    const c = channel / 255;
    return Array.from({ length: 17 }, (_, i) => {
      const light = i / 16;
      const diffuse = c * Math.pow(light / .82, 1.7);
      const reflected = (1 - c) * Math.max(0, light - .55) * .24;
      return Math.min(1, diffuse + reflected).toFixed(4);
    }).join(' ');
  }
  // Real centimetres on the tee (owners, 2026-12-07: "onde vai ficar a estampa ... tem que ficar exatamente igual na vida
  // real"). FOTO is where the tee sits on each photo, in pixels of its 768-wide half (docs/medir-camisetas.py measures
  // it; run it again when a photo changes): the centre line, the top of the collar, the chest just under the sleeves
  // and the hem. MEDIDA_M is the Remix size M of that cut (remixondemand.com/catalogo, read 2026-12-07; the same chart
  // is in src/lib/personalizador/medidas-camiseta.ts). The photo is drawn sx wide and sy tall per pixel, so a
  // centimetre across the chest is `cm` SVG units and a centimetre down the tee `cmAltura` (the two match since
  // 2026-12-14: sy below draws each photo in the proportions of its size M).
  // The print area, 36 × 45 cm, is centred on the tee. On the back it starts 9 cm under the lower seam of the collar,
  // as the Remix prints (Orientações finais, Nov 2026); `costura` is that seam, in pixels under the top of the collar.
  // On the front it starts AREA_TOPO.front cm under the top of the shoulder by the collar.
  // Owners, 2026-12-14 ("ela fica pequena na camiseta"): the chest is the body's width just under the sleeves (it was
  // the narrowest row of the body, up to 16 % less), and sy draws each photo in the real proportions of its size M, so a
  // centimetre is the same across and down the tee.
  const FOTO = {
    regular: { front: { centro: 397, topo: 67, peito: 423, barra: 959 }, back: { centro: 376, topo: 73, peito: 414, barra: 958, costura: 36 } },
    oversized: { front: { centro: 388.5, topo: 92, peito: 500, barra: 943 }, back: { centro: 379.5, topo: 95, peito: 500, barra: 942, costura: 38 } },
    boxy: { front: { centro: 389, topo: 187, peito: 492, barra: 834 }, back: { centro: 378, topo: 188, peito: 483, barra: 833, costura: 40 } },
  };
  const CONTORNO = { regular: [14, 764, 66, 960], oversized: [3, 765, 92, 943], boxy: [10, 757, 186, 834] };
  const MEDIDA_M = { regular: { peito: 53, comprimento: 73 }, oversized: { peito: 55, comprimento: 73.5 }, boxy: { peito: 60, comprimento: 69 } };
  const AREA_TOPO = { back: 9, front: 10 };
  for (const [key, garment] of Object.entries(GARMENTS)) {
    const foto = FOTO[key], medida = MEDIDA_M[key];
    // Owners, 2026-12-15 ("muito achatada"): the regular tee is drawn a little taller than its exact proportion, and
    // every tee is centred in the 400 × 414 frame instead of pinned to the top.
    garment.y0 = Math.round((414 - (Math.max(foto.front.barra, foto.back.barra) - garment.top) * garment.sy) / 2);
    garment.cmAltura = (foto.front.barra - foto.front.topo + foto.back.barra - foto.back.topo) / 2 * garment.sy / medida.comprimento;
    // Owners, 2026-12-22 ("a estampa tá ficando muito pequena na camiseta"): prints follow the scale down the tee. The
    // regular tee is drawn taller than its proportion (see y0), so the chest's scale made its prints about 15 % too short.
    garment.cm = garment.cmAltura;
    garment.areas = {};
    for (const side of ['front', 'back']) {
      const f = foto[side];
      const topo = garment.y0 + (f.topo - garment.top) * garment.sy + (side === 'back' ? f.costura * garment.sy : 0);
      garment.areas[side] = [200 + (f.centro - 384) * garment.sx - 18 * garment.cm, topo + AREA_TOPO[side] * garment.cmAltura, 36 * garment.cm, 45 * garment.cm];
    }
    garment.back = garment.areas.back;
    // Owners, 2026-12-15 ("cortando nas pontas", "desalinhada"): the outline of each tee in its photo (sleeves included,
    // measured on the -v2 photos), so the viewer frames the whole tee, centred, instead of a fixed zoom.
    const [x0, x1, y0, y1] = CONTORNO[key], left = 200 - 384 * garment.sx, top = garment.y0 - garment.top * garment.sy;
    garment.frame = [left + x0 * garment.sx, top + y0 * garment.sy, (x1 - x0) * garment.sx, (y1 - y0) * garment.sy];
  }
  // Where a laid-out print sits on the drawing (SVG units), from its place in cm on the 36 × 45 cm print area of that
  // side. Shared by the drawing and by the editor, which moves the print on screen while it is dragged (app.js).
  function printBox(fit, layout, side = 'back') {
    const garment = GARMENTS[Object.hasOwn(GARMENTS, fit) ? fit : 'regular'], zone = garment.areas[side === 'front' ? 'front' : 'back'], unit = garment.cm;
    return [zone[0] + ((36 - layout.widthCM) / 2 + layout.offsetXCM) * unit, zone[1] + layout.offsetYCM * unit, layout.widthCM * unit, layout.heightCM * unit];
  }
  function shirtSVG({ fit = 'regular', side = 'front', fabric = '#F6F2E6', design, brandVisible = true, brand = {kind:'wordmark'}, label = '' }) {
    const key = Object.hasOwn(GARMENTS, fit) ? fit : 'regular';
    const garment = GARMENTS[key];
    const back = side === 'back';
    const id = `photo-shirt-${++sequence}`;
    const asset = `assets/garments/${key}-v2.webp`;
    const sourceX = back ? -768 : 0;
    const x = 200 - 384 * garment.sx;
    const y = garment.y0 - garment.top * garment.sy;
    let [px, py, pw, ph] = design?.aiImage && !back ? [130, 115, 140, 168] : garment[back ? 'back' : 'front'];
    const dims=design?.artDimensions?MerannoLayout.dimensions(design.artDimensions):{width:300,height:360};
    let artView=[0,0,dims.width,dims.height],clip=[px-24,py-24,pw+48,ph+48];
    const chosenLayout=design?.layouts?.[side]||(back?design?.layout:null);
    let laidOut=false;
    if(design?.aiImage&&chosenLayout){
      const visible=MerannoLayout.bounds(design.printBounds,dims),layout=MerannoLayout.normalize(chosenLayout,visible),zone=garment.areas[side==='front'?'front':'back'];
      [px,py,pw,ph]=printBox(key,layout,side);laidOut=true;
      artView=[visible.x,visible.y,visible.width,visible.height];clip=[...zone];
    }
    const mark=!back&&brandVisible?M.brandArt(brand,fabric):null,brandDims=mark?{width:mark.width,height:mark.height}:{width:471,height:52};
    const brandLayout=MerannoLayout.normalize(brand.layout||{widthCM:12,...M.BRAND_START},brandDims),unit=garment.cm;
    const [bx,by]=printBox(key,brandLayout,'front');
    const channels = /^#[0-9a-f]{6}$/i.test(fabric) ? fabric.slice(1).match(/../g).map(c => parseInt(c, 16)) : [246, 242, 230];
    // Owners, 2026-12-15 ("linha preta em cima"): the photo is cut just around the tee, so its transparent edge rows
    // (dark pixels with no alpha that smear when scaled) never show as a line above it.
    const cut = [0, Math.max(0, CONTORNO[key][2] - 12), 768, Math.min(1024, CONTORNO[key][3] + 12)];
    const surface = `<svg x="${x}" y="${y + cut[1] * garment.sy}" width="${768 * garment.sx}" height="${(cut[3] - cut[1]) * garment.sy}" viewBox="0 ${cut[1]} 768 ${cut[3] - cut[1]}" preserveAspectRatio="none" overflow="hidden"><image href="${asset}" x="${sourceX}" y="0" width="1536" height="1024"/></svg>`;
    const raster = design?.aiImage && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(design.aiImage);
    const show = raster && !design.manualHidden && (!design.houseId || back) && (design.placement === 'both' || design.placement === (back ? 'back' : 'front'));
    let art = raster ? (show ? '<image href="' + esc(design.aiImage) + '" width="'+dims.width+'" height="'+dims.height+'" preserveAspectRatio="xMidYMid meet"/>' : '') : design && back ? M.printArtwork.back(design, fabric) : '';
    if(show&&back&&design.manualLayers){laidOut=false;const zone=garment.back,u=zone[2]/36;px=zone[0];py=zone[1];pw=zone[2];ph=45*u;artView=[0,0,36,45];art=design.manualLayers.map((l,i)=>l.visible===false?'':`<g class="manual-art-layer" data-manual-index="${i}" transform="translate(${l.x} ${l.y}) rotate(${l.angle})"><rect x="${-l.width/2}" y="${-l.width*l.ratio/2}" width="${l.width}" height="${l.width*l.ratio}" fill="transparent" pointer-events="all"/><image href="${esc(l.src)}" x="${-l.width/2}" y="${-l.width*l.ratio/2}" width="${l.width}" height="${l.width*l.ratio}"/></g>`).join('');}
    return `<svg viewBox="0 0 400 414" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}" data-garment="${key}" data-side="${back ? 'back' : 'front'}" class="garment-photo" style="isolation:isolate">
      <defs>
        <filter id="${id}-tint" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
          <feColorMatrix type="saturate" values="0"/>
          <feComponentTransfer>
            <feFuncR type="table" tableValues="${tintTable(channels[0])}"/>
            <feFuncG type="table" tableValues="${tintTable(channels[1])}"/>
            <feFuncB type="table" tableValues="${tintTable(channels[2])}"/>
            <feFuncA type="identity"/>
          </feComponentTransfer>
        </filter>
        <clipPath id="${id}-print"><rect x="${clip[0]}" y="${clip[1]}" width="${clip[2]}" height="${clip[3]}" rx="1"/></clipPath>
        <filter id="${id}-ink" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".035 .06" numOctaves="2" seed="7" result="cloth"/>
          <feDisplacementMap in="SourceGraphic" in2="cloth" scale=".7" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
      <g filter="url(#${id}-tint)">${surface}</g>
      ${mark ? M.brandHitMarkup(bx,by,brandLayout.widthCM*unit,brandLayout.heightCM*unit) : ''}
      ${mark ? '<svg class="front-wordmark" x="'+bx+'" y="'+by+'" width="'+brandLayout.widthCM*unit+'" height="'+brandLayout.heightCM*unit+'" viewBox="0 0 '+mark.width+' '+mark.height+'" aria-label="Marca frontal MERANNO"><rect width="'+mark.width+'" height="'+mark.height+'" fill="transparent" pointer-events="all"/>'+mark.markup+'</svg>' : ''}
      ${design ? `<g clip-path="url(#${id}-print)">
        <svg class="garment-print" x="${px}" y="${py}" width="${pw}" height="${ph}" viewBox="${raster?artView.join(' '):back?'0 0 300 360':'0 0 120 60'}" overflow="hidden" opacity="1"${laidOut ? ' data-laid-out="1"' : ''}>${art}</svg>
      </g>` : ''}
    </svg>`;
  }
  // ---------- The front mark (owners, 2026-12-06): always MERANNO, the customer picks how ----------
  // The name, the full logo (symbol over the name) or the symbol alone, in the official artwork (js/marca-oficial.js, the
  // site header's own vectors) or the name in one of the fonts below, in any of the colours below. "Automática" keeps
  // the old behaviour: ink on light tees, off-white on dark ones.
  const HEX=/^#[0-9a-f]{6}$/i;
  M.BRAND_KINDS=[{id:'wordmark',name:'Nome'},{id:'logo',name:'Logo'},{id:'symbol',name:'Símbolo'}];
  M.BRAND_FONTS=[{id:'oficial',name:'Oficial'},
    ...(M.FONTS||[]).map(f=>({id:f.id,name:f.name,family:f.family,weight:f.weight,k:f.k,track:f.id==='pinyon'?0:.04})),
    {id:'barlow',name:'Barlow Condensed',family:"'Barlow Condensed', sans-serif",weight:600,track:.06},
    {id:'montserrat',name:'Montserrat',family:"'Montserrat', sans-serif",weight:700,track:.06},
    {id:'roboto',name:'Roboto',family:"'Roboto', sans-serif",weight:700,track:.06},
    {id:'oswald',name:'Oswald',family:"'Oswald', sans-serif",weight:600,track:.06},
    {id:'bebas',name:'Bebas Neue',family:"'Bebas Neue', sans-serif",weight:400,track:.06},
    {id:'playfair',name:'Playfair Display',family:"'Playfair Display', serif",weight:700,track:.04},
    {id:'baskerville',name:'Libre Baskerville',family:"'Libre Baskerville', serif",weight:700,track:.04}];
  M.BRAND_COLORS=[{id:'auto',name:'Automática'},{hex:'#171513',name:'Preto'},{hex:'#FFFFFF',name:'Branco'},{hex:'#F6F2E6',name:'Off White'},{hex:'#551E2B',name:'Vinho'},{hex:'#BA9654',name:'Dourado'},{hex:'#31426B',name:'Marinho'},{hex:'#4D5D55',name:'Verde Army'},{hex:'#71452F',name:'Nogueira'},{hex:'#C20000',name:'Vermelho'},{hex:'#1B55A4',name:'Azul Royal'}];
  const brandFont=id=>M.BRAND_FONTS.find(f=>f.id===id)||M.BRAND_FONTS[0];
  M.brandFont=brandFont;
  M.wordmarkColor = fabric => M.lum(fabric) > .45 ? '#171513' : '#F6F2E6';
  M.brandColor=(brand,fabric)=>HEX.test(brand?.color||'')?brand.color:M.wordmarkColor(fabric);
  M.brandColorName=brand=>HEX.test(brand?.color||'')?(M.BRAND_COLORS.find(c=>c.hex===brand.color.toUpperCase())?.name||brand.color):'Automática';
  M.brandLabel=brand=>{const kind=brand?.kind==='logo'?'Logo':brand?.kind==='symbol'?'Símbolo':'Nome';return kind+(brand?.kind==='logo'||brand?.kind==='symbol'?'':' · '+brandFont(brand?.font).name)+' · '+M.brandColorName(brand);};
  const fontCSS=f=>`${f.weight} 300px ${f.family}`;
  // Load the font before drawing it; the mark is redrawn (M.onBrandFont) once a font that was still loading arrives.
  M.loadBrandFont=async id=>{const f=brandFont(id);if(!f.family||typeof document==='undefined'||!document.fonts)return;try{await document.fonts.load(fontCSS(f),'MERANNO');}catch{}};
  // The name in a font: fonts inside an SVG used as a picture never load, so it is drawn on a canvas, cropped to the
  // letters, once per font (and per colour). That picture is also the production file.
  const masks=new Map(),painted=new Map();
  function brandMask(font){
    if(masks.has(font.id))return masks.get(font.id);
    const css=fontCSS(font),ready=document.fonts?.check?document.fonts.check(css,'MERANNO'):true;
    if(!ready)document.fonts.load(css,'MERANNO').then(()=>{masks.delete(font.id);for(const key of [...painted.keys()])if(key.startsWith(font.id+'|'))painted.delete(key);M.onBrandFont?.();}).catch(()=>{});
    const draft=document.createElement('canvas');draft.width=3400;draft.height=760;
    const x=draft.getContext('2d',{willReadFrequently:true});x.font=css;if('letterSpacing' in x)x.letterSpacing=Math.round((font.track||0)*300)+'px';x.textBaseline='middle';x.fillStyle='#000';x.fillText('MERANNO',120,380);
    const data=x.getImageData(0,0,draft.width,draft.height).data;let left=draft.width,right=-1,top=draft.height,bottom=-1;
    for(let y=0;y<draft.height;y++)for(let i=y*draft.width*4+3,end=i+draft.width*4,col=0;i<end;i+=4,col++)if(data[i]>8){if(col<left)left=col;if(col>right)right=col;if(y<top)top=y;if(y>bottom)bottom=y;}
    if(right<0){left=0;right=99;top=0;bottom=19;}
    const pad=10,canvas=document.createElement('canvas');canvas.width=right-left+1+2*pad;canvas.height=bottom-top+1+2*pad;
    canvas.getContext('2d').drawImage(draft,left-pad,top-pad,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
    const mask={canvas,width:canvas.width,height:canvas.height,ox:left-pad,oy:top-pad,ready};if(ready)masks.set(font.id,mask);return mask;
  }
  function brandText(font,color){
    const key=font.id+'|'+color;if(painted.has(key))return painted.get(key);
    const mask=brandMask(font),canvas=document.createElement('canvas');canvas.width=mask.width;canvas.height=mask.height;
    const x=canvas.getContext('2d');x.drawImage(mask.canvas,0,0);x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,canvas.width,canvas.height);
    const out={href:canvas.toDataURL('image/png'),width:mask.width,height:mask.height};if(mask.ready)painted.set(key,out);return out;
  }
  const LOGO_GAP=32;
  function brandDims(brand){
    const o=window.MerannoMarcaOficial;
    if(brand?.kind==='symbol')return {width:o.simbolo.w,height:o.simbolo.h};
    if(brand?.kind==='logo')return {width:o.nome.w,height:o.simbolo.h+LOGO_GAP+o.nome.h};
    const font=brandFont(brand?.font);if(!font.family)return {width:o.nome.w,height:o.nome.h};
    const mask=brandMask(font);return {width:mask.width,height:mask.height};
  }
  // The mark as SVG content in its own box (0 0 width height), for the mockup and the production file.
  M.brandArt=(brand,fabric)=>{
    const o=window.MerannoMarcaOficial,color=M.brandColor(brand,fabric),path=(d,move='')=>`<path${move?' transform="translate('+move+')"':''} d="${d}" fill="${color}" fill-rule="evenodd"/>`;
    const dims=brandDims(brand);
    if(brand?.kind==='symbol')return {...dims,markup:path(o.simbolo.d)};
    if(brand?.kind==='logo')return {...dims,markup:path(o.simbolo.d,((o.nome.w-o.simbolo.w)/2)+' 0')+path(o.nome.d,'0 '+(o.simbolo.h+LOGO_GAP))};
    const font=brandFont(brand?.font);if(!font.family)return {...dims,markup:path(o.nome.d)};
    const text=brandText(font,color);return {width:text.width,height:text.height,image:text.href,markup:`<image href="${text.href}" width="${text.width}" height="${text.height}"/>`};
  };
  // The name in a font, drawn again at the size it is printed (the mark can grow up to the whole print area).
  function brandTextAt(font,color,widthPx){
    const mask=brandMask(font),k=widthPx/mask.width,canvas=document.createElement('canvas');canvas.width=Math.round(mask.width*k);canvas.height=Math.round(mask.height*k);
    const x=canvas.getContext('2d');x.font=`${font.weight} ${300*k}px ${font.family}`;if('letterSpacing' in x)x.letterSpacing=Math.round((font.track||0)*300*k)+'px';x.textBaseline='middle';x.fillStyle=color;x.fillText('MERANNO',(120-mask.ox)*k,(380-mask.oy)*k);
    return canvas.toDataURL('image/png');
  }
  // The production picture, at least widthPx wide: the name in a font as a PNG, the official marks as vectors.
  M.brandSource=(fabric,brand,widthPx=2000)=>{
    const art=M.brandArt(brand,fabric);
    if(art.image)return widthPx>art.width*1.05?brandTextAt(brandFont(brand?.font),M.brandColor(brand,fabric),widthPx):art.image;
    const scale=Math.max(1,Math.ceil(widthPx/art.width));return 'data:image/svg+xml;base64,'+btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="${art.width*scale}" height="${art.height*scale}" viewBox="0 0 ${art.width} ${art.height}">${art.markup}</svg>`);
  };
  // A finger on a phone needs more than the thin line of letters: an invisible box, at least BRAND_HIT tall and
  // BRAND_HIT_X wider on each side, sits under the mark and picks and moves it (owners, 2026-12-07: "difícil de pegar").
  const BRAND_HIT=30,BRAND_HIT_X=8;
  M.brandHitBox=(x,y,w,h)=>{const hh=Math.max(h+8,BRAND_HIT);return [x-BRAND_HIT_X,y+h/2-hh/2,w+2*BRAND_HIT_X,hh];};
  M.brandHitMarkup=(x,y,w,h)=>{const [hx,hy,hw,hh]=M.brandHitBox(x,y,w,h);return '<rect class="front-wordmark-hit" x="'+hx+'" y="'+hy+'" width="'+hw+'" height="'+hh+'" fill="transparent" pointer-events="all"/>';};
  // The brand's choices with its size and place on the chest. The customer moves and resizes it anywhere in the same
  // 36 × 45 cm area as the back print (owners, 2026-12-06); a new mark starts on the left chest, as when it was fixed,
  // and bigger than before so it reads and can be picked on a phone (owners, 2026-12-07: "já começa muito pequeno").
  // A name starts 12 to 13 cm wide (letters about 1.3 cm tall in the official one), the logo 9 cm, the symbol 6 cm.
  // Its middle starts 12 cm off the tee's middle (owners, 2026-12-07, evening: "muito pro meio ainda ... mais pras
  // laterais"): with the name 12 cm wide, its outer edge sits on the edge of the 36 cm area, the most the Remix prints
  // in one area (remixondemand.com/guia-de-arte); dragging can't take it further out.
  M.BRAND_START={offsetXCM:12,offsetYCM:7};
  M.brandStartWidth=(kind,dimensions,font)=>kind==='logo'?9:kind==='symbol'?6:Math.max(12,Math.min(13,dimensions.width/dimensions.height*(font?.k||1)));
  // A mark still where an old start put it (10.5 or 10 cm off the middle, 5 or 7 cm down, never moved) starts again at
  // the new place and size; one the customer moved keeps where they put it.
  // The smallest the mark may get, so it never shrinks out of sight (owners, 2026-12-07, doubled the same day): name
  // 12 cm (letters about 1.3 cm), logo 10 cm, symbol 6 cm.
  M.BRAND_MIN={wordmark:12,logo:10,symbol:6};
  M.brandLayout=(brand,value)=>{const min=M.BRAND_MIN[brand?.kind]||12,v={...value};if(typeof v.widthCM==='number'&&Number.isFinite(v.widthCM))v.widthCM=Math.max(min,v.widthCM);return MerannoLayout.normalize(v,brand.dimensions);};
  const untouched=l=>(l.offsetXCM===10.5||l.offsetXCM===10)&&(l.offsetYCM===7||l.offsetYCM===5);
  M.frontBrand=choice=>{
    const c=typeof choice==='string'?{kind:choice}:(choice||{}),kind=M.BRAND_KINDS.some(k=>k.id===c.kind)?c.kind:'wordmark';
    const brand={kind,font:brandFont(c.font).id,color:HEX.test(c.color||'')?c.color.toUpperCase():'auto',image:null},dimensions=brandDims(brand);
    const l=c.layout&&!untouched(c.layout)?c.layout:{},pick=(value,fallback)=>typeof value==='number'&&Number.isFinite(value)?value:fallback;
    const layout=M.brandLayout({kind,dimensions},{widthCM:pick(l.widthCM,Math.round(M.brandStartWidth(kind,dimensions,brandFont(brand.font))*100)/100),offsetXCM:pick(l.offsetXCM,M.BRAND_START.offsetXCM),offsetYCM:pick(l.offsetYCM,M.BRAND_START.offsetYCM)});
    return {...brand,dimensions,layout};
  };
  M.shirtSVG = shirtSVG;
  M.printBox = printBox;
  M.GARMENTS = GARMENTS;
  M.AREA_TOPO = AREA_TOPO;
  // Where a print sits on a real tee, in words for the editor (owners, 2026-12-07: "entender qual a altura, largura,
  // tamanho ... de como vai ficar na camiseta real"): sideways from the middle, as seen on the screen, and the top of
  // the print from the collar (back) or the shoulder by the collar (front and the chest mark). Size M, like the preview.
  M.describePlace = (layout, side) => {
    const cm = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' cm';
    const x = layout.offsetXCM, back = side === 'back';
    return {
      horizontal: Math.abs(x) < 0.05 ? 'no centro' : `${cm(Math.abs(x))} à ${x > 0 ? 'direita' : 'esquerda'} do centro`,
      vertical: `topo a ${cm(AREA_TOPO[back ? 'back' : 'front'] + layout.offsetYCM)} ${back ? 'da costura da gola' : 'do ombro'}`,
    };
  };
  // One line for the editor: "18 × 19,1 cm · 6 cm à esquerda do centro · topo a 12 cm da costura da gola".
  M.measuresText = (layout, side) => {
    const n = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), place = M.describePlace(layout, side);
    return `${n(layout.widthCM)} × ${n(layout.heightCM)} cm · ${place.horizontal} · ${place.vertical}`;
  };
})();
