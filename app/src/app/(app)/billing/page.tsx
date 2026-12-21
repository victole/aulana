import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { generateCharges, markPaid } from "@/lib/actions";
import { ChargeStatus, Help, Stat, Title, kindLabel, money, paymentLabel, today } from "@/components/ui";

export default async function Charges({ searchParams }: PageProps<"/billing">) {
  const u = await requireUser("admin.billing");
  const sp = await searchParams;
  const periods = (await sql`select distinct period from charges where institute_id = ${u.institute_id} order by period desc`).map((r) => r.period as string);
  const period = String(sp.period ?? periods[0] ?? "");
  const status = String(sp.status ?? "");
  const rows = await sql`
    select ch.*, s.name as student, f.name as family, f.id as fid from charges ch
    join students s on s.id = ch.student_id join families f on f.id = ch.family_id
    where ch.institute_id = ${u.institute_id} and ch.period = ${period}
      and (${status === ""} or (${status === "overdue"} and ch.status = 'pending' and ch.due_date < ${today()}) or ch.status = ${status})
    order by f.name, s.name`;
  const total = rows.reduce((a, c) => a + c.amount, 0);
  const paid = rows.filter((c) => c.status === "paid").reduce((a, c) => a + c.amount, 0);
  const discounts = rows.reduce((a, c) => a + c.discount, 0);
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().slice(0, 7);

  return (
    <>
      <Title>Cuotas y cobros</Title>
      <Help title="Cómo se cobra">
        <p><b>1.</b> Generá la matrícula del año y cada mes las mensualidades. El sistema toma el valor del curso de cada alumno y <b>aplica las promociones</b> automáticamente. Generar dos veces el mismo período no duplica nada.</p>
        <p><b>2.</b> Los padres ven sus cuotas en su portal y pagan con MercadoPago; el pago se acredita solo. Si pagan en efectivo, marcalo con “Cobrado”.</p>
      </Help>
      {sp.generated && <p className="card mb-4 border-emerald-300 text-sm">✅ Período {String(sp.period)}: {String(sp.generated)} cuotas calculadas (las existentes no se tocan).</p>}

      <div className="mb-6 grid gap-3 md:grid-cols-2">
        <form action={generateCharges} className="card flex flex-wrap items-end gap-2">
          <input type="hidden" name="kind" value="monthly" />
          <div className="grow"><label className="label">Mensualidad del mes</label><input className="input" type="month" name="period" required defaultValue={nextMonth} /></div>
          <div><label className="label">Vence</label><input className="input" type="date" name="due_date" /></div>
          <button className="btn">Generar</button>
        </form>
        <form action={generateCharges} className="card flex flex-wrap items-end gap-2">
          <input type="hidden" name="kind" value="enrollment" />
          <div className="grow"><label className="label">Matrícula anual</label><input className="input" type="number" name="period" required defaultValue={now.getFullYear() + 1} min="2020" max="2100" /></div>
          <div><label className="label">Vence</label><input className="input" type="date" name="due_date" /></div>
          <button className="btn">Generar</button>
        </form>
      </div>

      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        {periods.map((p) => (
          <Link key={p} href={`/billing?period=${p}`} className={`btn-ghost ${p === period ? "bg-indigo-600 text-white" : ""}`}>{p}</Link>
        ))}
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Facturado" value={money(total)} />
        <Stat label="Cobrado" value={money(paid)} tone="green" />
        <Stat label="Pendiente" value={money(total - paid)} tone="red" />
        <Stat label="Descuentos otorgados" value={money(discounts)} />
      </div>
      <div className="mb-2 flex gap-2 text-sm">
        {[["", "Todas"], ["pending", "Pendientes"], ["overdue", "Vencidas"], ["paid", "Pagadas"]].map(([v, l]) => (
          <Link key={v} href={`/billing?period=${period}&status=${v}`} className={`underline ${status === v ? "font-bold" : "opacity-60"}`}>{l}</Link>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Familia</th><th>Alumno</th><th>Concepto</th><th>Importe</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td><Link className="underline" href={`/families/${c.fid}`}>{c.family}</Link></td>
                <td>{c.student}</td>
                <td>{kindLabel(c.kind)}</td>
                <td>{money(c.amount)}{c.discount > 0 && <div className="text-xs text-emerald-700">-{money(c.discount)} {c.promo}</div>}</td>
                <td><ChargeStatus status={c.status} due={c.due_date} />{c.payment_method && <div className="text-xs opacity-60">{paymentLabel(c.payment_method)}</div>}</td>
                <td>{c.status === "pending" && <form action={markPaid}><input type="hidden" name="id" value={c.id} /><button className="btn-ghost">Cobrado</button></form>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="text-sm opacity-60">No hay cuotas para mostrar.</p>}
      </div>
    </>
  );
}
