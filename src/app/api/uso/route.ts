import { NextResponse } from "next/server";
import { ehAdmin } from "@/lib/admins";
import { createClient } from "@/lib/supabase/server";
import { createSecretClient } from "@/lib/supabase/publico";

// Records one usage event (lib/uso.ts). Only known tools and events; owners signed in are skipped; repeats on the same
// day are ignored by the table's unique key, so the panel counts people per day.
const EVENTOS: Record<string, string[]> = {
  fit: ["abriu", "preencheu", "completou"],
  personalizador: ["abriu", "criou", "enviou"],
  pedido: ["criado"],
};

export async function POST(request: Request) {
  const corpo = await request.json().catch(() => null);
  const visitante = typeof corpo?.visitante === "string" ? corpo.visitante.slice(0, 64) : "";
  const { ferramenta, evento } = corpo ?? {};
  if (visitante.length < 8 || !EVENTOS[ferramenta]?.includes(evento)) return NextResponse.json({ ok: false }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.email && user.email_confirmed_at) {
    const { data } = await supabase.auth.getClaims();
    if (await ehAdmin(user.email, data?.claims.amr)) return NextResponse.json({ ok: true, dono: true });
  }
  const admin = createSecretClient();
  if (!admin) return NextResponse.json({ ok: false }, { status: 503 });
  const origem = typeof corpo.origem === "string" ? corpo.origem.slice(0, 32) : null;
  const dados = corpo.dados && typeof corpo.dados === "object" && JSON.stringify(corpo.dados).length < 500 ? corpo.dados : null;
  // Orders count one by one: the order id takes the place of the visitor, so a second order on the same day is kept.
  const quem = ferramenta === "pedido" && typeof dados?.pedido === "string" && dados.pedido.length >= 8 && dados.pedido.length <= 64 ? dados.pedido : visitante;
  await admin.from("uso_eventos").upsert({ visitante: quem, ferramenta, evento, origem, dados }, { onConflict: "visitante,ferramenta,evento,dia", ignoreDuplicates: true });
  return NextResponse.json({ ok: true });
}
