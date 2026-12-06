import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createSecretClient } from "@/lib/supabase/publico";
import { conferirRetorno } from "@/lib/pagamento";
import type { Pedido } from "@/lib/pedidos";
import { PedidoVista } from "./vista";

export const metadata: Metadata = { title: "Seu pedido | MERANNO", robots: { index: false, follow: false } };

// An order's own page: where the payment provider sends the customer back, and the link to follow the order later
// ("Acompanhar pedido" in Meus pedidos and in every order e-mail). The address is the order's random id, so only whoever
// got the link sees it. What it shows is in ./vista.
export default async function PedidoPage({ params }: PageProps<"/pedido/[id]">) {
  const { id } = await params;
  // Always read fresh at request time: an order's status changes, so the page must never be kept prerendered.
  await connection();
  const admin = createSecretClient();
  if (!admin || !/^[0-9a-f-]{36}$/.test(id)) notFound();

  const ler = async () => (await admin.from("pedidos").select("*").eq("id", id).maybeSingle()).data as Pedido | null;
  let pedido = await ler();
  if (!pedido) notFound();

  // Back from the payment: confirm it right away instead of waiting for the notification.
  if (await conferirRetorno(admin, pedido).catch(() => false)) pedido = (await ler()) ?? pedido;

  return <PedidoVista pedido={pedido} />;
}
