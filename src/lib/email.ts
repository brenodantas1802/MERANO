import nodemailer, { type Transporter } from "nodemailer";
import type { SupabaseClient } from "@supabase/supabase-js";
import { EMPRESA, SITE_URL, linkWhatsApp } from "@/lib/empresa";

// E-mails the site sends itself (owners, 2026-12-05), from the brand's Gmail (contato.meranno@gmail.com), so a reply
// lands in the team's inbox. Gmail lets a site send only with an app password: GMAIL_SENHA_APP in Vercel (Google
// account of contato.meranno → Segurança → Senhas de app; needs two-step verification). GMAIL_USUARIO only if another
// Gmail sends. Without the password nothing is sent and everything else works as before: the customer still sees the
// answer in Minha conta. Gmail sends up to 500 e-mails a day from one account.
const remetente = () => process.env.GMAIL_USUARIO || EMPRESA.email;
const senhaApp = () => process.env.GMAIL_SENHA_APP?.replace(/\s/g, "") ?? "";
export const emailLigado = () => senhaApp() !== "";

let transporte: Transporter | null = null;
function conectar() {
  const senha = senhaApp();
  if (!senha) return null;
  transporte ??= nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: remetente(), pass: senha } });
  return transporte;
}

const escapar = (texto: string) => texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Anexo = { nome: string; conteudo: Buffer };
type Mensagem = { para: string; assunto: string; paragrafos: string[]; botao?: { texto: string; link: string }; foto?: Anexo; responderPara?: string; destaque?: { rotulo: string; valor: string } };

