import Link from "next/link";
import { can, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { saveCourse } from "@/lib/actions";
import { Help, Title } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { CourseFields } from "@/components/course-fields";
import { SubmitButton } from "@/components/client";

export default async function Courses() {
  const [u, t] = await Promise.all([requireUser(["admin.courses", "classes.own"]), getT()]);
  const admin = can(u, "admin.courses");
  const courses = await sql`
    select c.*, t.name as teacher, (select count(*)::int from students s where s.course_id = c.id and s.active) as n
    from courses c left join users t on t.id = c.teacher_id
    where c.institute_id = ${u.institute_id} and (${admin} or c.teacher_id = ${u.id})
    order by c.name`;
  const teachers = admin
    ? await sql<{ id: number; name: string }[]>`select u.id, u.name from users u join roles r on r.id = u.role_id where u.institute_id = ${u.institute_id} and r.key = 'teacher' order by u.name`
    : [];

  return (
    <>
      <Title>{admin ? t.courses.title : t.courses.myClasses}</Title>
      <Help title={t.courses.helpTitle}>
        {t.courses.help.map((p, i) => <p key={i}>{p}</p>)}
      </Help>
      <div className="grid gap-3 md:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} href={`/courses/${c.id}`} className="card block hover:border-accent">
            <div className="font-semibold">{c.name}</div>
            <div className="text-sm text-muted">{c.schedule || t.courses.noSchedule} · {c.teacher ?? t.courses.noTeacher} · {t.dashboard.studentsCount(c.n)}</div>
            {admin && <div className="mt-1 text-xs text-muted">{t.courses.monthly} {t.money(c.monthly_fee)} · {t.courses.enrollment} {t.money(c.enrollment_fee)}</div>}
          </Link>
        ))}
        {!courses.length && <p className="text-sm text-muted">{t.courses.empty}</p>}
      </div>
      {admin && (
        <form action={saveCourse} className="card mt-6 grid gap-3 md:grid-cols-3">
          <h2 className="font-semibold md:col-span-3">{t.courses.newCourse}</h2>
          <CourseFields teachers={teachers} />
          <SubmitButton className="btn md:col-span-3">{t.courses.create}</SubmitButton>
        </form>
      )}
    </>
  );
}
