import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { tenantSlug, tenantUrl } from "@/lib/auth";
import { Mark } from "@/components/ui";

export const metadata: Metadata = {
  title: "Aulana — gestión para institutos",
  description: "Alumnos, familias, cuotas con descuentos automáticos, cobro con MercadoPago y avisos por WhatsApp.",
};

// What it does, in the director's words. No icons: the text carries it.
const FEATURES = [
  ["Familias, no planillas", "Los hermanos quedan agrupados. El buscador encuentra a “Benjamín” aunque escribas “benjamn”."],
  ["Cuotas que se calculan solas", "Matrícula y mensualidades en un clic. Las promociones —el 20% al segundo hijo, una beca— se aplican sin que nadie haga cuentas."],
  ["Cobro con MercadoPago", "Cada familia ve su cuenta corriente y paga desde el celular. El pago se acredita solo."],
  ["Recordatorios por WhatsApp", "A todas las familias, a un curso o solo a las que deben."],
  ["Material de clase", "El profesor sube la foto del pizarrón durante la clase; el alumno entrega la tarea desde su teléfono."],
  ["Cada uno ve lo suyo", "Dirección, secretaría, profesores, padres y alumnos. Los permisos los decide el instituto."],
];

const PLANS = [
  ["Base", "USD 30 / mes", "Hasta 300 alumnos. Todas las funciones. WhatsApp manual, sin costo por mensaje."],
  ["Pro", "USD 90 / mes", "Hasta 1.000 alumnos. WhatsApp automático con 1.000 mensajes incluidos."],
  ["A medida", "Consultar", "Más alumnos, varias sedes o migración de datos especial."],
];

const FAQ = [
  ["¿Hay que instalar algo?", "No. Funciona en el navegador de cualquier celular o computadora."],
  ["¿Puedo traer mis planillas?", "Sí. En la puesta en marcha cargamos tus cursos, familias y alumnos."],
  ["¿Cuánto cobra MercadoPago?", "Lo que indique tu cuenta de MercadoPago. Aulana no suma comisión por pago."],
  ["¿Mis datos quedan separados de otros institutos?", "Sí. Cada instituto ve únicamente sus propios datos."],
];

function Shot({ src, alt, width, height, caption, className = "" }: { src: string; alt: string; width: number; height: number; caption: string; className?: string }) {
  return (
    <figure className={className}>
      <Image src={src} alt={alt} width={width} height={height} className="h-auto w-full rounded-md border border-line" />
      <figcaption className="mt-2 text-xs text-muted">{caption}</figcaption>
    </figure>
  );
}

