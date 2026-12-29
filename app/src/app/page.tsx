import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Aulana — gestión simple para institutos",
  description: "Alumnos, familias, cuotas con descuentos automáticos, cobro con MercadoPago y avisos por WhatsApp. Desde el celular.",
};

const FEATURES = [
  ["👨‍👩‍👧", "Familias y alumnos", "Hermanos agrupados por familia, buscador que perdona acentos y errores de tipeo."],
  ["💸", "Cuotas automáticas", "Matrícula anual y mensualidades en un clic, con promociones que se aplican solas (ej. 20% al segundo hijo)."],
  ["💳", "Cobro con MercadoPago", "Cada familia ve su cuenta corriente y paga online. El pago se acredita sin que toques nada."],
  ["💬", "Avisos por WhatsApp", "A todas las familias, a un curso o solo a las que deben. Recordatorios de pago sin planillas."],
  ["📚", "Material y tareas", "El profesor sube material desde el celular en clase; los alumnos lo ven y entregan sus tareas."],
  ["🔐", "Roles y permisos", "Directora, secretaría, profesores, padres y alumnos: cada uno ve solo lo suyo. Lo configurás vos."],
];

const PLANS = [
  { name: "Base", price: "USD 30", note: "/mes", items: ["Hasta 300 alumnos", "Todas las funciones", "WhatsApp manual (sin costo por mensaje)"] },
  { name: "Pro", price: "USD 90", note: "/mes", items: ["Hasta 1.000 alumnos", "WhatsApp automático, 1.000 mensajes incluidos", "Soporte prioritario"], highlight: true },
  { name: "A medida", price: "Consultar", note: "", items: ["Más de 1.000 alumnos o varias sedes", "Migración de tus planillas", "Capacitación al equipo"] },
];

const FAQ = [
  ["¿Necesito instalar algo?", "No. Funciona en el navegador de cualquier celular o computadora."],
  ["¿Puedo cargar mis alumnos desde Excel?", "Sí, en la implementación migramos tus planillas actuales."],
  ["¿Cuánto cobra MercadoPago?", "La comisión de MercadoPago la define tu cuenta; Aulana no cobra extra por cada pago."],
  ["¿Mis datos están separados de otros institutos?", "Sí. Cada instituto tiene sus datos aislados y solo tu equipo accede."],
];

export default async function Landing() {
  const user = await getUser();
  const sales = process.env.SALES_EMAIL;
  const contact = sales ? `mailto:${sales}?subject=${encodeURIComponent("Quiero Aulana para mi instituto")}` : "/login";

  return (
    <div className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
          <img src="/aulana-mark.svg" alt="" className="h-9 w-9" /> Aulana
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <a href="#precios" className="hidden px-3 py-2 sm:inline">Precios</a>
          <Link href={user ? "/dashboard" : "/login"} className="btn">{user ? "Ir a mi panel" : "Ingresar"}</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-16 text-center md:py-24">
        <p className="mb-3 text-sm font-semibold tracking-wide text-indigo-600 uppercase">Para institutos de idiomas, música, apoyo y más</p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight md:text-6xl">
          Tu instituto, <span className="text-indigo-600">en orden.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg opacity-75">
          Alumnos, familias, cuotas con descuentos automáticos, cobro con MercadoPago y avisos por WhatsApp. Todo en un lugar, desde el celular.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/login" className="btn px-6 py-3 text-base">Probar la demo</Link>
          <a href={contact} className="btn-ghost justify-center px-6 py-3 text-base">Quiero Aulana para mi instituto</a>
        </div>
        <p className="mt-3 text-xs opacity-60">Demo con datos de ejemplo · usuario <code>directora@demo.com</code> · clave <code>demo1234</code></p>
      </section>

      <section className="bg-slate-50 py-16 dark:bg-white/5">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([icon, title, text]) => (
            <div key={title} className="card">
              <div className="text-3xl">{icon}</div>
              <h3 className="mt-2 font-semibold">{title}</h3>
              <p className="mt-1 text-sm opacity-75">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-8 text-center text-3xl font-bold">Empezás en una semana</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            ["Nos pasás tus planillas", "Cursos, familias y alumnos. Los cargamos por vos."],
            ["Configurás tus reglas", "Valores, vencimientos, promociones y quién ve qué."],
            ["Las familias pagan online", "Reciben el aviso por WhatsApp y pagan con MercadoPago."],
          ].map(([t, d], i) => (
            <li key={t} className="card">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">{i + 1}</span>
              <h3 className="mt-3 font-semibold">{t}</h3>
              <p className="text-sm opacity-75">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="precios" className="bg-slate-50 py-16 dark:bg-white/5">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="mb-2 text-center text-3xl font-bold">Precios simples</h2>
          <p className="mb-8 text-center text-sm opacity-70">Sin contrato de permanencia. Implementación y migración de datos por única vez.</p>
          <div className="grid gap-4 md:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.name} className={`card flex flex-col ${p.highlight ? "border-2 border-indigo-600" : ""}`}>
                {p.highlight && <span className="badge mb-2 self-start bg-indigo-600 text-white">Más elegido</span>}
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <div className="my-2 text-3xl font-extrabold">{p.price}<span className="text-base font-normal opacity-60">{p.note}</span></div>
                <ul className="mb-4 grow space-y-1 text-sm">{p.items.map((i) => <li key={i}>✓ {i}</li>)}</ul>
                <a href={contact} className={p.highlight ? "btn" : "btn-ghost justify-center"}>Consultar</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="mb-6 text-center text-3xl font-bold">Preguntas frecuentes</h2>
        {FAQ.map(([q, a]) => (
          <details key={q} className="card mb-2">
            <summary className="cursor-pointer font-medium">{q}</summary>
            <p className="mt-2 text-sm opacity-75">{a}</p>
          </details>
        ))}
      </section>

      <footer className="border-t border-black/10 py-8 text-center text-sm opacity-60 dark:border-white/10">
        Aulana · tu instituto, en orden
      </footer>
    </div>
  );
}
