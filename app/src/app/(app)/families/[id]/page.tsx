import { notFound } from "next/navigation";
import { can, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addParent, addStudent, markPaid, updateStudent } from "@/lib/actions";
import { waLink } from "@/lib/integrations";
import { ChargeStatus, Help, Title } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { Form, SubmitButton } from "@/components/client";

export default async function Family({ params }: PageProps<"/families/[id]">) {
  const [u, t] = await Promise.all([requireUser("admin.people"), getT()]);
  const id = Number((await params).id);
  const [f] = await sql`select * from families where id = ${id} and institute_id = ${u.institute_id}`;
  if (!f) notFound();
  const students = await sql`select s.*, us.email from students s left join users us on us.id = s.user_id where s.family_id = ${id} order by s.enrolled_at, s.id`;
  const parents = await sql`select id, name, email, phone from users where family_id = ${id}`;
  const courses = await sql`select id, name from courses where institute_id = ${u.institute_id} order by name`;
  const charges = await sql`
    select ch.*, s.name as student from charges ch join students s on s.id = ch.student_id
    where ch.family_id = ${id} order by ch.period desc, s.name`;
  const debt = charges.filter((c) => c.status === "pending").reduce((a, c) => a + c.amount, 0);

  return (
    <>
      <Title sub={<>{f.phone ? <a className="underline" href={waLink(f.phone, t.families.waGreeting(f.name))} target="_blank">WhatsApp {f.phone}</a> : t.families.noPhone} · {f.email ?? t.families.noEmail}</>}>
        {f.name}
      </Title>
      <Help title={t.families.sheetTitle}>
        {t.families.sheetHelp.map((p, i) => <p key={i}>{p}</p>)}
      </Help>

      <section className="card mb-4 overflow-x-auto">
        <h2 className="mb-2 font-semibold">{t.common.students}</h2>
        <table className="table">
          <thead><tr><th>#</th><th>{t.common.student}</th><th>{t.families.courseStatus}</th></tr></thead>
          <tbody>
            {students.map((s, i) => (
              <tr key={s.id}>
                <td>{i + 1}º</td>
                <td>{s.name}<div className="text-xs text-muted">{s.email ?? t.families.noPortal} · {t.families.since(t.date(s.enrolled_at))}</div></td>
                <td>
                  <form action={updateStudent} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={s.id} />
                    <select className="input w-auto" name="course_id" aria-label={t.common.course} defaultValue={s.course_id ?? ""}>
                      <option value="">{t.families.noCourse}</option>
                      {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <label className="text-xs"><input type="checkbox" name="active" defaultChecked={s.active} /> {t.common.active}</label>
                    <SubmitButton className="btn-ghost">{t.common.save}</SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Form action={addStudent} className="mt-3 grid gap-2 border-t border-line pt-3 md:grid-cols-3">
          <input type="hidden" name="family_id" value={id} />
          <input className="input" name="name" required placeholder={t.families.studentNamePlaceholder} aria-label={t.families.studentNamePlaceholder} />
          <select className="input" name="course_id" required aria-label={t.common.course} defaultValue="">
            <option value="" disabled>{t.families.coursePick}</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input className="input" name="birthdate" type="date" aria-label={t.families.birthdate} title={t.families.birthdate} />
          <input className="input" name="email" type="email" autoComplete="off" spellCheck={false} placeholder={t.families.portalEmail} aria-label={t.families.portalEmail} />
          <input className="input" name="password" autoComplete="off" placeholder={t.common.initialPasswordOptional} aria-label={t.common.initialPasswordOptional} />
          <SubmitButton className="btn">{t.families.addStudent}</SubmitButton>
        </Form>
      </section>

      <section className="card mb-4">
        <h2 className="mb-2 font-semibold">{t.families.parents}</h2>
        <ul className="text-sm">
          {parents.map((p) => <li key={p.id}>{p.name} · <code>{p.email}</code> · {p.phone ?? ""}</li>)}
          {!parents.length && <li className="text-muted">{t.families.noParents}</li>}
        </ul>
        <Form action={addParent} className="mt-3 grid gap-2 border-t border-line pt-3 md:grid-cols-4">
          <input type="hidden" name="family_id" value={id} />
          <input className="input" name="name" required placeholder={t.common.name} aria-label={t.common.name} />
          <input className="input" name="email" type="email" autoComplete="off" spellCheck={false} required placeholder={t.common.email} aria-label={t.common.email} />
          <input className="input" name="password" autoComplete="off" placeholder={t.common.initialPassword} aria-label={t.common.initialPassword} />
          <SubmitButton className="btn">{t.families.grantAccess}</SubmitButton>
        </Form>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">{t.families.ledger(t.money(debt))}</h2>
        <table className="table">
          <thead><tr><th>{t.common.period}</th><th>{t.common.concept}</th><th>{t.common.student}</th><th>{t.common.amount}</th><th>{t.common.status}</th><th></th></tr></thead>
          <tbody>
            {charges.map((c) => (
              <tr key={c.id}>
                <td>{c.period}</td>
                <td>{t.kind[c.kind]}</td>
                <td>{c.student}</td>
                <td>{t.money(c.amount)}{c.discount > 0 && <div className="text-xs text-accent">-{t.money(c.discount)} {c.promo}</div>}</td>
                <td><ChargeStatus status={c.status} due={c.due_date} /></td>
                <td>
                  {c.status === "pending" && can(u, "admin.billing") && (
                    <form action={markPaid}><input type="hidden" name="id" value={c.id} /><SubmitButton className="btn-ghost">{t.families.paidCash}</SubmitButton></form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
