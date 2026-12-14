/* Approved house artwork. Original transparent PNGs are retained at native
   resolution. Preview mockups are rendered from the same isolated artwork. */
window.MerannoHousePrints = [
  {id:'lirio-azul',name:'Lírio azul',fabric:'offwhite',fit:'oversized',art:'assets/house/lirio-azul.png',mockup:null,
   // The watercolour lily stays; MERANNO™, the line and EST. 2026 change colour (Meranno_variacoes.pdf, 2026-12-08).
   camadas:[
    {id:'flor',nome:'Lírio',arte:'assets/house/camadas/lirio-azul/flor.png',cor:null},
    {id:'texto',nome:'MERANNO™ e EST. 2026',arte:'assets/house/camadas/lirio-azul/texto.png',cor:'#12181D',opcoes:['#12181D','#171513','#FFFFFF','#F6F2E6','#551E2B','#BA9654','#31426B','#4D5D55','#71452F','#C20000','#1B55A4']},
   ],
   description:'Lírio em aquarela azul, texto exato MERANNO™ e EST. 2026.'},
  {id:'match-point',name:'Match Point',fabric:'offwhite',fit:'oversized',art:'assets/house/match-point.png',mockup:null,description:'Cena de tênis com pinceladas, quadra verde e placar. Preserve os detalhes da imagem selecionada.'},
  {id:'vodka-friends',name:'Vodka & Friends',fabric:'preto',fit:'oversized',art:'assets/house/vodka-friends.png',mockup:null,
   // New art (owners, 2026-12-13): the phrase and 'DRINK VODKA' with the name on the label, each in its original colour or
   // one of the 10 of MERANNO-Vodka-Cores-v2.pdf, in its order and with its names; the bottle stays.
   camadas:[
    {id:'garrafa',nome:'Garrafa',arte:'assets/house/camadas/vodka-friends/garrafa.png',cor:null},
    {id:'frase',nome:'Frase',arte:'assets/house/camadas/vodka-friends/frase.png',cor:'#FFFFFF',opcoes:['#FFFFFF','#171415','#F7F4E7','#571E2D','#BC9854','#32426D','#4C5D55','#73452E','#C20100','#1D56A5'],nomes:{'#171415':'Preto','#FFFFFF':'Branco','#F7F4E7':'Off-white','#571E2D':'Bordô','#BC9854':'Dourado','#32426D':'Azul-marinho','#4C5D55':'Verde','#73452E':'Marrom','#C20100':'Vermelho','#1D56A5':'Azul-royal'}},
    {id:'drink',nome:'Drink Vodka e rótulo',arte:'assets/house/camadas/vodka-friends/drink.png',cor:'#0051F8',opcoes:['#0051F8','#171415','#FFFFFF','#F7F4E7','#571E2D','#BC9854','#32426D','#4C5D55','#73452E','#C20100','#1D56A5'],nomes:{'#171415':'Preto','#FFFFFF':'Branco','#F7F4E7':'Off-white','#571E2D':'Bordô','#BC9854':'Dourado','#32426D':'Azul-marinho','#4C5D55':'Verde','#73452E':'Marrom','#C20100':'Vermelho','#1D56A5':'Azul-royal'}},
   ],
   description:'Tipografia branca e azul: SOMETIMES YOU JUST NEED TO DRINK VODKA WITH YOUR FRIENDS, com garrafa de vidro MERANNO VODKA (Premium Vodka, Triple Distilled, Finest Quality, Est. 2023).'},
  {id:'surf',name:'Surf',fabric:'offwhite',fit:'oversized',art:'assets/house/surf.png',mockup:null,
   // Colour parts from Meranno_variacoes.pdf (owners, 2026-12-08): the colour it has today, then the brand's 10.
   camadas:[
    {id:'desenho',nome:'Desenho',arte:'assets/house/camadas/surf/desenho.png',cor:'#040403',opcoes:['#040403','#171513','#FFFFFF','#F6F2E6','#551E2B','#BA9654','#31426B','#4D5D55','#71452F','#C20000','#1B55A4']},
   ],
   description:'Desenho preto de surfista, prancha Meranno, mar e palmeiras. Preserve o traço e a composição da imagem.'},
  {id:'verano',name:'Verano',fabric:'offwhite',fit:'oversized',art:'assets/house/verano.png',mockup:null,
   // Colour parts from Meranno_variacoes.pdf (owners, 2026-12-08): the colour it has today, then the brand's 10.
   camadas:[
    {id:'lettering',nome:'Lettering',arte:'assets/house/camadas/verano/lettering.png',cor:'#690109',opcoes:['#690109','#171513','#FFFFFF','#F6F2E6','#551E2B','#BA9654','#31426B','#4D5D55','#71452F','#C20000','#1B55A4']},
   ],
   description:'Lettering vinho com o texto exato: it can’t be Verano without Meranno.'},
  {id:'already-late',name:'Already Late',fabric:'preto',fit:'oversized',art:'assets/house/already-late.png',mockup:null,
   // Colour parts from Meranno_variacoes.pdf (owners, 2026-12-08): the colour it has today, then the brand's 10.
   camadas:[
    {id:'texto',nome:'Números e frase',arte:'assets/house/camadas/already-late/texto.png',cor:'#F81728',opcoes:['#F81728','#171513','#FFFFFF','#F6F2E6','#551E2B','#BA9654','#31426B','#4D5D55','#71452F','#C20000','#1B55A4']},
   ],
   description:'Números de relógio vermelhos e texto exato Who cares, I’m already late.'},
];
// Discovery metadata only: artwork and production files remain unchanged.
const houseTags={
 'lirio-azul':{categories:['natureza'],tags:'flor lírio azul aquarela floral botânico'},
 'match-point':{categories:['esportes'],tags:'tênis quadra esporte pintura'},
 'vodka-friends':{categories:['frases'],tags:'vodka bebida amigos tipografia azul'},
 surf:{categories:['natureza','esportes'],tags:'surf praia mar verão prancha desenho'},
 verano:{categories:['frases'],tags:'verano verão vinho lettering tipografia'},
 'already-late':{categories:['frases'],tags:'relógio números atrasado vermelho tipografia'}
};
for(const item of window.MerannoHousePrints)Object.assign(item,houseTags[item.id]);
