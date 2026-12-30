import { notFound } from "next/navigation";
import { can, canSeeCourse } from "@/lib/auth";
import { sql } from "@/lib/db";
import { deleteDocument, saveCourse, uploadDocument } from "@/lib/actions";
import { Help, Title } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { CourseFields } from "@/components/course-fields";
import { Form, SubmitButton } from "@/components/client";

export default async function Course({ params }: PageProps<"/courses/[id]">) {
  const id = Number((await params).id);
  const [u, t] = await Promise.all([canSeeCourse(id), getT()]);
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
      <Title sub={t.courses.teacherSub(c.schedule ?? "", c.teacher)}>{c.name}</Title>
      <Help title={staff ? t.courses.yourClass : t.courses.yourCourse}>
        <p>{staff ? t.courses.helpStaff : t.courses.helpStudent}</p>
      </Help>

      <section className="card mb-4">
        <h2 className="mb-2 font-semibold">{t.courses.materials}</h2>
        <ul className="divide-y divide-line">
          {materials.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-2 py-2 text-sm">
              <a href={`/files/${d.file_path}`} target="_blank" className="link">{d.title}</a>
              <span className="flex items-center gap-2 text-xs text-muted">
                {t.date(d.created_at)}
                {(admin || d.uploaded_by === u.id) && (
                  <form action={deleteDocument}><input type="hidden" name="id" value={d.id} /><SubmitButton className="text-alert hover:underline" confirm={t.common.confirmDelete(d.title)}>{t.common.delete}</SubmitButton></form>
                )}
              </span>
            </li>
          ))}
          {!materials.length && <li className="py-2 text-sm text-muted">{t.courses.noMaterials}</li>}
        </ul>
        {canUpload && staff && <UploadForm courseId={id} kind="material" label={t.courses.uploadMaterial} placeholder={t.courses.titleOptional} />}
      </section>

      <section className="card mb-4">
        <h2 className="mb-2 font-semibold">{staff ? t.courses.submissions : t.courses.mySubmissions}</h2>
        <table className="table">
          <tbody>
            {submissions.map((d) => (
              <tr key={d.id}>
                {staff && <td>{d.student}</td>}
                <td><a href={`/files/${d.file_path}`} target="_blank" className="link">{d.title}</a></td>
                <td className="text-xs text-muted">{t.date(d.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!submissions.length && <p className="text-sm text-muted">{t.courses.noSubmissions}</p>}
        {u.student_id && u.student_course_id === id && <UploadForm courseId={id} kind="submission" label={t.courses.handIn} placeholder={t.courses.titleOptional} />}
      </section>

      {staff && (
        <section className="card mb-4">
          <h2 className="mb-2 font-semibold">{t.courses.studentsCount(students.length)}</h2>
          <table className="table">
            <thead><tr><th>{t.common.student}</th><th>{t.common.family}</th><th>{t.courses.contact}</th></tr></thead>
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
          <h2 className="font-semibold md:col-span-3">{t.courses.edit}</h2>
          <input type="hidden" name="id" value={id} />
          <CourseFields teachers={teachers} c={c} />
          <SubmitButton className="btn md:col-span-3">{t.common.saveChanges}</SubmitButton>
        </form>
      )}
    </>
  );
}

async function UploadForm({ courseId, kind, label, placeholder }: { courseId: number; kind: string; label: string; placeholder: string }) {
  const t = await getT();
  return (
    <Form action={uploadDocument} tooBig={t.errors.fileTooBig} className="mt-3 flex flex-col gap-2 border-t border-line pt-3 md:flex-row">
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="kind" value={kind} />
      <input className="input" name="title" placeholder={placeholder} aria-label={placeholder} />
      <input className="input" name="file" type="file" required aria-label={label} accept="image/*,application/pdf,audio/*,.doc,.docx,.ppt,.pptx" />
      <SubmitButton className="btn shrink-0">{label}</SubmitButton>
    </Form>
  );
}
