// Tells whether a print file is one of the house prints (owners, 2026-12-06: a house print, only moved or resized on the
// tee, is bought straight away, with nothing for the team to validate). The file the customer's browser sends is the art
// redrawn at 300 DPI for the size chosen, so it isn't byte for byte the house file: both are compared by a small
// fingerprint instead, their visible area (transparent margins cut off) reduced to 24 × 24, each colour weighed by its
// opacity. Any other art, or a house print with something drawn or written over it, comes out different.
const LADO = 24;

export async function assinaturaArte(bytes) {
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(bytes, { limitInputPixels: 400_000_000 }).ensureAlpha().resize({ width: 640, height: 640, fit: "inside" }).raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let esquerda = width, direita = -1, topo = height, base = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] <= 24) continue;
      if (x < esquerda) esquerda = x;
      if (x > direita) direita = x;
      if (y < topo) topo = y;
      base = y;
    }
  }
  if (direita < 0) return null;
  const largura = direita - esquerda + 1, altura = base - topo + 1;
  const pequena = await sharp(data, { raw: { width, height, channels: 4 } }).extract({ left: esquerda, top: topo, width: largura, height: altura }).resize(LADO, LADO, { fit: "fill" }).raw().toBuffer();
  const valores = new Float32Array(LADO * LADO * 4);
  for (let i = 0; i < LADO * LADO; i++) {
    const opacidade = pequena[i * 4 + 3] / 255;
    for (let canal = 0; canal < 3; canal++) valores[i * 4 + canal] = pequena[i * 4 + canal] * opacidade;
    valores[i * 4 + 3] = pequena[i * 4 + 3];
  }
  return { proporcao: largura / altura, valores };
}

// Same art: the same shape (within 4%) and no patch clearly different. The same house print redrawn at any print size
// stays within about 22 of 255 everywhere; a word written over it, even small, goes past 50 where it sits.
export function mesmaArte(a, b) {
  if (!a || !b || Math.abs(Math.log(a.proporcao / b.proporcao)) > 0.04) return false;
  for (let i = 0; i < a.valores.length; i++) if (Math.abs(a.valores[i] - b.valores[i]) > 32) return false;
  return true;
}
