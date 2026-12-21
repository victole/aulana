import Link from "next/link";
import { can, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dismissOnboarding } from "@/lib/actions";
import { mpEnabled } from "@/lib/integrations";
import { Stat, Title, money, today } from "@/components/ui";

export default async function Home() {
  const u = await requireUser();
  const admin = can(u, "admin.courses");
  return (
    <>
      <Title sub={u.institute_name}>Hola, {u.name} 👋</Title>
      {admin && <AdminHome instituteId={u.institute_id} name={u.name} showGuide={!u.onboarding_done} />}
      {can(u, "classes.own") && !admin && <TeacherHome userId={u.id} />}
      {can(u, "family.account") && u.family_id && <ParentHome familyId={u.family_id} />}
      {u.student_course_id && (
        <Link href={`/courses/${u.student_course_id}`} className="card block hover:border-indigo-400">
          <div className="font-semibold">📚 Ir a mi curso</div>
          <div className="text-sm opacity-60">Material de clase y entrega de tareas</div>
        </Link>
      )}
    </>
  );
}

async function AdminHome({ instituteId, name, showGuide }: { instituteId: number; name: string; showGuide: boolean }) {
  const [s] = await sql`
    select
      (select count(*)::int from courses where institute_id = ${instituteId}) as courses,
      (select count(*)::int from users u join roles r on r.id = u.role_id where u.institute_id = ${instituteId} and r.key = 'teacher') as teachers,
      (select count(*)::int from families where institute_id = ${instituteId}) as families,
      (select count(*)::int from students where institute_id = ${instituteId} and active) as students,
      (select count(*)::int from promotions where institute_id = ${instituteId}) as promotions,
      (select count(*)::int from charges where institute_id = ${instituteId}) as charges,
      (select count(*)::int from notifications where institute_id = ${instituteId}) as notifications,
      (select coalesce(sum(amount), 0)::int from charges where institute_id = ${instituteId} and status = 'pending' and due_date < ${today()}) as overdue,
      (select count(distinct family_id)::int from charges where institute_id = ${instituteId} and status = 'pending' and due_date < ${today()}) as debtors,
      (select coalesce(sum(amount), 0)::int from charges where institute_id = ${instituteId} and status = 'paid' and paid_at >= date_trunc('month', now())) as collected`;

  const steps = [
    { done: s.courses > 0, href: "/courses", title: "Cargá los cursos", text: "Nombre, horario, profesor, valor de la mensualidad y de la matrícula anual." },
    { done: s.teachers > 0, href: "/teachers", title: "Sumá a los profesores", text: "Cada profesor entra desde el celular, ve sus clases y alumnos y sube material." },
    { done: s.families > 0 && s.students > 0, href: "/families", title: "Creá las familias y sus alumnos", text: "Una familia puede tener varios hijos: así se aplican descuentos por hermanos. El teléfono de la familia recibe los WhatsApp." },
    { done: s.promotions > 0, href: "/promotions", title: "Configurá promociones", text: "Ej.: “si la familia tiene 2 o más alumnos, 20% al segundo hijo”. Se aplican solas al generar cuotas." },
    { done: s.charges > 0, href: "/billing", title: "Generá matrícula y mensualidades", text: "Un clic por mes. Los padres ven su cuenta corriente y pagan con MercadoPago." },
    { done: s.notifications > 0, href: "/notifications", title: "Avisá por WhatsApp", text: "A todas las familias, a un curso o solo a las que tienen cuotas vencidas." },
  ];
  const doneCount = steps.filter((x) => x.done).length;

  return (
    <>
      {showGuide && (
        <section className="card mb-6 border-indigo-300 dark:border-indigo-400/40">
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold">Bienvenida a Aulana, {name} 🎉</h2>
              <p className="text-sm opacity-70">
                Todo el instituto en un lugar: alumnos, cursos, cobro de cuotas con descuentos automáticos, pagos online y avisos por WhatsApp.
                Seguí estos pasos (los datos de ejemplo ya están cargados para que pruebes).
              </p>
            </div>
            <form action={dismissOnboarding}><button className="btn-ghost shrink-0">Ocultar guía</button></form>
          </div>
          <div className="mb-3 h-2 rounded-full bg-black/10"><div className="h-2 rounded-full bg-indigo-600" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
          <ol className="grid gap-2 md:grid-cols-2">
            {steps.map((st, i) => (
              <li key={st.href}>
                <Link href={st.href} className="flex gap-3 rounded-lg border border-black/10 p-3 hover:border-indigo-400 dark:border-white/10">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${st.done ? "bg-emerald-500 text-white" : "bg-black/10"}`}>
                    {st.done ? "✓" : i + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{st.title}</span>
                    <span className="block text-xs opacity-70">{st.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs opacity-60">
            Probá también entrar como profesor, padre o alumno (ver usuarios en la pantalla de ingreso) para ver qué ve cada uno.
            {!mpEnabled() && " Pagos en modo demo: MercadoPago se activa cargando las credenciales del instituto."}
          </p>
        </section>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Alumnos activos" value={s.students} />
        <Stat label="Familias" value={s.families} />
        <Stat label="Cobrado este mes" value={money(s.collected)} tone="green" />
        <Stat label={`Deuda vencida (${s.debtors} familias)`} value={money(s.overdue)} tone="red" />
      </div>
    </>
  );
}

async function TeacherHome({ userId }: { userId: number }) {
  const courses = await sql`
    select c.id, c.name, c.schedule, (select count(*)::int from students s where s.course_id = c.id and s.active) as n
    from courses c where c.teacher_id = ${userId} order by c.name`;
  return (
    <section>
      <h2 className="mb-2 font-semibold">Mis clases</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} href={`/courses/${c.id}`} className="card block hover:border-indigo-400">
            <div className="font-semibold">{c.name}</div>
            <div className="text-sm opacity-60">{c.schedule} · {c.n} alumnos</div>
          </Link>
        ))}
      </div>
    </section>
  );
}

async function ParentHome({ familyId }: { familyId: number }) {
  const [d] = await sql`
    select coalesce(sum(amount), 0)::int as debt, count(*)::int as n
    from charges where family_id = ${familyId} and status = 'pending'`;
  return (
    <Link href="/account" className="card mb-4 block hover:border-indigo-400">
      <div className="text-sm opacity-60">Saldo pendiente de la familia</div>
      <div className={`text-3xl font-bold ${d.debt ? "text-red-600" : "text-emerald-600"}`}>{money(d.debt)}</div>
      <div className="text-sm">{d.n ? `${d.n} cuota(s) por pagar → Ver y pagar` : "¡Todo al día! ✅"}</div>
    </Link>
  );
}
