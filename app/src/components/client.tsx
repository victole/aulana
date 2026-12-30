"use client";
// The only client JS in the app: pending/confirm submit buttons, forms that show server errors, active nav link.
import { createContext, useContext, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { FormError } from "@/lib/actions";

const MAX_UPLOAD = 4 * 1024 * 1024; // = experimental.serverActions.bodySizeLimit in next.config.ts
const Pending = createContext(false);

/**
 * <form> for actions that can return a FormError. The error is attached to its field (native validation bubble,
 * focus, aria-invalid) and also shown as text. Without JS it degrades to a plain server-action form.
 */
export function Form({ action, tooBig, children, ...props }: Omit<ComponentProps<"form">, "action"> & {
  action: (f: FormData) => Promise<FormError | void>;
  tooBig?: string; // message for files over MAX_UPLOAD (only forms with a file input)
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function fail(form: HTMLFormElement, { field, error }: FormError) {
    setError(error);
    const el = field ? form.elements.namedItem(field) : null;
    if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) return;
    el.setCustomValidity(error);
    el.setAttribute("aria-invalid", "true");
    el.reportValidity(); // focuses the field and shows the message next to it
    el.addEventListener("input", () => { el.setCustomValidity(""); el.removeAttribute("aria-invalid"); setError(null); }, { once: true });
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const big = [...form.querySelectorAll<HTMLInputElement>("input[type=file]")].find((el) => [...(el.files ?? [])].some((f) => f.size > MAX_UPLOAD));
    if (big && tooBig) return fail(form, { field: big.name, error: tooBig });
    const data = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
    start(async () => {
      const r = await action(data);
      if (r) return fail(form, r);
      setError(null);
      form.reset();
    });
  }

  return (
    <form {...props} action={action as (f: FormData) => Promise<void>} onSubmit={onSubmit}>
      <Pending value={pending}>{children}</Pending>
      {error && <p role="alert" className="col-span-full text-sm text-alert">{error}</p>}
    </form>
  );
}

/** Submit button: disabled with a spinner while the request runs (label stays); optional confirm() for destructive actions. */
export function SubmitButton({ confirm, children, className = "btn", ...props }: ComponentProps<"button"> & { confirm?: string }) {
  const { pending: own } = useFormStatus();
  const inForm = useContext(Pending);
  const pending = own || inForm;
  return (
    <button {...props} className={`${className} gap-2`} disabled={pending} aria-busy={pending}
      onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}>
      {pending && (
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 animate-spin motion-reduce:animate-none">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="42 100" strokeLinecap="round" />
        </svg>
      )}
      {children}
    </button>
  );
}

export function NavLinks({ links }: { links: [href: string, label: ReactNode][] }) {
  const path = usePathname();
  return links.map(([href, label]) => {
    const active = path === href || path.startsWith(`${href}/`);
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`shrink-0 rounded-lg px-3 py-2 text-sm whitespace-nowrap ${active ? "bg-wash font-semibold" : "hover:bg-wash"}`}>
        {label}
      </Link>
    );
  });
}
