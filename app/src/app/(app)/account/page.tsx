import { currentInstitute, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { payCharge } from "@/lib/actions";
import { mpEnabled } from "@/lib/integrations";
import { ChargeStatus, Help, Title, fmtDate, kindLabel, money } from "@/components/ui";

const MSG: Record<string, string> = {
  ok: "✅ ¡Pago registrado! Gracias.",
  pending: "⏳ El pago quedó pendiente de acreditación (ej. efectivo). Se actualizará solo.",
  error: "❌ El pago no se completó. Podés intentar de nuevo.",
};

export default async function Account({ searchParams }: PageProps<"/account">) {
  const u = await requireUser("family.account");
  const payment = String((await searchParams).payment ?? "");
  const charges = u.family_id
    ? await sql`select ch.*, s.name as student from charges ch join students s on s.id = ch.student_id
                where ch.family_id = ${u.family_id} order by ch.status desc, ch.due_date desc, s.name`
    : [];
  const debt = charges.filter((c) => c.status === "pending").reduce((a, c) => a + c.amount, 0);
  const demo = !mpEnabled();
  const inst = await currentInstitute();
  const contact = [inst.phone && `📞 ${inst.phone}`, inst.email && `✉️ ${inst.email}`, inst.address && `📍 ${inst.address}`].filter(Boolean);

  return (
    <>
      <Title>Cuenta corriente</Title>
      <Help title="Tu cuenta con el instituto">
        <p>Acá ves todas las cuotas de tus hijos: cuáles están pagas y cuáles se deben. Tocá <b>Pagar</b> para abonar con MercadoPago (tarjeta, dinero en cuenta o efectivo en Rapipago/Pago Fácil).</p>
        <p>Los descuentos por hermanos u otras promociones ya están aplicados.</p>
        {contact.length > 0 && <p>¿Dudas? Contactá a {inst.name}: {contact.join(" · ")}</p>}
      </Help>
      {MSG[payment] && <p className="card mb-4 text-sm">{MSG[payment]}</p>}
      <div className="card mb-4">
        <div className="text-sm opacity-60">Saldo pendiente</div>
        <div className={`text-3xl font-bold ${debt ? "text-red-600" : "text-emerald-600"}`}>{money(debt)}</div>
      </div>
      <div className="space-y-2">
        {charges.map((c) => (
          <div key={c.id} className="card flex items-center justify-between gap-3">
            <div>
              <div className="font-medium">{kindLabel(c.kind)} {c.period} · {c.student}</div>
              <div className="text-xs opacity-60">
                Vence {fmtDate(c.due_date)}{c.discount > 0 && <> · <span className="text-emerald-700">{c.promo}: -{money(c.discount)}</span></>}
                {c.paid_at && <> · pagada el {fmtDate(c.paid_at)}</>}
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <div className="font-bold">{money(c.amount)}</div>
              {c.status === "pending"
                ? <form action={payCharge}><input type="hidden" name="id" value={c.id} /><button className="btn">{demo ? "Simular pago" : "Pagar"}</button></form>
                : <ChargeStatus status={c.status} due={c.due_date} />}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
