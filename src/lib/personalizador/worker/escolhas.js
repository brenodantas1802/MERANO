// The fixed choices of "Sua peça" (owners, 2026-11-30): the fit and the shirt colour are always chosen there, and when
// the art has any lettering, its font too, one of the panel's fonts. The chat never prepares a prompt while one of
// these is missing, and the image model gets the chosen font described in words (it doesn't know font names).

export const FONTES = {
  'Cormorant': 'serifa clássica tipo Garamond, elegante, com contraste suave entre traços finos e grossos',
  'Bodoni Moda': 'serifa didone de altíssimo contraste, hastes grossas e serifas finas e retas, ar de revista de moda',
  'Cinzel': 'capitulares romanas clássicas, só maiúsculas, serifas finas e proporções de inscrição em pedra',
  'Pinyon Script': 'caligrafia cursiva formal, inclinada e fluida, com letras ligadas e laçadas elegantes',
  'Limelight': 'display art déco, letras altas e condensadas de alto contraste, clima anos 1920',
  'Space Grotesk': 'sem serifa geométrica e moderna, traço uniforme e formas levemente excêntricas',
};

const texto = (valor) => (typeof valor === 'string' && valor.trim() && valor.length <= 80 ? valor.trim() : null);

// What the customer has really picked in the panel (null = not picked yet), as sent by the editor.
export function escolhasDo(context) {
  const bruto = context?.preferences?.escolhas;
  const e = bruto && typeof bruto === 'object' ? bruto : {};
  const fonte = texto(e.fonte);
  return { modelagem: texto(e.modelagem), cor: texto(e.corDaCamiseta), fonte: fonte && Object.hasOwn(FONTES, fonte) ? fonte : null };
}

// Does the art carry lettering? The model says so (temEscrita); without that, the brief's text field decides.
export function temEscrita(answer, brief) {
  if (typeof answer?.temEscrita === 'boolean') return answer.temEscrita;
  const t = String(brief?.text ?? '').trim().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return !!t && !/^(nenhum|nenhuma|sem|nao|n\/a|-)/.test(t);
}

export function pendenciasDe(escolhas, comEscrita) {
  const faltam = [];
  if (!escolhas.modelagem) faltam.push('modelagem');
  if (!escolhas.cor) faltam.push('cor');
  if (comEscrita && !escolhas.fonte) faltam.push('fonte');
  return faltam;
}

const NOMES = { modelagem: 'a modelagem', cor: 'a cor da camiseta', fonte: 'a fonte da escrita' };
const lista = (itens) => (itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`);

export function mensagemPendencias(faltam) {
  const partes = faltam.map((item) => NOMES[item]);
  const fontes = faltam.includes('fonte') ? ` Como a sua estampa tem escrita, ela sai em uma das fontes de lá: ${lista(Object.keys(FONTES))}.` : '';
  return `Antes de eu montar o prompt, escolha na coluna “Sua peça” ${lista(partes)}.${fontes} Quando escolher, me avise que eu sigo.`;
}

// The line the image model gets, so every word of the art comes out in the chosen font.
export function tipografiaParaImagem(fonte) {
  return fonte && FONTES[fonte] ? `TIPOGRAFIA OBRIGATÓRIA: todo texto, letra, número ou palavra da arte deve ser escrito na fonte ${fonte} (${FONTES[fonte]}). Não use outra fonte, não misture tipografias e não troque por lettering manuscrito diferente.` : '';
}
