import { lerSaldosCache } from "@/lib/estoque-saldo";

// The ready-made tees' balances for the shop's size buttons (components/use-estoque). Just numbers per tee and size.
export const dynamic = "force-dynamic";
export async function GET() {
  const saldos = await lerSaldosCache();
  return Response.json({ saldos }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=30" } });
}
