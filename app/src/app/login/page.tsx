import { login } from "@/lib/actions";
import { currentInstitute } from "@/lib/auth";
import { Logo } from "@/components/ui";

const DEMO = [
  ["Miss Virginia (directora)", "directora@demo.com"],
  ["Profesora", "profe.ana@demo.com"],
  ["Madre (Familia Gómez)", "padre@demo.com"],
  ["Alumna", "alumno@demo.com"],
];

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  const inst = await currentInstitute();
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo src={inst?.logo_url} alt={inst?.name ?? ""} className="w-40" />
        <p className="text-sm opacity-60">Ingresá con tu email y contraseña.</p>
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
        {error && <p className="text-sm text-red-600">Email o contraseña incorrectos.</p>}
        <button className="btn w-full">Ingresar</button>
      </form>
      <div className="card text-sm">
        <p className="mb-2 font-semibold">Usuarios de prueba (clave: demo1234)</p>
        <ul className="space-y-1">
          {DEMO.map(([who, email]) => (
            <li key={email}><span className="opacity-60">{who}:</span> <code>{email}</code></li>
          ))}
        </ul>
      </div>
      <p className="text-center text-xs opacity-50">con <b>Aulana</b> · tu instituto, en orden</p>
    </main>
  );
}