export default async function Landing() {
  if (await tenantSlug()) redirect("/dashboard"); // an institute's subdomain goes straight to its app
  const demo = await tenantUrl("demo", "/login");
  const sales = process.env.SALES_EMAIL;
  const contact = sales ? `mailto:${sales}?subject=${encodeURIComponent("Quiero Aulana para mi instituto")}` : demo;

  return (
    <div className="mx-auto max-w-6xl px-4 md:px-8">
      <header className="flex items-center justify-between py-5">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-semibold">
          <Mark className="h-7 w-7" /> Aulana
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium">
          <a href="#precios" className="hidden hover:underline sm:inline">Precios</a>
          <Link href="/login" className="hover:underline">Ingresar</Link>
        </nav>
      </header>

      {/* Hero: text left (7 cols), real product shot right, dropped lower to break the axis */}
      <section className="grid gap-10 border-t border-line pt-12 pb-20 md:grid-cols-12 md:pt-20">
        <div className="md:col-span-7">
          <h1 className="text-5xl leading-[1.05] font-bold md:text-7xl">
            Tu instituto,<br />en orden.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Alumnos, familias y cuotas en un solo lugar. Las promociones se aplican solas, las familias pagan con MercadoPago
            y los recordatorios salen por WhatsApp.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a href={demo} className="btn px-5 py-3 text-base">Probar la demo</a>
            <a href={contact} className="text-sm font-medium underline underline-offset-4">Quiero Aulana para mi instituto</a>
          </div>
          <p className="mt-4 text-sm text-muted">
            Demo con datos de ejemplo: <code>directora@demo.com</code> / <code>demo1234</code>
          </p>
        </div>
        <Shot
          className="md:col-span-4 md:col-start-9 md:mt-24"
          src="/landing/cuenta-familia.png" width={780} height={1500}
          alt="Cuenta corriente de una familia en el celular, con cuotas pagas y pendientes"
          caption="Lo que ve una familia en su celular. Datos de ejemplo."
        />
      </section>

      {/* Features: sticky heading in a narrow column, ruled list in the wide one */}
      <section className="grid gap-8 border-t border-line py-16 md:grid-cols-12">
        <h2 className="text-3xl md:sticky md:top-8 md:col-span-4 md:self-start">Lo que deja de ser un problema</h2>
        <ol className="md:col-span-7 md:col-start-6">
          {FEATURES.map(([title, text], i) => (
            <li key={title} className="grid grid-cols-[3rem_1fr] gap-x-4 border-b border-line py-5 first:pt-0">
              <span aria-hidden className="font-display text-xl font-semibold text-accent tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="font-sans text-base font-semibold tracking-normal">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Wide product shot, offset one column to the right */}
      <section className="grid border-t border-line py-16 md:grid-cols-12">
        <div className="mb-6 md:col-span-4">
          <h2 className="text-3xl">Un clic por mes</h2>
          <p className="mt-3 text-muted">
            Generás las cuotas del mes y ves al instante cuánto se facturó, cuánto se cobró y quién debe. Los descuentos ya están aplicados.
          </p>
        </div>
        <Shot
          className="md:col-span-8 md:col-start-5"
          src="/landing/cuotas.png" width={1600} height={1000}
          alt="Pantalla de cuotas y cobros con totales facturado, cobrado y pendiente"
          caption="Cuotas y cobros, vista de la dirección. Datos de ejemplo."
        />
      </section>

      <section className="grid gap-8 border-t border-line py-16 md:grid-cols-12">
        <h2 className="text-3xl md:col-span-4">Cómo se empieza</h2>
        <ol className="space-y-6 md:col-span-7 md:col-start-6">
          <li><b>Nos pasás tus planillas.</b> <span className="text-muted">Cursos, familias y alumnos; los cargamos nosotros.</span></li>
          <li><b>Configurás tus reglas.</b> <span className="text-muted">Valores, vencimientos, promociones y quién ve qué.</span></li>
          <li><b>Avisás a las familias.</b> <span className="text-muted">Reciben su acceso y pagan desde el celular.</span></li>
        </ol>
      </section>

      <section id="precios" className="grid gap-8 border-t border-line py-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 className="text-3xl">Precios</h2>
          <p className="mt-3 text-sm text-muted">Precio final por instituto. La puesta en marcha se cotiza aparte, una sola vez.</p>
        </div>
        <table className="md:col-span-7 md:col-start-6">
          <tbody>
            {PLANS.map(([name, price, text]) => (
              <tr key={name} className="border-b border-line align-top">
                <th className="py-5 pr-6 text-left font-display text-xl font-semibold whitespace-nowrap">{name}</th>
                <td className="py-5">
                  <div className="font-semibold tabular-nums">{price}</div>
                  <div className="mt-1 text-sm text-muted">{text}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="md:col-span-7 md:col-start-6">
          <a href={contact} className="btn">Consultar por mi instituto</a>
        </div>
      </section>

      <section className="grid gap-8 border-t border-line py-16 md:grid-cols-12">
        <h2 className="text-3xl md:col-span-4">Preguntas</h2>
        <div className="md:col-span-7 md:col-start-6">
          {FAQ.map(([q, a]) => (
            <details key={q} className="border-b border-line py-4">
              <summary className="cursor-pointer font-semibold">{q}</summary>
              <p className="mt-2 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-8 text-sm text-muted">
        <span className="flex items-center gap-2 font-display text-base font-semibold text-ink"><Mark className="h-5 w-5" /> Aulana</span>
        <Link href="/login" className="hover:underline">Ingresar</Link>
      </footer>
    </div>
  );
}
