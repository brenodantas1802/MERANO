import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { conferirBanco, conferirOpenRouter } from "@/lib/avisos";

// Called once a day (9h in Brasília) by the Vercel cron in vercel.json.
// 1. Keeps the database awake: on the free plan Supabase paused a project after a week of little use (the project is
//    on Pro since, but the call is harmless). public.manter_ativo() only returns the time.
// 2. The day's check of what the site depends on (lib/avisos, owners, 2026-12-06): the database and the files against
//    the Supabase plan, and the OpenRouter balance. Anything running out goes to the team by e-mail.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  const { error } = await supabase.rpc("manter_ativo");
  if (error) console.error("manter-ativo:", error.message);
  await Promise.all([conferirBanco(), conferirOpenRouter()]).catch((erro) => console.error("avisos:", erro instanceof Error ? erro.message : erro));
  return NextResponse.json({ ok: !error, at: new Date().toISOString() });
}
