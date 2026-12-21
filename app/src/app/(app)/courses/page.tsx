import Link from "next/link";
import { can, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { saveCourse } from "@/lib/actions";
import { Help, Title, money } from "@/components/ui";
import { CourseFields } from "@/components/course-fields";

export default async function Courses() {
  const u = await requireUser(["admin.courses", "classes.own"]);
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
      <Title>{admin ? "Cursos" : "Mis clases"}</Title>
      <Help title="¿Qué hago acá?">
        <p>Cada curso tiene un profesor, un horario y sus valores: <b>mensualidad</b> y <b>matrícula anual</b>. Esos valores se usan al generar las cuotas.</p>
        <p>Entrá a un curso para ver sus alumnos, subir material de clase y revisar las tareas entregadas.</p>
      </Help>
      <div className="grid gap-3 md:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} href={`/courses/${c.id}`} className="card block hover:border-indigo-400">
            <div className="font-semibold">{c.name}</div>
            <div className="text-sm opacity-70">{c.schedule || "Sin horario"} · {c.teacher ?? "Sin profesor"} · {c.n} alumnos</div>
            {admin && <div className="mt-1 text-xs opacity-60">Mensualidad {money(c.monthly_fee)} · Matrícula {money(c.enrollment_fee)}</div>}
          </Link>
        ))}
        {!courses.length && <p className="text-sm opacity-60">Todavía no hay cursos.</p>}
      </div>
      {admin && (
        <form action={saveCourse} className="card mt-6 grid gap-3 md:grid-cols-3">
          <h2 className="font-semibold md:col-span-3">Nuevo curso</h2>
          <CourseFields teachers={teachers} />
          <button className="btn md:col-span-3">Crear curso</button>
        </form>
      )}
    </>
  );
}