// One plain layout for every e-mail, like the site: the wordmark, the text, an optional picture of the tee and one
// button. Each paragraph is plain text (escaped here).
function montar({ paragrafos, botao, foto, destaque }: Mensagem) {
  const fonte = "font-family:Helvetica,Arial,sans-serif";
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f4f4f2;padding:32px 16px;${fonte};color:#141110">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td style="font-size:22px;letter-spacing:.28em;font-weight:700;padding-bottom:24px">MERANNO</td></tr>
${foto ? `<tr><td style="padding-bottom:24px"><img src="cid:foto" alt="" width="456" style="display:block;width:100%;max-width:456px;height:auto;border-radius:12px;background:#f4f4f2"></td></tr>` : ""}
${paragrafos.map((p) => `<tr><td style="font-size:15px;line-height:1.55;padding-bottom:14px">${escapar(p)}</td></tr>`).join("\n")}
${destaque ? `<tr><td style="padding:4px 0 18px"><div style="border:1px solid #e6e4e0;border-radius:12px;padding:14px 18px"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#6b6560">${escapar(destaque.rotulo)}</div><div style="font-size:20px;letter-spacing:.06em;font-weight:700;padding-top:4px">${escapar(destaque.valor)}</div></div></td></tr>` : ""}
${botao ? `<tr><td style="padding:10px 0 6px"><a href="${escapar(botao.link)}" style="display:inline-block;background:#141110;color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:.14em;text-transform:uppercase;padding:14px 22px">${escapar(botao.texto)}</a></td></tr>` : ""}
<tr><td style="font-size:12px;color:#6b6560;padding-top:26px;border-top:1px solid #e6e4e0">MERANNO · <a href="${SITE_URL}" style="color:#6b6560">${EMPRESA.site}</a> · ${EMPRESA.email} · WhatsApp <a href="${escapar(linkWhatsApp())}" style="color:#6b6560">${EMPRESA.whatsapp}</a></td></tr>
</table></td></tr></table></body></html>`;
  const texto = [...paragrafos, ...(destaque ? [`${destaque.rotulo}: ${destaque.valor}`] : []), ...(botao ? [`${botao.texto}: ${botao.link}`] : []), "", `MERANNO · ${EMPRESA.site} · ${EMPRESA.email} · WhatsApp ${EMPRESA.whatsapp}`].join("\n\n");
  return { html, texto };
}

// Sends one e-mail. Never throws: a failure is logged and the caller carries on (the e-mail is a courtesy, the site
// already shows the same thing). Returns whether it went.
export async function enviarEmail(mensagem: Mensagem) {
  const conexao = conectar();
  if (!conexao) return false;
  const { html, texto } = montar(mensagem);
  try {
    await conexao.sendMail({
      from: { name: "MERANNO", address: remetente() },
      to: mensagem.para,
      replyTo: mensagem.responderPara,
      subject: mensagem.assunto,
      text: texto,
      html,
      attachments: mensagem.foto ? [{ filename: mensagem.foto.nome, content: mensagem.foto.conteudo, cid: "foto" }] : [],
    });
    return true;
  } catch (error) {
    console.error("enviarEmail failed:", error instanceof Error ? error.message : error);
    return false;
  }
}

// The tee as the customer saw it (the mockup of the printed side), for the e-mail. Missing or too big: no picture.
type Criacao = { painel?: { posicao?: string }; ficha?: { arquivos?: Record<string, string> } };
export async function fotoDaCriacao(admin: SupabaseClient, criacao: Criacao): Promise<Anexo | undefined> {
  const arquivos = criacao.ficha?.arquivos ?? {};
  const caminho = (criacao.painel?.posicao === "front" || criacao.painel?.posicao === "none" ? arquivos.mockupFrente : arquivos.mockupCostas) ?? arquivos.mockupCostas ?? arquivos.mockupFrente;
  if (!caminho) return undefined;
  const { data } = await admin.storage.from("estampas").download(caminho);
  if (!data || data.size > 5_000_000) return undefined;
  return { nome: "estampa.jpg", conteudo: Buffer.from(await data.arrayBuffer()) };
}

// To the customer, once the team decides (owners, 2026-12-05).
export async function avisarDecisaoEstampa({ para, decisao, motivo, foto }: { para: string; decisao: "aprovada" | "recusada"; motivo?: string; foto?: Anexo }) {
  if (decisao === "aprovada") {
    return enviarEmail({
      para,
      assunto: "Sua estampa MERANNO foi aprovada",
      paragrafos: ["Olá!", "A equipe de supervisão da MERANNO conferiu e aprovou a sua estampa.", "Ela já está em Minha conta, em Peças personalizadas, pronta para comprar."],
      botao: { texto: "Comprar a peça", link: `${SITE_URL}/conta#pecas` },
      foto,
    });
  }
  return enviarEmail({
    para,
    assunto: "Sobre a sua estampa MERANNO",
    paragrafos: ["Olá!", "A equipe de supervisão da MERANNO conferiu a sua estampa e, desta vez, ela não foi aprovada.", ...(motivo ? [`Motivo: ${motivo}`] : []), "Você pode criar outra quando quiser. Se tiver dúvida, é só responder este e-mail."],
    botao: { texto: "Criar outra estampa", link: `${SITE_URL}/personalizar-estampa` },
    foto,
  });
}

// To the team, when a print arrives for validation: the customer was promised an answer within 24 to 48 hours.
export async function avisarEquipeNovaEstampa({ cliente, tamanho, modelagem, foto, direitosTerceiros }: { cliente: string; tamanho: string; modelagem?: string; foto?: Anexo; direitosTerceiros?: boolean }) {
  return enviarEmail({
    para: EMPRESA.email,
    responderPara: cliente,
    assunto: `${direitosTerceiros ? "Conferir direitos · " : ""}Nova estampa para validar · ${cliente}`,
    paragrafos: [`${cliente} enviou uma estampa para validação (tamanho ${tamanho}${modelagem ? `, ${modelagem}` : ""}).`,
      ...(direitosTerceiros ? ["A verificação automática viu escudo, logo, marca, personagem ou pessoa real nesta arte. Confira se dá para produzir: aprove, peça um ajuste (respondendo este e-mail) ou recuse."] : []),
      "Responda em até 48 horas: aprove ou recuse no painel, em Estampas."],
    botao: { texto: "Abrir o painel", link: `${SITE_URL}/admin#estampas` },
    foto,
  });
}
