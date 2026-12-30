import { currentInstitute, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { payCharge } from "@/lib/actions";
import { mpEnabled } from "@/lib/integrations";
import { ChargeStatus, Help, Title } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { SubmitButton } from "@/components/client";

export default async function Account({ searchParams }: PageProps<"/account">) {
  const [u, t] = await Promise.all([requireUser("family.account"), getT()]);
  const payment = String((await searchParams).payment ?? "");
  const charges = u.family_id
    ? await sql`select ch.*, s.name as student from charges ch join students s on s.id = ch.student_id
                where ch.family_id = ${u.family_id} order by ch.status desc, ch.due_date desc, s.name`
    : [];
  const debt = charges.filter((c) => c.status === "pending").reduce((a, c) => a + c.amount, 0);
  const demo = !mpEnabled();
  const inst = (await currentInstitute())!;
  const contact = [inst.phone, inst.email, inst.address].filter(Boolean);

  return (
    <>
      <Title>{t.account.title}</Title>
      <Help title={t.account.helpTitle}>
        {t.account.help.map((p, i) => <p key={i}>{p}</p>)}
        {contact.length > 0 && <p>{t.account.contact(inst.name, contact.join(" · "))}</p>}
      </Help>
      {t.account.payment[payment] && <p className="card mb-4 text-sm">{t.account.payment[payment]}</p>}
      <div className="card mb-4">
        <div className="text-sm text-muted">{t.account.balance}</div>
        <div className={`text-3xl font-bold ${debt ? "text-alert" : "text-accent"}`}>{t.money(debt)}</div>
      </div>
      <div className="space-y-2">
        {charges.map((c) => (
          <div key={c.id} className="card flex items-center justify-between gap-3">
            <div>
              <div className="font-medium">{t.kind[c.kind]} {c.period} · {c.student}</div>
              <div className="text-xs text-muted">
                {t.account.due(t.date(c.due_date))}{c.discount > 0 && <> · <span className="text-accent">{c.promo}: -{t.money(c.discount)}</span></>}
                {c.paid_at && <> · {t.account.paidOn(t.date(c.paid_at))}</>}
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <div className="font-bold">{t.money(c.amount)}</div>
              {c.status === "pending"
                ? <form action={payCharge}><input type="hidden" name="id" value={c.id} /><SubmitButton className="btn">{demo ? t.account.simulate : t.account.pay}</SubmitButton></form>
                : <ChargeStatus status={c.status} due={c.due_date} />}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
