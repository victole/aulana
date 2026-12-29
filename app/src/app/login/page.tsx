import { notFound } from "next/navigation";
import { goToInstitute, login } from "@/lib/actions";
import { currentInstitute, tenantSlug } from "@/lib/auth";
import { Logo } from "@/components/ui";

const DEMO = [
  ["Directora", "directora@demo.com"],
  ["Profesora", "profe.ana@demo.com"],
  ["Madre (Familia Gómez)", "padre@demo.com"],
  ["Alumna", "alumno@demo.com"],
];

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { error, unknown } = await searchParams;
  const inst = await currentInstitute();
  if (!inst && (await tenantSlug())) notFound(); // subdomain of an institute that doesn't exist
  if (!inst) return <ChooseInstitute unknown={!!unknown} />;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo src={inst?.logo_url} alt={inst?.name ?? ""} className="w-40" />
        <p className="text-sm text-muted">Ingresá con tu email y contraseña.</p>
      </div>
      <form action={login} className="card space-y-3">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="username" />
        </div>
        <div>
          <label className="label" htmlFor="password">Contraseña</label>
          <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        {error && <p className="text-sm text-alert">Email o contraseña incorrectos.</p>}
        <button className="btn w-full">Ingresar</button>
      </form>
      {inst.slug === "demo" && <div className="card text-sm">
        <p className="mb-2 font-semibold">Usuarios de prueba (clave: demo1234)</p>
        <ul className="space-y-1">
          {DEMO.map(([who, email]) => (
            <li key={email}><span className="text-muted">{who}:</span> <code>{email}</code></li>
          ))}
        </ul>
      </div>}
      <p className="text-center text-xs text-muted">con <b>Aulana</b> · tu instituto, en orden</p>
    </main>
  );
}

/** Root domain (aulana.cloud/login): ask for the institute and send the user to its subdomain. */
function ChooseInstitute({ unknown }: { unknown: boolean }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-4">
      <Logo alt="Aulana" />
      <form action={goToInstitute} className="card space-y-3">
        <label className="label" htmlFor="slug">¿De qué instituto sos?</label>
        <div className="flex items-center gap-1">
          <input className="input" id="slug" name="slug" required placeholder="tuinstituto" autoCapitalize="none" autoCorrect="off" />
          <span className="text-sm text-muted">.aulana.cloud</span>
        </div>
        {unknown && <p className="text-sm text-alert">No encontramos ese instituto.</p>}
        <button className="btn w-full">Continuar</button>
      </form>
    </main>
  );
}
