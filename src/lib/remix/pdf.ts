// A small PDF writer for the Remix's "Orientações finais" (owners, 2026-12-14), with no dependency: A4 pages, the
// standard Helvetica fonts (WinAnsi, so Portuguese accents, ×, ±, ² and · print), filled boxes, lines and JPEG images.
// Coordinates are in points from the top-left corner of the page (595.28 × 841.89).

export const A4 = { largura: 595.28, altura: 841.89 } as const;

// Helvetica's widths (thousandths of the font size) for the printable ASCII characters; the bold face is a little wider.
const LARGURAS = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const ESPECIAIS: Record<string, [number, number]> = { "×": [0xd7, 584], "±": [0xb1, 584], "²": [0xb2, 333], "·": [0xb7, 278], "°": [0xb0, 400], "–": [0x96, 556], "—": [0x97, 1000], "“": [0x93, 333], "”": [0x94, 333], "‘": [0x91, 222], "’": [0x92, 222], "•": [0x95, 350], "…": [0x85, 1000] };
const SEM_ACENTO: Record<string, string> = { "á": "a", "à": "a", "â": "a", "ã": "a", "é": "e", "ê": "e", "í": "i", "ó": "o", "ô": "o", "õ": "o", "ú": "u", "ü": "u", "ç": "c", "Á": "A", "À": "A", "Â": "A", "Ã": "A", "É": "E", "Ê": "E", "Í": "I", "Ó": "O", "Ô": "O", "Õ": "O", "Ú": "U", "Ç": "C" };

function codigo(ch: string): [number, number] {
  if (ESPECIAIS[ch]) return ESPECIAIS[ch];
  const c = ch.codePointAt(0) ?? 63;
  if (c >= 32 && c <= 126) return [c, LARGURAS[c - 32]];
  // Latin-1 letters keep their code in WinAnsi; their width is the plain letter's.
  if (c >= 160 && c <= 255) { const base = SEM_ACENTO[ch]; return [c, base ? LARGURAS[base.charCodeAt(0) - 32] : 556]; }
  return [63, 556];
}

export function larguraTexto(texto: string, tamanho: number, negrito = false) {
  let total = 0;
  for (const ch of texto) total += codigo(ch)[1];
  return total * tamanho / 1000 * (negrito ? 1.06 : 1);
}

// Breaks a text into lines no wider than `largura`.
export function quebrar(texto: string, tamanho: number, largura: number, negrito = false) {
  const linhas: string[] = [];
  for (const paragrafo of texto.split("\n")) {
    let linha = "";
    for (const palavra of paragrafo.split(/\s+/).filter(Boolean)) {
      const tentativa = linha ? `${linha} ${palavra}` : palavra;
      if (linha && larguraTexto(tentativa, tamanho, negrito) > largura) { linhas.push(linha); linha = palavra; }
      else linha = tentativa;
    }
    linhas.push(linha);
  }
  return linhas;
}

const literal = (texto: string) => {
  let saida = "";
  for (const ch of texto) {
    const c = codigo(ch)[0];
    saida += c === 40 || c === 41 || c === 92 ? "\\" + String.fromCharCode(c) : c < 128 ? String.fromCharCode(c) : "\\" + c.toString(8).padStart(3, "0");
  }
  return `(${saida})`;
};
const n = (v: number) => (Math.round(v * 100) / 100).toString();
const rgb = (hex: string) => { const h = hex.replace("#", ""); return [0, 2, 4].map((i) => n(parseInt(h.slice(i, i + 2), 16) / 255)).join(" "); };

export type Imagem = { nome: string; largura: number; altura: number; bytes: Uint8Array };

