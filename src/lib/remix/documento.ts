import { A4, Pdf, type Imagem, type Pagina } from "./pdf";
import { cm, posicaoCostas, posicaoFrente, type Orientacoes } from "./orientacoes";

// The "Orientações finais" PDF (owners, 2026-12-14), laid out like the ones of the collection: the header, page 1 with
// the grid and the standards, then one page per size with the mockups, front, back, texts, files and the check.

const AZUL = "#22384A", TEXTO = "#333333", CINZA = "#8A8F94", CABECALHO = "#E7EAED", LISTRA = "#F4F5F6", CAIXA = "#F5EAE4";
const M = 40, LARGURA = A4.largura - 2 * M;

function cabecalho(p: Pagina, o: Orientacoes, numero: number, total: number) {
  p.texto(M, 34, 22, "MERANNO", { cor: AZUL });
  const direita = `ORIENTAÇÕES FINAIS / ${o.mesAno}`;
  p.texto(A4.largura - M - 160, 40, 7, direita, { cor: CINZA });
  p.linha(M, 66, A4.largura - M, 66);
  p.linha(M, A4.altura - 46, A4.largura - M, A4.altura - 46);
  p.texto(M, A4.altura - 38, 7, `MERANNO | ${o.nome} · ${o.codigo} | ${o.modelagem}`, { cor: CINZA });
  p.texto(A4.largura - M - 14, A4.altura - 38, 7, `${numero}/${total}`, { cor: CINZA });
}

function secao(p: Pagina, x: number, topo: number, titulo: string) { p.texto(x, topo, 9.5, titulo, { negrito: true, cor: AZUL }); return topo + 18; }
function caixa(p: Pagina, topo: number, titulo: string, texto: string) {
  const linhas = Math.ceil(texto.length / 105) + 1, altura = 22 + linhas * 11;
  p.retangulo(M, topo, LARGURA, altura, CAIXA);
  p.texto(M + 12, topo + 10, 7.5, titulo, { negrito: true, cor: TEXTO });
  p.paragrafo(M + 12, topo + 22, LARGURA - 24, 7.5, texto, { cor: TEXTO });
  return topo + altura + 14;
}
const peca = (o: Orientacoes) => `Camiseta ${o.cor || "—"} | ${o.modelagem} fit | ${o.aplicacao} | ${o.total} ${o.total === 1 ? "peça" : "peças"}`;
const costasTexto = (o: Orientacoes) => (o.costas ? `${cm(o.costas.largura)} × ${cm(o.costas.altura)} cm` : "—");
const frenteTexto = (o: Orientacoes) => (o.frente ? `${cm(o.frente.largura)} cm` : "—");

