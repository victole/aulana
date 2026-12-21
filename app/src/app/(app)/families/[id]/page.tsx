import { notFound } from "next/navigation";
import { can, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addParent, addStudent, markPaid, updateStudent } from "@/lib/actions";
import { waLink } from "@/lib/integrations";
import { ChargeStatus, Help, Title, fmtDate, kindLabel, money } from "@/components/ui";

export default async function Family({ params }: PageProps<"/families/[id]">) {
  const u = await requireUser("admin.people");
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
      <Title sub={<>{f.phone ? <a className="underline" href={waLink(f.phone, `Hola ${f.name}, `)} target="_blank">WhatsApp {f.phone}</a> : "Sin teléfono"} · {f.email ?? "sin email"}</>}>
        {f.name}
      </Title>
      <Help title="Ficha de la familia">
        <p>El <b>orden de los alumnos</b> (por fecha de inscripción) define quién es el 1º, 2º, 3º hijo para las promociones.</p>
        <p>Si le cargás email a un alumno o padre, puede entrar al portal (clave inicial: la que indiques, o <code>demo1234</code>).</p>
      </Help>

      <section className="card mb-4 overflow-x-auto">
        <h2 className="mb-2 font-semibold">Alumnos</h2>
        <table className="table">
          <thead><tr><th>#</th><th>Alumno</th><th>Curso / estado</th></tr></thead>
          <tbody>
            {students.map((s, i) => (
              <tr key={s.id}>
                <td>{i + 1}º</td>
                <td>{s.name}<div className="text-xs opacity-60">{s.email ?? "sin acceso al portal"} · desde {fmtDate(s.enrolled_at)}</div></td>
                <td>
                  <form action={updateStudent} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={s.id} />
                    <select className="input w-auto" name="course_id" defaultValue={s.course_id ?? ""}>
                      <option value="">— Sin curso —</option>
                      {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <label className="text-xs"><input type="checkbox" name="active" defaultChecked={s.active} /> Activo</label>
                    <button className="btn-ghost">Guardar</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <form action={addStudent} className="mt-3 grid gap-2 border-t border-black/10 pt-3 md:grid-cols-3 dark:border-white/10">
          <input type="hidden" name="family_id" value={id} />
          <input className="input" name="name" required placeholder="Nombre y apellido del alumno" />
          <select className="input" name="course_id" required defaultValue="">
            <option value="" disabled>Curso…</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input className="input" name="birthdate" type="date" title="Fecha de nacimiento" />
          <input className="input" name="email" type="email" placeholder="Email para el portal (opcional)" />
          <input className="input" name="password" placeholder="Clave inicial (opcional)" />
          <button className="btn">Agregar alumno</button>
        </form>
      </section>

      <section className="card mb-4">
        <h2 className="mb-2 font-semibold">Padres / tutores con acceso</h2>
        <ul className="text-sm">
          {parents.map((p) => <li key={p.id}>{p.name} · <code>{p.email}</code> · {p.phone ?? ""}</li>)}
          {!parents.length && <li className="opacity-60">Nadie tiene acceso todavía.</li>}
        </ul>
        <form action={addParent} className="mt-3 grid gap-2 border-t border-black/10 pt-3 md:grid-cols-4 dark:border-white/10">
          <input type="hidden" name="family_id" value={id} />
          <input className="input" name="name" required placeholder="Nombre" />
          <input className="input" name="email" type="email" required placeholder="Email" />
          <input className="input" name="password" placeholder="Clave inicial" />
          <button className="btn">Dar acceso</button>
        </form>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">Cuenta corriente · saldo {money(debt)}</h2>
        <table className="table">
          <thead><tr><th>Período</th><th>Concepto</th><th>Alumno</th><th>Importe</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {charges.map((c) => (
              <tr key={c.id}>
                <td>{c.period}</td>
                <td>{kindLabel(c.kind)}</td>
                <td>{c.student}</td>
                <td>{money(c.amount)}{c.discount > 0 && <div className="text-xs text-emerald-700">-{money(c.discount)} {c.promo}</div>}</td>
                <td><ChargeStatus status={c.status} due={c.due_date} /></td>
                <td>
                  {c.status === "pending" && can(u, "admin.billing") && (
                    <form action={markPaid}><input type="hidden" name="id" value={c.id} /><button className="btn-ghost">Cobrado en efectivo</button></form>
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
