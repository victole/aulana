import { sql } from "@/lib/db";
import { getPayment } from "@/lib/integrations";

// MercadoPago notifies here. The body is not trusted: the payment is re-fetched from MP's API with our token.
export async function POST(req: Request) {
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const type = body.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const id = body.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id");
  if (type !== "payment" || !id) return Response.json({ ignored: true });

  const p = await getPayment(String(id));
  if (p?.status === "approved" && p.external_reference) {
    // Idempotent: pending → paid only once, and only if the amount matches.
    await sql`update charges set status = 'paid', paid_at = now(), payment_method = 'mercadopago', payment_ref = ${String(p.id)}
              where id = ${Number(p.external_reference)} and status = 'pending' and amount <= ${p.transaction_amount}`;
  }
  return Response.json({ ok: true });
}
