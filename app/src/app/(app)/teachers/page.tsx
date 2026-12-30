import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { createTeacher } from "@/lib/actions";
import { Help, Title } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { Form, SubmitButton } from "@/components/client";

export default async function Teachers() {
  const [u, t] = await Promise.all([requireUser("admin.people"), getT()]);
  const teachers = await sql`
    select u.id, u.name, u.email, u.phone, coalesce(string_agg(c.name, ', ' order by c.name), '') as courses
    from users u join roles r on r.id = u.role_id left join courses c on c.teacher_id = u.id
    where u.institute_id = ${u.institute_id} and r.key = 'teacher'
    group by u.id order by u.name`;
  return (
    <>
      <Title>{t.teachers.title}</Title>
      <Help title={t.teachers.helpTitle}><p>{t.teachers.help}</p></Help>
      <div className="card mb-6 overflow-x-auto">
        <table className="table">
          <thead><tr><th>{t.common.name}</th><th>{t.common.email}</th><th>{t.common.phone}</th><th>{t.teachers.courses}</th></tr></thead>
          <tbody>
            {teachers.map((x) => (
              <tr key={x.id}><td>{x.name}</td><td><code>{x.email}</code></td><td>{x.phone ?? "—"}</td><td className="text-xs">{x.courses || "—"}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <Form action={createTeacher} className="card grid gap-3 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">{t.teachers.newTeacher}</h2>
        <input className="input" name="name" required placeholder={t.common.name} aria-label={t.common.name} />
        <input className="input" name="email" type="email" autoComplete="off" spellCheck={false} required placeholder={t.common.email} aria-label={t.common.email} />
        <input className="input" name="phone" placeholder={t.common.phone} aria-label={t.common.phone} />
        <input className="input" name="password" autoComplete="off" placeholder={t.teachers.passwordPlaceholder} aria-label={t.teachers.passwordPlaceholder} />
        <SubmitButton className="btn md:col-span-4">{t.teachers.create}</SubmitButton>
      </Form>
    </>
  );
}
