import { notFound } from "next/navigation";
import { can, canSeeCourse } from "@/lib/auth";
import { sql } from "@/lib/db";
import { deleteDocument, saveCourse, uploadDocument } from "@/lib/actions";
import { Help, Title, fmtDate } from "@/components/ui";
import { CourseFields } from "@/components/course-fields";

export default async function Course({ params }: PageProps<"/courses/[id]">) {
  const id = Number((await params).id);
  const u = await canSeeCourse(id);
  if (!u) notFound();
  const [c] = await sql`select c.*, t.name as teacher from courses c left join users t on t.id = c.teacher_id where c.id = ${id}`;
  const admin = can(u, "admin.courses");
  const staff = admin || c.teacher_id === u.id;
  const canUpload = admin || can(u, "classes.materials");

  const students = staff
    ? await sql`select s.id, s.name, f.name as family, f.phone from students s join families f on f.id = s.family_id where s.course_id = ${id} and s.active order by s.name`
    : [];
  const materials = await sql`select * from documents where course_id = ${id} and kind = 'material' order by created_at desc`;
  const submissions = await sql`
    select d.*, s.name as student from documents d join students s on s.id = d.student_id
    where d.course_id = ${id} and d.kind = 'submission' and (${staff} or d.student_id = ${u.student_id})
    order by d.created_at desc`;
  const teachers = admin
    ? await sql<{ id: number; name: string }[]>`select u.id, u.name from users u join roles r on r.id = u.role_id where u.institute_id = ${u.institute_id} and r.key = 'teacher' order by u.name`
    : [];

  return (
    <>
      <Title sub={`${c.schedule ?? ""} · Prof. ${c.teacher ?? "sin asignar"}`}>{c.name}</Title>
      <Help title={staff ? "Tu clase" : "Tu curso"}>
        {staff
          ? <p>Subí material (PDF, fotos, audios) para que los alumnos lo vean desde su celular. Abajo ves las tareas que entregaron.</p>
          : <p>Acá está el material que sube tu profesor. Para entregar una tarea, sacale una foto o subí el archivo en “Entregar tarea”.</p>}
      </Help>

      <section className="card mb-4">
        <h2 className="mb-2 font-semibold">📎 Material de clase</h2>
        <ul className="divide-y divide-black/5 dark:divide-white/5">
          {materials.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-2 py-2 text-sm">
              <a href={d.url} target="_blank" className="text-indigo-600 underline">{d.title}</a>
              <span className="flex items-center gap-2 text-xs opacity-60">
                {fmtDate(d.created_at)}
                {(admin || d.uploaded_by === u.id) && (
                  <form action={deleteDocument}><input type="hidden" name="id" value={d.id} /><button className="text-red-600">Borrar</button></form>
                )}
              </span>
            </li>
          ))}
          {!materials.length && <li className="py-2 text-sm opacity-60">Sin material todavía.</li>}
        </ul>
        {canUpload && staff && <UploadForm courseId={id} kind="material" label="Subir material" />}
      </section>

      <section className="card mb-4">
        <h2 className="mb-2 font-semibold">📝 {staff ? "Tareas entregadas" : "Mis entregas"}</h2>
        <table className="table">
          <tbody>
            {submissions.map((d) => (
              <tr key={d.id}>
                {staff && <td>{d.student}</td>}
                <td><a href={d.url} target="_blank" className="text-indigo-600 underline">{d.title}</a></td>
                <td className="text-xs opacity-60">{fmtDate(d.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!submissions.length && <p className="text-sm opacity-60">No hay entregas.</p>}
        {u.student_id && u.student_course_id === id && <UploadForm courseId={id} kind="submission" label="Entregar tarea" />}
      </section>

      {staff && (
        <section className="card mb-4">
          <h2 className="mb-2 font-semibold">👩‍🎓 Alumnos ({students.length})</h2>
          <table className="table">
            <thead><tr><th>Alumno</th><th>Familia</th><th>Contacto</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}><td>{s.name}</td><td>{s.family}</td><td className="text-xs">{s.phone ?? "—"}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {admin && (
        <form action={saveCourse} className="card grid gap-3 md:grid-cols-3">
          <h2 className="font-semibold md:col-span-3">Editar curso</h2>
          <input type="hidden" name="id" value={id} />
          <CourseFields teachers={teachers} c={c} />
          <button className="btn md:col-span-3">Guardar cambios</button>
        </form>
      )}
    </>
  );
}

function UploadForm({ courseId, kind, label }: { courseId: number; kind: string; label: string }) {
  return (
    <form action={uploadDocument} className="mt-3 flex flex-col gap-2 border-t border-black/10 pt-3 md:flex-row dark:border-white/10">
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="kind" value={kind} />
      <input className="input" name="title" placeholder="Título (opcional)" />
      <input className="input" name="file" type="file" required accept="image/*,application/pdf,audio/*,.doc,.docx,.ppt,.pptx" />
      <button className="btn shrink-0">{label}</button>
    </form>
  );
}
