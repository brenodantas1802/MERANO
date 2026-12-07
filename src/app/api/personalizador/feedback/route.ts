import { NextResponse } from "next/server";
import { z } from "zod";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";
import { createSecretClient } from "@/lib/supabase/publico";
import { createClient } from "@/lib/supabase/server";

// Feedback do Personalizador (owners, 2026-12-07): ao fim, quando a peça vai para o carrinho ou para a validação, o
// cliente pode dar uma nota de 1 a 5 e escrever o que achou. A tabela feedback_personalizador é fechada à chave
// pública: só esta rota grava, com a chave secreta, depois das próprias checagens.
const isRateLimited = createRateLimiter(5);

const schema = z.object({
  nota: z.number().int().min(1, "Escolha uma nota.").max(5),
  texto: z.string().trim().max(1000, "Escreva até 1000 caracteres.").default(""),
  momento: z.enum(["carrinho", "validacao"]),
  celular: z.boolean().default(false),
});

export async function POST(request: Request) {
  if (isRateLimited(clientKey(request))) return NextResponse.json({ error: "Muitos envios seguidos. Tente de novo mais tarde." }, { status: 429 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const supabase = createSecretClient();
  if (!supabase) return NextResponse.json({ error: "Supabase não configurado no servidor." }, { status: 500 });
  const { data: { user } } = await (await createClient()).auth.getUser().catch(() => ({ data: { user: null } }));
  const { nota, texto, momento, celular } = parsed.data;
  const { error } = await supabase.from("feedback_personalizador").insert({ nota, texto, momento, celular, usuario_id: user?.id ?? null });
  if (error) {
    console.error("feedback_personalizador insert failed:", error.message);
    return NextResponse.json({ error: "Não consegui enviar agora. Tente de novo." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
