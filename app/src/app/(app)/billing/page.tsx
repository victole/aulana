import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { generateCharges, markPaid } from "@/lib/actions";
import { ChargeStatus, Help, Stat, Title, today } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { SubmitButton } from "@/components/client";

export default async function Charges({ searchParams }: PageProps<"/billing">) {
  const [u, t] = await Promise.all([requireUser("admin.billing"), getT()]);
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
      <Title>{t.billing.title}</Title>
      <Help title={t.billing.helpTitle}>
        {t.billing.help.map((p, i) => <p key={i}>{p}</p>)}
      </Help>
      {sp.generated && <p className="card mb-4 border-accent text-sm">{t.billing.generated(String(sp.period), String(sp.generated))}</p>}

      <div className="mb-6 grid gap-3 md:grid-cols-2">
        <form action={generateCharges} className="card flex flex-wrap items-end gap-2">
          <input type="hidden" name="kind" value="monthly" />
          <label className="block grow"><span className="label">{t.billing.monthlyOf}</span><input className="input" type="month" name="period" required defaultValue={nextMonth} /></label>
          <label className="block"><span className="label">{t.common.due}</span><input className="input" type="date" name="due_date" /></label>
          <SubmitButton className="btn">{t.billing.generate}</SubmitButton>
        </form>
        <form action={generateCharges} className="card flex flex-wrap items-end gap-2">
          <input type="hidden" name="kind" value="enrollment" />
          <label className="block grow"><span className="label">{t.billing.yearlyEnrollment}</span><input className="input" type="number" name="period" required defaultValue={now.getFullYear() + 1} min="2020" max="2100" /></label>
          <label className="block"><span className="label">{t.common.due}</span><input className="input" type="date" name="due_date" /></label>
          <SubmitButton className="btn">{t.billing.generate}</SubmitButton>
        </form>
      </div>

      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        {periods.map((p) => (
          <Link key={p} href={`/billing?period=${p}`} className={`btn-ghost ${p === period ? "bg-accent text-paper" : ""}`}>{p}</Link>
        ))}
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t.billing.billed} value={t.money(total)} />
        <Stat label={t.billing.collected} value={t.money(paid)} tone="green" />
        <Stat label={t.billing.pending} value={t.money(total - paid)} tone="red" />
        <Stat label={t.billing.discounts} value={t.money(discounts)} />
      </div>
      <div className="mb-2 flex gap-2 text-sm">
        {t.billing.filters.map(([v, l]) => (
          <Link key={v} href={`/billing?period=${period}&status=${v}`} className={`underline ${status === v ? "font-bold" : "text-muted"}`}>{l}</Link>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>{t.common.family}</th><th>{t.common.student}</th><th>{t.common.concept}</th><th>{t.common.amount}</th><th>{t.common.status}</th><th></th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td><Link className="underline" href={`/families/${c.fid}`}>{c.family}</Link></td>
                <td>{c.student}</td>
                <td>{t.kind[c.kind]}</td>
                <td>{t.money(c.amount)}{c.discount > 0 && <div className="text-xs text-accent">-{t.money(c.discount)} {c.promo}</div>}</td>
                <td><ChargeStatus status={c.status} due={c.due_date} />{c.payment_method && <div className="text-xs text-muted">{t.payment[c.payment_method] ?? c.payment_method}</div>}</td>
                <td>{c.status === "pending" && <form action={markPaid}><input type="hidden" name="id" value={c.id} /><SubmitButton className="btn-ghost">{t.billing.markPaid}</SubmitButton></form>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="text-sm text-muted">{t.billing.empty}</p>}
      </div>
    </>
  );
}
