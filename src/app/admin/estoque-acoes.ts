"use server";

import { refresh } from "next/cache";
import { dono } from "./dono";
import { PECAS_ESTOQUE, TAMANHOS_ESTOQUE } from "@/lib/estoque";

// A manual stock change from the panel (owners, 2026-12-14), always with a reason. "contagem" takes the number counted on
// the shelf and writes the difference; "producao" adds; "perda" takes out; "ajuste" adds or takes out what is typed.
export type RespostaEstoque = { tipo: "ok" | "erro"; texto: string } | null;
const TIPOS = ["contagem", "producao", "perda", "ajuste"] as const;

export async function ajustarEstoque(_anterior: RespostaEstoque, form: FormData): Promise<RespostaEstoque> {
  const peca = String(form.get("peca") ?? ""), tamanho = String(form.get("tamanho") ?? ""), tipo = String(form.get("tipo") ?? "");
  const numero = Number(String(form.get("quantidade") ?? "").replace(",", "."));
  const motivo = String(form.get("motivo") ?? "").trim().slice(0, 300);
  if (!PECAS_ESTOQUE.some((p) => p.id === peca) || !(TAMANHOS_ESTOQUE as readonly string[]).includes(tamanho) || !(TIPOS as readonly string[]).includes(tipo)) return { tipo: "erro", texto: "Escolha a camiseta, o tamanho e o tipo." };
  if (!Number.isInteger(numero) || Math.abs(numero) > 500 || (tipo !== "ajuste" && numero < 0)) return { tipo: "erro", texto: "Quantidade inválida." };
  if (motivo.length < 3) return { tipo: "erro", texto: "Escreva o motivo do ajuste." };
  const sessao = await dono();
  if (!sessao) return { tipo: "erro", texto: "Só os donos podem mexer no estoque." };
  const { data: linhas, error } = await sessao.admin.from("estoque_movimentos").select("quantidade").eq("peca", peca).eq("tamanho", tamanho);
  if (error) return { tipo: "erro", texto: "O estoque ainda não foi ligado no banco (migração pendente)." };
  const saldo = (linhas ?? []).reduce((s, l) => s + Number(l.quantidade), 0);
  const quantidade = tipo === "contagem" ? numero - saldo : tipo === "perda" ? -numero : numero;
  if (!quantidade) return { tipo: "ok", texto: `Nada mudou: o saldo já era ${saldo}.` };
  const { error: erro } = await sessao.admin.from("estoque_movimentos").insert({ chave: `ajuste:${crypto.randomUUID()}`, peca, tamanho, quantidade, tipo, motivo, responsavel: sessao.email });
  if (erro) return { tipo: "erro", texto: "Não consegui salvar. Tente de novo." };
  refresh();
  const nome = PECAS_ESTOQUE.find((p) => p.id === peca)?.nome;
  return { tipo: "ok", texto: `${nome} ${tamanho}: saldo ${saldo} → ${saldo + quantidade}.` };
}
