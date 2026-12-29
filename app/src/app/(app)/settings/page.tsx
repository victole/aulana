import { currentInstitute, requireUser } from "@/lib/auth";
import { saveInstitute } from "@/lib/actions";
import { Help, Logo, Title } from "@/components/ui";

export default async function Settings({ searchParams }: PageProps<"/settings">) {
  await requireUser("admin.settings");
  const i = (await currentInstitute())!; // requireUser above guarantees a tenant
  const ok = (await searchParams).saved;

  return (
    <>
      <Title>Configuración del instituto</Title>
      <Help title="Datos y parámetros">
        <p>Estos datos se muestran en todo el sistema: el nombre y el logo en el menú y la pantalla de ingreso, y el contacto en el portal de los padres.</p>
        <p>Los <b>vencimientos</b> se usan como fecha sugerida al generar cuotas (se puede cambiar en cada generación). Solo los roles con permiso “Configurar datos y parámetros del instituto” ven esta pantalla.</p>
      </Help>
      {ok && <p className="card mb-4 border-accent text-sm">Configuración guardada.</p>}

      <form action={saveInstitute} className="space-y-4">
        <section className="card grid gap-3 md:grid-cols-2">
          <h2 className="font-semibold md:col-span-2">Identidad</h2>
          <div className="md:col-span-2"><label className="label">Nombre del instituto</label><input className="input" name="name" required defaultValue={i.name} /></div>
          <div className="flex items-center gap-4 md:col-span-2">
            <Logo src={i.logo_url} alt={i.name} className="h-24 w-auto rounded" />
            <div className="grow space-y-2">
              <label className="label">Cambiar logo (PNG, JPG o SVG)</label>
              <input className="input" name="logo" type="file" accept="image/*" />
              {i.logo_url && <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="reset_logo" /> Volver al logo por defecto</label>}
            </div>
          </div>
        </section>

        <section className="card grid gap-3 md:grid-cols-3">
          <h2 className="font-semibold md:col-span-3">Contacto (visible para los padres)</h2>
          <div><label className="label">Teléfono / WhatsApp</label><input className="input" name="phone" inputMode="tel" defaultValue={i.phone ?? ""} /></div>
          <div><label className="label">Email</label><input className="input" name="email" type="email" defaultValue={i.email ?? ""} /></div>
          <div><label className="label">Dirección</label><input className="input" name="address" defaultValue={i.address ?? ""} /></div>
        </section>

        <section className="card grid gap-3 md:grid-cols-2">
          <h2 className="font-semibold md:col-span-2">Cobranza</h2>
          <div><label className="label">Día de vencimiento de la mensualidad (1 a 28)</label><input className="input" name="monthly_due_day" type="number" min="1" max="28" required defaultValue={i.monthly_due_day} /></div>
          <div><label className="label">Vencimiento de la matrícula (MM-DD)</label><input className="input" name="enrollment_due" required pattern="(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])" defaultValue={i.enrollment_due} placeholder="03-01" /></div>
        </section>

        <button className="btn">Guardar configuración</button>
      </form>
    </>
  );
}
