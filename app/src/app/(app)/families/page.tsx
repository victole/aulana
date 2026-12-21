import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { createFamily } from "@/lib/actions";
import { Help, Title, money, today } from "@/components/ui";

const MIN_SCORE = 0.4; // fuzzy-match threshold for search_score(), see db/schema.sql

export default async function Families({ searchParams }: PageProps<"/families">) {
  const u = await requireUser("admin.people");
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const view = sp.view === "students" ? "students" : "families";
  const tab = (v: string, label: string) => (
    <Link href={`/families?view=${v}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
      className={`rounded-lg px-3 py-1.5 text-sm ${view === v ? "bg-indigo-600 text-white" : "hover:bg-black/5 dark:hover:bg-white/10"}`}>
      {label}
    </Link>
  );

  return (
    <>
      <Title>Familias y alumnos</Title>
      <Help title="¿Por qué familias?">
        <p>Cada alumno pertenece a una <b>familia</b>. Así el sistema sabe quiénes son hermanos (para los descuentos), a qué teléfono mandar los WhatsApp y qué cuotas ve cada padre al entrar.</p>
        <p>El buscador no distingue acentos ni mayúsculas y tolera errores de tipeo: “benjamin”, “Benjamín” o “benjamn” encuentran lo mismo.</p>
      </Help>
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center">
        <div className="flex gap-1">{tab("families", "Familias")}{tab("students", "Alumnos")}</div>
        <form className="flex grow gap-2">
          <input type="hidden" name="view" value={view} />
          <input className="input" name="q" defaultValue={q} placeholder={view === "students" ? "Buscar alumno, familia o curso…" : "Buscar familia o alumno…"} />
          <button className="btn-ghost">Buscar</button>
          {q && <Link href={`/families?view=${view}`} className="btn-ghost">Limpiar</Link>}
        </form>
      </div>
      {view === "students" ? <StudentList instituteId={u.institute_id} q={q} /> : <FamilyList instituteId={u.institute_id} q={q} />}

      <form action={createFamily} className="card mt-6 grid gap-3 md:grid-cols-3">
        <h2 className="font-semibold md:col-span-3">Nueva familia</h2>
        <div><label className="label">Nombre</label><input className="input" name="name" required placeholder="Familia García" /></div>
        <div><label className="label">WhatsApp (con código de país)</label><input className="input" name="phone" inputMode="tel" placeholder="5493811234567" /></div>
        <div><label className="label">Email</label><input className="input" name="email" type="email" /></div>
        <button className="btn md:col-span-3">Crear familia y cargar alumnos →</button>
      </form>
    </>
  );
}

async function FamilyList({ instituteId, q }: { instituteId: number; q: string }) {
  const families = await sql`
    select * from (
      select f.id, f.name, f.phone,
        coalesce(string_agg(s.name || coalesce(' (' || c.name || ')', ''), ', ' order by s.enrolled_at) filter (where s.active), '') as kids,
        (select coalesce(sum(amount), 0)::int from charges ch where ch.family_id = f.id and ch.status = 'pending' and ch.due_date < ${today()}) as overdue,
        greatest(search_score(${q}, f.name), coalesce(max(search_score(${q}, s.name)), 0)) as score
      from families f
      left join students s on s.family_id = f.id
      left join courses c on c.id = s.course_id
      where f.institute_id = ${instituteId}
      group by f.id
    ) x where score >= ${MIN_SCORE}
    order by score desc, name`;

  return (
    <div className="card overflow-x-auto">
      <table className="table">
        <thead><tr><th>Familia</th><th>Alumnos</th><th>WhatsApp</th><th>Deuda vencida</th></tr></thead>
        <tbody>
          {families.map((f) => (
            <tr key={f.id}>
              <td><Link href={`/families/${f.id}`} className="font-medium text-indigo-600 underline">{f.name}</Link></td>
              <td className="text-xs">{f.kids || "—"}</td>
              <td className="text-xs">{f.phone ?? "—"}</td>
              <td className={f.overdue ? "font-semibold text-red-600" : "opacity-50"}>{money(f.overdue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!families.length && <p className="text-sm opacity-60">Sin resultados.</p>}
    </div>
  );
}

async function StudentList({ instituteId, q }: { instituteId: number; q: string }) {
  const students = await sql`
    select * from (
      select s.id, s.name, s.active, s.family_id, f.name as family, c.name as course,
        greatest(search_score(${q}, s.name), search_score(${q}, f.name), search_score(${q}, c.name)) as score
      from students s
      join families f on f.id = s.family_id
      left join courses c on c.id = s.course_id
      where s.institute_id = ${instituteId}
    ) x where score >= ${MIN_SCORE}
    order by score desc, active desc, name`;

  return (
    <div className="card overflow-x-auto">
      <table className="table">
        <thead><tr><th>Alumno</th><th>Curso</th><th>Familia</th><th>Estado</th></tr></thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id} className={s.active ? "" : "opacity-50"}>
              <td className="font-medium">{s.name}</td>
              <td>{s.course ?? "—"}</td>
              <td><Link href={`/families/${s.family_id}`} className="text-indigo-600 underline">{s.family}</Link></td>
              <td>{s.active ? "Activo" : "Inactivo"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!students.length && <p className="text-sm opacity-60">Sin resultados.</p>}
    </div>
  );
}