export class Pagina {
  conteudo: string[] = [];
  imagens = new Set<string>();
  private y = (topo: number) => A4.altura - topo;
  texto(x: number, topo: number, tamanho: number, texto: string, { negrito = false, cor = "#333333" } = {}) {
    this.conteudo.push(`BT /${negrito ? "F2" : "F1"} ${n(tamanho)} Tf ${rgb(cor)} rg ${n(x)} ${n(this.y(topo) - tamanho * 0.8)} Td ${literal(texto)} Tj ET`);
  }
  // Wrapped text; returns the height it took.
  paragrafo(x: number, topo: number, largura: number, tamanho: number, texto: string, opcoes: { negrito?: boolean; cor?: string; entrelinha?: number } = {}) {
    const linhas = quebrar(texto, tamanho, largura, opcoes.negrito), passo = tamanho * (opcoes.entrelinha ?? 1.35);
    linhas.forEach((linha, i) => this.texto(x, topo + i * passo, tamanho, linha, opcoes));
    return linhas.length * passo;
  }
  retangulo(x: number, topo: number, largura: number, altura: number, cor: string) {
    this.conteudo.push(`${rgb(cor)} rg ${n(x)} ${n(this.y(topo + altura))} ${n(largura)} ${n(altura)} re f`);
  }
  linha(x1: number, topo1: number, x2: number, topo2: number, cor = "#DDDDDD", espessura = 0.6) {
    this.conteudo.push(`${rgb(cor)} RG ${n(espessura)} w ${n(x1)} ${n(this.y(topo1))} m ${n(x2)} ${n(this.y(topo2))} l S`);
  }
  imagem(imagem: Imagem, x: number, topo: number, largura: number, altura: number) {
    this.imagens.add(imagem.nome);
    this.conteudo.push(`q ${n(largura)} 0 0 ${n(altura)} ${n(x)} ${n(this.y(topo + altura))} cm /${imagem.nome} Do Q`);
  }
}

export class Pdf {
  paginas: Pagina[] = [];
  private imagens = new Map<string, Imagem>();
  pagina() { const p = new Pagina(); this.paginas.push(p); return p; }
  // A baseline JPEG (from sharp), drawn as is.
  jpeg(bytes: Uint8Array, largura: number, altura: number): Imagem {
    const imagem = { nome: `Im${this.imagens.size + 1}`, largura, altura, bytes };
    this.imagens.set(imagem.nome, imagem);
    return imagem;
  }
  bytes(): Uint8Array {
    const partes: Uint8Array[] = [], deslocamentos: number[] = [];
    let total = 0;
    const escrever = (p: Uint8Array | string) => { const b = typeof p === "string" ? latin1(p) : p; partes.push(b); total += b.length; };
    const objetos: (string | (() => void))[] = [];
    // 1 catalog, 2 pages, 3 and 4 fonts, then images, then each page and its content.
    const imagens = [...this.imagens.values()];
    const idImagem = new Map(imagens.map((im, i) => [im.nome, 5 + i]));
    const primeiraPagina = 5 + imagens.length;
    const kids = this.paginas.map((_, i) => `${primeiraPagina + i * 2} 0 R`).join(" ");
    objetos.push("<< /Type /Catalog /Pages 2 0 R >>");
    objetos.push(`<< /Type /Pages /Kids [${kids}] /Count ${this.paginas.length} >>`);
    objetos.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    objetos.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    escrever("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    const abrir = (numero: number) => { deslocamentos[numero] = total; escrever(`${numero} 0 obj\n`); };
    objetos.forEach((o, i) => { abrir(i + 1); escrever(`${o}\nendobj\n`); });
    imagens.forEach((im) => {
      abrir(idImagem.get(im.nome)!);
      escrever(`<< /Type /XObject /Subtype /Image /Width ${im.largura} /Height ${im.altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`);
      escrever(im.bytes);
      escrever("\nendstream\nendobj\n");
    });
    this.paginas.forEach((p, i) => {
      const numero = primeiraPagina + i * 2;
      const xobjs = [...p.imagens].map((nome) => `/${nome} ${idImagem.get(nome)} 0 R`).join(" ");
      abrir(numero);
      escrever(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.largura} ${A4.altura}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xobjs ? ` /XObject << ${xobjs} >>` : ""} >> /Contents ${numero + 1} 0 R >>\nendobj\n`);
      const corpo = latin1(p.conteudo.join("\n"));
      abrir(numero + 1);
      escrever(`<< /Length ${corpo.length} >>\nstream\n`);
      escrever(corpo);
      escrever("\nendstream\nendobj\n");
    });
    const quantos = primeiraPagina + this.paginas.length * 2;
    const xref = total;
    escrever(`xref\n0 ${quantos}\n0000000000 65535 f \n`);
    for (let i = 1; i < quantos; i++) escrever(`${String(deslocamentos[i]).padStart(10, "0")} 00000 n \n`);
    escrever(`trailer\n<< /Size ${quantos} /Root 1 0 R /Info << /Producer ${literal("MERANNO")} >> >>\nstartxref\n${xref}\n%%EOF\n`);
    const saida = new Uint8Array(total);
    let pos = 0;
    for (const parte of partes) { saida.set(parte, pos); pos += parte.length; }
    return saida;
  }
}

// Content streams are already plain bytes (accents were turned into \ooo escapes).
function latin1(texto: string) {
  const b = new Uint8Array(texto.length);
  for (let i = 0; i < texto.length; i++) b[i] = texto.charCodeAt(i) & 0xff;
  return b;
}
