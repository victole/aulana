import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { createTeacher } from "@/lib/actions";
import { Help, Title } from "@/components/ui";

export default async function Teachers() {
  const u = await requireUser("admin.people");
  const teachers = await sql`
    select u.id, u.name, u.email, u.phone, coalesce(string_agg(c.name, ', ' order by c.name), '') as courses
    from users u join roles r on r.id = u.role_id left join courses c on c.teacher_id = u.id
    where u.institute_id = ${u.institute_id} and r.key = 'teacher'
    group by u.id order by u.name`;
  return (
    <>
      <Title>Profesores</Title>
      <Help title="Acceso para profesores">
        <p>Cada profesor entra con su email (también desde el celular durante la clase), ve sus cursos y alumnos, y sube material. Los cursos se asignan desde la pantalla Cursos.</p>
      </Help>
      <div className="card mb-6 overflow-x-auto">
        <table className="table">
          <thead><tr><th>Nombre</th><th>Email</th><th>Teléfono</th><th>Cursos</th></tr></thead>
          <tbody>
            {teachers.map((t) => (
              <tr key={t.id}><td>{t.name}</td><td><code>{t.email}</code></td><td>{t.phone ?? "—"}</td><td className="text-xs">{t.courses || "—"}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <form action={createTeacher} className="card grid gap-3 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Nuevo profesor</h2>
        <input className="input" name="name" required placeholder="Nombre" />
        <input className="input" name="email" type="email" required placeholder="Email" />
        <input className="input" name="phone" placeholder="Teléfono" />
        <input className="input" name="password" placeholder="Clave inicial (demo1234)" />
        <button className="btn md:col-span-4">Crear profesor</button>
      </form>
    </>
  );
}
