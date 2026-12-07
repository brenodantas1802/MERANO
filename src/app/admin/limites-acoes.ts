"use server";

import { refresh } from "next/cache";
import { dono } from "./dono";
import { esquecerLimites } from "@/lib/limites";
import { emailLigado, enviarEmail } from "@/lib/email";
import { EMPRESA } from "@/lib/empresa";

// The day's limits of the Provador and the Personalizador (table limites_site, lib/limites), from the owners' panel.
export type RespostaLimites = { tipo: "ok" | "erro"; texto: string } | null;

export async function salvarLimites(_anterior: RespostaLimites, form: FormData): Promise<RespostaLimites> {
  const ler = (campo: string) => Number(String(form.get(campo) ?? "").trim());
  const linha = { provador_dia: ler("provador_dia"), provador_pessoa: ler("provador_pessoa"), personalizador_dia: ler("personalizador_dia") };
  if (![linha.provador_dia, linha.personalizador_dia].every((valor) => Number.isInteger(valor) && valor >= 0 && valor <= 10000)) return { tipo: "erro", texto: "O limite do dia vai de 0 a 10.000." };
  if (!Number.isInteger(linha.provador_pessoa) || linha.provador_pessoa < 1 || linha.provador_pessoa > 500) return { tipo: "erro", texto: "O limite por pessoa vai de 1 a 500." };
  const sessao = await dono();
  if (!sessao) return { tipo: "erro", texto: "Só administradores, entrando com o Google, podem mudar os limites." };
  const { error } = await sessao.admin.from("limites_site").update({ ...linha, atualizado_em: new Date().toISOString(), atualizado_por: sessao.email }).eq("id", 1);
  if (error) {
    console.error("salvarLimites failed:", error.message);
    return { tipo: "erro", texto: "Não consegui salvar agora. Tente de novo." };
  }
  esquecerLimites();
  refresh();
  return { tipo: "ok", texto: "Limites salvos. Valem em até 30 segundos." };
}

// One e-mail to the brand's own inbox, to check the Gmail app password works (owners, 2026-12-07). Goes nowhere else.
export async function mandarEmailTeste(): Promise<RespostaLimites> {
  const sessao = await dono();
  if (!sessao) return { tipo: "erro", texto: "Só administradores, entrando com o Google, podem testar." };
  if (!emailLigado()) return { tipo: "erro", texto: "A senha de app do Gmail (GMAIL_SENHA_APP) não está nesta versão do site." };
  const foi = await enviarEmail({ para: EMPRESA.email, assunto: "Teste do painel · os e-mails do site estão funcionando", paragrafos: ["Este é um teste mandado pelo painel da equipe.", `Pedido por ${sessao.email} em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}.`, "Se chegou, o site já manda a confirmação dos pedidos, o recibo de desistência e os avisos de limite."] });
  return foi ? { tipo: "ok", texto: `Enviado para ${EMPRESA.email}. Confira a caixa de entrada.` } : { tipo: "erro", texto: "O Gmail recusou. Confira se a senha de app na Vercel está certa (16 letras, da conta contato.meranno)." };
}
