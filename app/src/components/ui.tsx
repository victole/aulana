import type { ReactNode } from "react";

export const money = (n: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);

export const fmtDate = (d: string | Date | null) =>
  d ? new Date(d).toLocaleDateString("es-AR", { timeZone: "UTC" }) : "—";

export const today = () => new Date().toISOString().slice(0, 10);

/** Guide box explaining each screen. Collapsible (native <details>). */
export function Help({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="mb-5 rounded-xl border border-sky-300/60 bg-sky-50 p-4 text-sm dark:border-sky-400/30 dark:bg-sky-400/10">
      <summary className="cursor-pointer font-semibold text-sky-900 dark:text-sky-200">💡 {title}</summary>
      <div className="mt-2 space-y-1 text-sky-950/80 dark:text-sky-100/80">{children}</div>
    </details>
  );
}

export function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-4">
      <h1 className="text-2xl font-bold">{children}</h1>
      {sub && <p className="text-sm opacity-60">{sub}</p>}
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: "red" | "green" }) {
  const color = tone === "red" ? "text-red-600" : tone === "green" ? "text-emerald-600" : "";
  return (
    <div className="card">
      <div className="text-xs opacity-60">{label}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}

export function ChargeStatus({ status, due }: { status: string; due: string | Date }) {
  if (status === "paid") return <span className="badge bg-emerald-100 text-emerald-800">Pagada</span>;
  return new Date(due) < new Date(today())
    ? <span className="badge bg-red-100 text-red-800">Vencida</span>
    : <span className="badge bg-amber-100 text-amber-800">Pendiente</span>;
}

/** Institute logo (uploaded in Settings) or the default one. */
export function Logo({ src, alt, className }: { src?: string | null; alt: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- URL arbitraria (Blob); next/image pediría remotePatterns
  return <img src={src || "/logo.svg"} alt={alt} className={className} />;
}

export const kindLabel = (k: string) => (k === "monthly" ? "Mensualidad" : "Matrícula");

const PAYMENT: Record<string, string> = { cash: "efectivo", mercadopago: "MercadoPago", demo: "demo" };
export const paymentLabel = (m: string) => PAYMENT[m] ?? m;
