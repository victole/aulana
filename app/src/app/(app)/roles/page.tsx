import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { createRole, saveRole, setUserRole } from "@/lib/actions";
import { PERMISSIONS } from "@/lib/permissions";
import { Help, Title } from "@/components/ui";

export default async function Roles() {
  const u = await requireUser("admin.roles");
  const roles = await sql`select * from roles where institute_id = ${u.institute_id} order by id`;
  const users = await sql`select id, name, email, role_id from users where institute_id = ${u.institute_id} and id <> ${u.id} order by name`;

  return (
    <>
      <Title>Roles y permisos</Title>
      <Help title="Quién puede hacer qué">
        <p>Cada usuario tiene un rol, y cada rol un conjunto de permisos. Podés ajustar los roles base o crear nuevos (ej. <b>Secretaría</b>: solo cuotas y cobros).</p>
        <p>Los cambios aplican de inmediato en la próxima pantalla que abra el usuario.</p>
      </Help>
      <div className="mb-6 grid gap-3 md:grid-cols-2">
        {roles.map((r) => (
          <form key={r.id} action={saveRole} className="card space-y-2">
            <input type="hidden" name="id" value={r.id} />
            <input className="input font-semibold" name="name" defaultValue={r.name} />
            {Object.entries(PERMISSIONS).map(([key, label]) => (
              <label key={key} className="flex items-start gap-2 text-sm">
                <input type="checkbox" name={key} defaultChecked={r.permissions.includes(key)} className="mt-1" />
                <span>{label}</span>
              </label>
            ))}
            <button className="btn-ghost">Guardar rol</button>
          </form>
        ))}
      </div>
      <form action={createRole} className="card mb-6 flex gap-2">
        <input className="input" name="name" required placeholder="Nuevo rol, ej: Secretaría" />
        <button className="btn shrink-0">Crear rol</button>
      </form>
      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">Usuarios</h2>
        <table className="table">
          <tbody>
            {users.map((x) => (
              <tr key={x.id}>
                <td>{x.name}<div className="text-xs opacity-60">{x.email}</div></td>
                <td>
                  <form action={setUserRole} className="flex gap-2">
                    <input type="hidden" name="user_id" value={x.id} />
                    <select className="input w-auto" name="role_id" defaultValue={x.role_id}>
                      {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                    <button className="btn-ghost">Cambiar</button>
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
