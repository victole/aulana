import Link from "next/link";
import { can, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dismissOnboarding } from "@/lib/actions";
import { mpEnabled } from "@/lib/integrations";
import { Stat, Title, today } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { SubmitButton } from "@/components/client";

export default async function Home() {
  const [u, t] = await Promise.all([requireUser(), getT()]);
  const admin = can(u, "admin.courses");
  return (
    <>
      <Title sub={u.institute_name}>{t.dashboard.hello(u.name)}</Title>
      {admin && <AdminHome instituteId={u.institute_id} name={u.name} showGuide={!u.onboarding_done} />}
      {can(u, "classes.own") && !admin && <TeacherHome userId={u.id} />}
      {can(u, "family.account") && u.family_id && <ParentHome familyId={u.family_id} />}
      {u.student_course_id && (
        <Link href={`/courses/${u.student_course_id}`} className="card block hover:border-accent">
          <div className="font-semibold">{t.dashboard.goToCourse}</div>
          <div className="text-sm text-muted">{t.dashboard.goToCourseText}</div>
        </Link>
      )}
    </>
  );
}

async function AdminHome({ instituteId, name, showGuide }: { instituteId: number; name: string; showGuide: boolean }) {
  const t = await getT();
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

  const step = (key: string, done: boolean) => ({ done, href: `/${key}`, title: t.dashboard.steps[key][0], text: t.dashboard.steps[key][1] });
  const steps = [
    step("courses", s.courses > 0),
    step("teachers", s.teachers > 0),
    step("families", s.families > 0 && s.students > 0),
    step("promotions", s.promotions > 0),
    step("billing", s.charges > 0),
    step("notifications", s.notifications > 0),
  ];
  const doneCount = steps.filter((x) => x.done).length;

  return (
    <>
      {showGuide && (
        <section className="card mb-6 border-accent">
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl">{t.dashboard.welcome(name)}</h2>
              <p className="text-sm text-muted">{t.dashboard.welcomeText}</p>
            </div>
            <form action={dismissOnboarding}><SubmitButton className="btn-ghost shrink-0">{t.dashboard.hideGuide}</SubmitButton></form>
          </div>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={doneCount} aria-label={t.dashboard.welcomeText} className="mb-3 h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-accent" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
          <ol className="grid gap-2 md:grid-cols-2">
            {steps.map((st, i) => (
              <li key={st.href}>
                <Link href={st.href} className="flex gap-3 rounded-lg border border-line p-3 hover:border-accent">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${st.done ? "bg-accent text-paper" : "bg-line"}`}>
                    {st.done ? <span aria-label={t.common.done}>✓</span> : i + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{st.title}</span>
                    <span className="block text-xs text-muted">{st.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-muted">
            {t.dashboard.tryRoles}
            {!mpEnabled() && t.dashboard.mpDemo}
          </p>
        </section>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t.dashboard.activeStudents} value={s.students} />
        <Stat label={t.dashboard.families} value={s.families} />
        <Stat label={t.dashboard.collectedThisMonth} value={t.money(s.collected)} tone="green" />
        <Stat label={t.dashboard.overdueDebt(s.debtors)} value={t.money(s.overdue)} tone="red" />
      </div>
    </>
  );
}

async function TeacherHome({ userId }: { userId: number }) {
  const t = await getT();
  const courses = await sql`
    select c.id, c.name, c.schedule, (select count(*)::int from students s where s.course_id = c.id and s.active) as n
    from courses c where c.teacher_id = ${userId} order by c.name`;
  return (
    <section>
      <h2 className="mb-2 font-semibold">{t.dashboard.myClasses}</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} href={`/courses/${c.id}`} className="card block hover:border-accent">
            <div className="font-semibold">{c.name}</div>
            <div className="text-sm text-muted">{c.schedule} · {t.dashboard.studentsCount(c.n)}</div>
          </Link>
        ))}
      </div>
    </section>
  );
}

async function ParentHome({ familyId }: { familyId: number }) {
  const t = await getT();
  const [d] = await sql`
    select coalesce(sum(amount), 0)::int as debt, count(*)::int as n
    from charges where family_id = ${familyId} and status = 'pending'`;
  return (
    <Link href="/account" className="card mb-4 block hover:border-accent">
      <div className="text-sm text-muted">{t.dashboard.familyBalance}</div>
      <div className={`text-3xl font-bold ${d.debt ? "text-alert" : "text-accent"}`}>{t.money(d.debt)}</div>
      <div className="text-sm">{d.n ? t.dashboard.toPay(d.n) : t.dashboard.allClear}</div>
    </Link>
  );
}
