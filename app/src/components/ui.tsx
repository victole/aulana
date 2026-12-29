import type { ReactNode } from "react";

export const money = (n: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);

export const fmtDate = (d: string | Date | null) =>
  d ? new Date(d).toLocaleDateString("es-AR", { timeZone: "UTC" }) : "—";

export const today = () => new Date().toISOString().slice(0, 10);

/** Guide box explaining each screen. Collapsible (native <details>). */
export function Help({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="mb-5 border-l-2 border-accent bg-surface py-3 pr-4 pl-4 text-sm">
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <div className="mt-2 max-w-prose space-y-1 text-muted">{children}</div>
    </details>
  );
}

export function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-4">
      <h1 className="text-3xl">{children}</h1>
      {sub && <p className="text-sm text-muted">{sub}</p>}
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: "red" | "green" }) {
  const color = tone === "red" ? "text-alert" : tone === "green" ? "text-accent" : "";
  return (
    <div className="card">
      <div className="text-xs text-muted">{label}</div>
      <div className={`font-display text-2xl font-semibold tabular-nums ${color}`}>{value}</div>
    </div>
  );
}

export function ChargeStatus({ status, due }: { status: string; due: string | Date }) {
  if (status === "paid") return <span className="badge bg-accent/15 text-accent">Pagada</span>;
  return new Date(due) < new Date(today())
    ? <span className="badge bg-alert/15 text-alert">Vencida</span>
    : <span className="badge border border-line text-muted">Pendiente</span>;
}

/** Aulana mark. currentColor + accent token, so it follows light/dark mode. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <path d="M16 4 L5 28 M16 4 L27 28" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M9 21 Q16 16.5 23 21" stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Institute logo (uploaded in Settings); without one, the Aulana wordmark. */
export function Logo({ src, alt, className }: { src?: string | null; alt: string; className?: string }) {
  if (!src)
    return (
      <span className="flex items-center gap-2 font-display text-2xl font-semibold">
        <Mark className="h-7 w-7" /> Aulana
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element -- URL arbitraria (Blob); next/image pediría remotePatterns
  return <img src={src} alt={alt} className={className} />;
}

export const kindLabel = (k: string) => (k === "monthly" ? "Mensualidad" : "Matrícula");

const PAYMENT: Record<string, string> = { cash: "efectivo", mercadopago: "MercadoPago", demo: "demo" };
export const paymentLabel = (m: string) => PAYMENT[m] ?? m;
