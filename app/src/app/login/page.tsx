import { notFound } from "next/navigation";
import { goToInstitute, login } from "@/lib/actions";
import { currentInstitute, tenantSlug } from "@/lib/auth";
import { getT, type T } from "@/lib/i18n";
import { LangSwitch, Logo } from "@/components/ui";
import { SubmitButton } from "@/components/client";

const DEMO = [
  ["admin", "directora@demo.com"],
  ["teacher", "profe.ana@demo.com"],
  ["parent", "padre@demo.com"],
  ["student", "alumno@demo.com"],
] as const;

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { error, unknown } = await searchParams;
  const [inst, t] = await Promise.all([currentInstitute(), getT()]);
  if (!inst && (await tenantSlug())) notFound(); // subdomain of an institute that doesn't exist
  if (!inst) return <ChooseInstitute unknown={!!unknown} t={t} />;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-4">
      <LangSwitch className="self-end" />
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo src={inst.logo_url} alt={inst.name} className="h-44 w-40" />
        <p className="text-sm text-muted">{t.login.prompt}</p>
      </div>
      <form action={login} className="card space-y-3">
        <div>
          <label className="label" htmlFor="email">{t.common.email}</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="username" />
        </div>
        <div>
          <label className="label" htmlFor="password">{t.login.password}</label>
          <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        {error && <p role="alert" className="text-sm text-alert">{t.login.wrong}</p>}
        <SubmitButton className="btn w-full">{t.login.submit}</SubmitButton>
      </form>
      {inst.slug === "demo" && (
        <div className="card text-sm">
          <p className="mb-2 font-semibold">{t.login.demoUsers}</p>
          <ul className="space-y-1">
            {DEMO.map(([role, email]) => (
              <li key={email}><span className="text-muted">{t.login.demoRoles[role]}:</span> <code>{email}</code></li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-center text-xs text-muted">{t.common.poweredBy} · {t.common.tagline}</p>
    </main>
  );
}

/** Root domain (aulana.cloud/login): ask for the institute and send the user to its subdomain. */
function ChooseInstitute({ unknown, t }: { unknown: boolean; t: T }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-4">
      <div className="flex items-center justify-between"><Logo alt="Aulana" /><LangSwitch /></div>
      <form action={goToInstitute} className="card space-y-3">
        <label className="label" htmlFor="slug">{t.login.whichInstitute}</label>
        <div className="flex items-center gap-1">
          <input className="input" id="slug" name="slug" required placeholder={t.login.slugPlaceholder} autoCapitalize="none" autoCorrect="off" />
          <span className="text-sm text-muted">.aulana.cloud</span>
        </div>
        {unknown && <p role="alert" className="text-sm text-alert">{t.login.unknown}</p>}
        <SubmitButton className="btn w-full">{t.login.continue}</SubmitButton>
      </form>
    </main>
  );
}
