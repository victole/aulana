import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { createRole, saveRole, setUserRole } from "@/lib/actions";
import { PERMISSIONS } from "@/lib/permissions";
import { Help, Title } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { Form, SubmitButton } from "@/components/client";

export default async function Roles() {
  const [u, t] = await Promise.all([requireUser("admin.roles"), getT()]);
  const roles = await sql`select * from roles where institute_id = ${u.institute_id} order by id`;
  const users = await sql`select id, name, email, role_id from users where institute_id = ${u.institute_id} and id <> ${u.id} order by name`;

  return (
    <>
      <Title>{t.roles.title}</Title>
      <Help title={t.roles.helpTitle}>
        {t.roles.help.map((p, i) => <p key={i}>{p}</p>)}
      </Help>
      <div className="mb-6 grid gap-3 md:grid-cols-2">
        {roles.map((r) => (
          <form key={r.id} action={saveRole} className="card space-y-2">
            <input type="hidden" name="id" value={r.id} />
            <input className="input font-semibold" name="name" defaultValue={r.name} aria-label={t.common.name} />
            {[...PERMISSIONS].map((key) => (
              <label key={key} className="flex items-start gap-2 text-sm">
                <input type="checkbox" name={key} defaultChecked={r.permissions.includes(key)} className="mt-1" />
                <span>{t.perms[key]}</span>
              </label>
            ))}
            <SubmitButton className="btn-ghost">{t.roles.saveRole}</SubmitButton>
          </form>
        ))}
      </div>
      <Form action={createRole} className="card mb-6 flex flex-wrap gap-2">
        <input className="input" name="name" required placeholder={t.roles.newRolePlaceholder} aria-label={t.roles.newRolePlaceholder} />
        <SubmitButton className="btn shrink-0">{t.roles.createRole}</SubmitButton>
      </Form>
      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">{t.roles.users}</h2>
        <table className="table">
          <tbody>
            {users.map((x) => (
              <tr key={x.id}>
                <td>{x.name}<div className="text-xs text-muted">{x.email}</div></td>
                <td>
                  <form action={setUserRole} className="flex gap-2">
                    <input type="hidden" name="user_id" value={x.id} />
                    <select className="input w-auto" name="role_id" aria-label={t.roles.title} defaultValue={x.role_id}>
                      {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                    <SubmitButton className="btn-ghost">{t.roles.change}</SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