export function documentoRemix(o: Orientacoes, mockups: { frente?: Imagem; costas?: Imagem } = {}, pdf = new Pdf()) {
  const paginas = 2;
  // ---------- page 1 ----------
  const p = pdf.pagina();
  cabecalho(p, o, 1, paginas);
  p.texto(M, 92, 17, `Orientações finais / ${o.nome}`, { negrito: true, cor: TEXTO });
  p.texto(M, 116, 8.5, `${peca(o)} | ${o.codigo}`, { cor: TEXTO });
  let y = secao(p, M, 150, "GRADE DO PEDIDO E DIMENSÕES DE IMPRESSÃO");
  const colunas = [M + 10, M + 120, M + 230, M + 370];
  p.retangulo(M, y, LARGURA, 24, CABECALHO);
  ["Tamanho", "Quantidade", "Frente (largura)", "Costas (largura × altura)"].forEach((t, i) => p.texto(colunas[i], y + 8, 7.5, t, { negrito: true, cor: TEXTO }));
  y += 24;
  p.retangulo(M, y, LARGURA, 24, LISTRA);
  [o.tamanho, String(o.total), frenteTexto(o), costasTexto(o)].forEach((t, i) => p.texto(colunas[i], y + 8, 7.5, t, { cor: TEXTO }));
  y += 40;
  y += p.paragrafo(M, y, LARGURA, 7.5, `Total deste modelo: ${o.total} ${o.total === 1 ? "peça" : "peças"}. A medida considera toda a arte visível, sem margens transparentes.`, { cor: TEXTO }) + 16;
  y = secao(p, M, y, "MODELO DAS PEÇAS");
  y += p.paragrafo(M, y, LARGURA, 7.5, `Camiseta ${o.modelagem.toLowerCase()} fit. Referência: Algodão Unissex Remix, 100% algodão penteado, 180 g/m². Tolerância de confecção da peça: ±2 cm.`) + 14;
  y = secao(p, M, y, "MEDIDAS FINAIS");
  y += p.paragrafo(M, y, LARGURA, 7.5, `${o.costas ? `Costas: ${costasTexto(o)} no tamanho ${o.tamanho}.` : "Sem estampa nas costas."} ${o.frente ? `Frente: ${frenteTexto(o)} de largura, altura proporcional (${cm(o.frente.altura)} cm).` : "Sem estampa na frente."} Medidas calculadas a partir do que o cliente montou no Personalizador, na tabela de medidas da Remix.`) + 14;
  y = secao(p, M, y, "POSICIONAMENTO");
  y += p.paragrafo(M, y, LARGURA, 7.5, [o.frente ? `Frente: ${posicaoFrente(o.frente)}` : "", o.costas ? `Costas: ${posicaoCostas(o.costas)}` : ""].filter(Boolean).join(" ")) + 14;
  y = secao(p, M, y, "PADRÃO DOS ARQUIVOS");
  y += p.paragrafo(M, y, LARGURA, 7.5, "PNGs individuais de frente e costas, com fundo transparente, RGB/sRGB e 300 DPI configurados, já na medida desta ficha. Limite de impressão: 36 × 45 cm. Não deformar a arte nem esticar a malha. Enviar os PNGs como documentos.") + 18;
  if (o.avisos.length) { y = secao(p, M, y, "ATENÇÃO"); y += p.paragrafo(M, y, LARGURA, 7.5, o.avisos.join(" "), { cor: "#8A1C2B" }) + 14; }
  caixa(p, y, "AS MEDIDAS DESTE PDF PREVALECEM.", "Redimensionar pela largura especificada, com a proporção travada. Os mockups são referências de composição, não arquivos de impressão.");

  // ---------- page 2: the size ----------
  const q = pdf.pagina();
  cabecalho(q, o, 2, paginas);
  q.texto(M, 92, 17, `01 / ${o.nome} - ${o.tamanho}`, { negrito: true, cor: TEXTO });
  q.texto(M, 116, 8.5, `${peca(o)}`, { cor: TEXTO });
  // mockups on the left, the facts on the right
  const caixaMock = { x: M, topo: 150, largura: 260, altura: 190 };
  q.retangulo(caixaMock.x, caixaMock.topo, caixaMock.largura, caixaMock.altura, LISTRA);
  const fotos = [mockups.frente, mockups.costas].filter((m): m is Imagem => !!m);
  fotos.forEach((foto, i) => {
    const largura = (caixaMock.largura - 18) / Math.max(1, fotos.length), escala = Math.min(largura / foto.largura, (caixaMock.altura - 12) / foto.altura);
    const w = foto.largura * escala, h = foto.altura * escala;
    q.imagem(foto, caixaMock.x + 6 + i * (largura + 6) + (largura - w) / 2, caixaMock.topo + (caixaMock.altura - h) / 2, w, h);
  });
  q.texto(M, caixaMock.topo + caixaMock.altura + 8, 6.5, "Mockup de referência; medidas e cores descritas prevalecem.", { cor: CINZA });
  const xd = M + 285, ld = LARGURA - 285;
  let yd = secao(q, xd, 150, "PEÇA E QUANTIDADE");
  q.texto(xd, yd, 7.5, `Tamanho ${o.tamanho}: ${o.total} ${o.total === 1 ? "peça" : "peças"}.`, { negrito: true });
  q.texto(xd, yd + 11, 7.5, `Cor: ${o.cor ? o.cor[0].toUpperCase() + o.cor.slice(1) : "—"}.`);
  q.texto(xd, yd + 22, 7.5, `Modelagem ${o.modelagem.toLowerCase()} fit.`);
  yd = secao(q, xd, yd + 44, "FRENTE");
  if (o.frente) {
    q.texto(xd, yd, 7.5, `${cm(o.frente.largura)} cm de largura.`, { negrito: true });
    yd += 12 + q.paragrafo(xd, yd + 12, ld, 7.5, o.frente.descricao) + 4;
    yd += q.paragrafo(xd, yd, ld, 7.5, posicaoFrente(o.frente)) + 10;
  } else { q.texto(xd, yd, 7.5, "Sem estampa na frente."); yd += 22; }
  yd = secao(q, xd, yd, "COSTAS");
  if (o.costas) {
    q.texto(xd, yd, 7.5, `${cm(o.costas.largura)} × ${cm(o.costas.altura)} cm`, { negrito: true });
    q.texto(xd, yd + 11, 7.5, "(largura × altura).");
    yd += 26 + q.paragrafo(xd, yd + 26, ld, 7.5, posicaoCostas(o.costas));
  } else q.texto(xd, yd, 7.5, "Sem estampa nas costas.");
  let yb = Math.max(caixaMock.topo + caixaMock.altura + 34, yd + 20);
  yb = secao(q, M, yb, "TEXTOS E ELEMENTOS DA ESTAMPA");
  yb += q.paragrafo(M, yb, LARGURA, 7.5, o.textos) + 14;
  if (o.frente) {
    yb = secao(q, M, yb, "ORIENTAÇÃO PARA A FRENTE");
    yb += q.paragrafo(M, yb, LARGURA, 7.5, `${o.frente.descricao} Aplicar com ${cm(o.frente.largura)} cm de largura, mantendo a proporção e a posição do arquivo.`) + 14;
  }
  yb = secao(q, M, yb, "ARTES DE IMPRESSÃO (ENVIAR SEPARADAS)");
  if (o.arquivos.frente) { q.texto(M, yb, 7.5, `Frente: ${o.arquivos.frente}`); yb += 12; }
  if (o.arquivos.costas) { q.texto(M, yb, 7.5, `Costas: ${o.arquivos.costas}`); yb += 12; }
  yb += 4 + q.paragrafo(M, yb + 4, LARGURA, 7.5, "Os PNGs já estão na medida desta página, a 300 DPI. Aplicar a arte completa, sem cortar elementos.") + 16;
  caixa(q, yb, "CONFERÊNCIA TÉCNICA PRÉ-PRODUÇÃO", "Verificar as dimensões visíveis, proporção, nitidez, transparência, cores e legibilidade dos textos em tamanho real. Os PNGs são os arquivos de impressão; este PDF e os mockups orientam a aplicação.");
  return pdf.bytes();
}
