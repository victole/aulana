import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { deletePromotion, savePromotion, togglePromotion } from "@/lib/actions";
import { Help, Title, money } from "@/components/ui";
import type { Promotion } from "@/lib/pricing";

const APPLIES = { monthly: "mensualidad", enrollment: "matrícula", both: "mensualidad y matrícula" } as Record<string, string>;

function describe(p: Promotion, names: Map<string, string>) {
  const who =
    p.scope === "student" ? `al alumno ${names.get(`s${p.target_id}`) ?? "?"}`
    : p.scope === "course" ? `a los alumnos de ${names.get(`c${p.target_id}`) ?? "?"}`
    : p.target_id ? `a la ${names.get(`f${p.target_id}`) ?? "familia ?"}` : "a cualquier familia";
  const cond = [
    p.min_siblings > 1 && `si la familia tiene ${p.min_siblings} o más alumnos`,
    p.from_position > 1 && `desde el ${p.from_position}º hijo`,
  ].filter(Boolean).join(", ");
  const amount = p.discount_type === "percent" ? `${p.value}%` : money(p.value);
  return `${amount} de descuento en ${APPLIES[p.applies_to]} ${who}${cond ? `, ${cond}` : ""}.`;
}

export default async function Promotions() {
  const u = await requireUser("admin.promotions");
  const I = u.institute_id;
  const promos = await sql<(Promotion & { id: number })[]>`select * from promotions where institute_id = ${I} order by id`;
  const [families, courses, students] = await Promise.all([
    sql`select id, name from families where institute_id = ${I} order by name`,
    sql`select id, name from courses where institute_id = ${I} order by name`,
    sql`select id, name from students where institute_id = ${I} and active order by name`,
  ]);
  const names = new Map([
    ...families.map((x) => [`f${x.id}`, x.name] as [string, string]),
    ...courses.map((x) => [`c${x.id}`, x.name] as [string, string]),
    ...students.map((x) => [`s${x.id}`, x.name] as [string, string]),
  ]);

  return (
    <>
      <Title>Promociones</Title>
      <Help title="Descuentos automáticos">
        <p>Definí reglas y el sistema las aplica solo al generar cuotas. Ejemplos:</p>
        <ul className="list-disc pl-5">
          <li><b>Hermanos:</b> “Todas las familias”, mínimo 2 alumnos, desde el 2º hijo, 20% en mensualidad.</li>
          <li><b>Beca:</b> elegí el alumno, 50%.</li>
          <li><b>Promo de curso:</b> elegí el curso, $5.000 fijos de descuento en matrícula.</li>
        </ul>
        <p>Si a una cuota le aplican varias, se usa <b>la de mayor descuento</b> (no se suman). Cambiar una promoción no modifica cuotas ya generadas.</p>
      </Help>

      <div className="mb-6 space-y-2">
        {promos.map((p) => (
          <div key={p.id} className={`card flex flex-wrap items-center justify-between gap-2 ${p.active ? "" : "opacity-50"}`}>
            <div>
              <div className="font-semibold">{p.name} {!p.active && <span className="badge bg-black/10">pausada</span>}</div>
              <div className="text-sm opacity-70">{describe(p, names)}</div>
            </div>
            <div className="flex gap-2">
              <form action={togglePromotion}><input type="hidden" name="id" value={p.id} /><button className="btn-ghost">{p.active ? "Pausar" : "Activar"}</button></form>
              <form action={deletePromotion}><input type="hidden" name="id" value={p.id} /><button className="btn-ghost text-red-600">Borrar</button></form>
            </div>
          </div>
        ))}
        {!promos.length && <p className="text-sm opacity-60">No hay promociones.</p>}
      </div>

      <form action={savePromotion} className="card grid gap-3 md:grid-cols-3">
        <h2 className="font-semibold md:col-span-3">Nueva promoción</h2>
        <div className="md:col-span-3"><label className="label">Nombre</label><input className="input" name="name" required placeholder="Hermanos 20%" /></div>
        <div className="md:col-span-3">
          <label className="label">¿A quién se aplica?</label>
          <select className="input" name="target" defaultValue="">
            <option value="">Todas las familias</option>
            <optgroup label="Una familia">{families.map((x) => <option key={`f${x.id}`} value={`family:${x.id}`}>{x.name}</option>)}</optgroup>
            <optgroup label="Un curso">{courses.map((x) => <option key={`c${x.id}`} value={`course:${x.id}`}>{x.name}</option>)}</optgroup>
            <optgroup label="Un alumno">{students.map((x) => <option key={`s${x.id}`} value={`student:${x.id}`}>{x.name}</option>)}</optgroup>
          </select>
        </div>
        <div><label className="label">Mínimo de alumnos en la familia</label><input className="input" type="number" name="min_siblings" min="1" defaultValue="1" /></div>
        <div><label className="label">Aplicar desde el hijo Nº</label><input className="input" type="number" name="from_position" min="1" defaultValue="1" /></div>
        <div>
          <label className="label">Se aplica a</label>
          <select className="input" name="applies_to" defaultValue="monthly">
            <option value="monthly">Mensualidad</option>
            <option value="enrollment">Matrícula</option>
            <option value="both">Ambas</option>
          </select>
        </div>
        <div>
          <label className="label">Tipo</label>
          <select className="input" name="discount_type" defaultValue="percent">
            <option value="percent">Porcentaje (%)</option>
            <option value="fixed">Monto fijo ($)</option>
          </select>
        </div>
        <div><label className="label">Valor</label><input className="input" type="number" name="value" min="0" required placeholder="20" /></div>
        <button className="btn md:col-span-3">Crear promoción</button>
      </form>
    </>
  );
}
