"use server";

import { refresh } from "next/cache";
import { dono } from "./dono";
import { isOwner } from "@/lib/owners";

// The company's passwords (owners, 2026-12-07: "uma parte com todas as nossas senhas"). Fixed owners only
// (OWNER_EMAILS), never the administrators made in the panel. The password is kept in Supabase Vault through the
// cofre_* functions (migration cofre_senhas); the page only ever gets the name, login, link and notes, and a password
// reaches the browser only when an owner asks for that one.
async function donoFixo() {
  const sessao = await dono();
  return sessao && isOwner(sessao.email) ? sessao : null;
}

export type RespostaCofre = { tipo: "ok" | "erro"; texto: string } | null;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function salvarSenha(_anterior: RespostaCofre, form: FormData): Promise<RespostaCofre> {
  const ler = (campo: string) => String(form.get(campo) ?? "").trim();
  const id = ler("id"), nome = ler("nome"), usuario = ler("usuario"), link = ler("link"), notas = ler("notas");
  const senha = String(form.get("senha") ?? "");
  if (id && !UUID.test(id)) return { tipo: "erro", texto: "Entrada inválida." };
  if (!nome || nome.length > 80) return { tipo: "erro", texto: "Dê um nome de até 80 letras (ex.: Instagram)." };
  if (usuario.length > 200 || link.length > 300 || notas.length > 1000 || senha.length > 500) return { tipo: "erro", texto: "Algum campo ficou comprido demais." };
  if (link && !/^https?:\/\//i.test(link)) return { tipo: "erro", texto: "O link começa com https://" };
  const sessao = await donoFixo();
  if (!sessao) return { tipo: "erro", texto: "Só os donos, entrando com o Google, mexem nas senhas." };
  const { error } = await sessao.admin.rpc("cofre_salvar", { p_id: id || null, p_nome: nome, p_usuario: usuario, p_link: link, p_notas: notas, p_senha: senha, p_por: sessao.email });
  if (error) {
    console.error("salvarSenha failed:", error.message);
    return { tipo: "erro", texto: "Não consegui salvar agora. Tente de novo." };
  }
  refresh();
  return { tipo: "ok", texto: id ? "Salvo." : "Senha guardada." };
}

export async function revelarSenha(id: string): Promise<{ ok: true; senha: string } | { ok: false; erro: string }> {
  if (!UUID.test(id)) return { ok: false, erro: "Entrada inválida." };
  const sessao = await donoFixo();
  if (!sessao) return { ok: false, erro: "Só os donos veem as senhas." };
  const { data, error } = await sessao.admin.rpc("cofre_revelar", { p_id: id, p_por: sessao.email });
  if (error) {
    console.error("revelarSenha failed:", error.message);
    return { ok: false, erro: "Não consegui abrir agora." };
  }
  return typeof data === "string" ? { ok: true, senha: data } : { ok: false, erro: "Ainda sem senha guardada." };
}

export async function apagarSenha(id: string): Promise<{ ok: boolean; erro?: string }> {
  if (!UUID.test(id)) return { ok: false, erro: "Entrada inválida." };
  const sessao = await donoFixo();
  if (!sessao) return { ok: false, erro: "Só os donos mexem nas senhas." };
  const { error } = await sessao.admin.rpc("cofre_apagar", { p_id: id });
  if (error) {
    console.error("apagarSenha failed:", error.message);
    return { ok: false, erro: "Não consegui apagar agora." };
  }
  refresh();
  return { ok: true };
}
