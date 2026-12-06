"use server";

import { refresh } from "next/cache";
import { dono } from "./dono";
import { esquecerLimites } from "@/lib/limites";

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
