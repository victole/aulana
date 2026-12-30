import { currentInstitute, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { saveInstitute } from "@/lib/actions";
import { Help, Logo, Title } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { Form, SubmitButton } from "@/components/client";

export default async function Settings({ searchParams }: PageProps<"/settings">) {
  const [u, t] = await Promise.all([requireUser("admin.settings"), getT()]);
  const i = (await currentInstitute())!; // requireUser above guarantees a tenant
  const ok = (await searchParams).saved;
  const [usage] = await sql`select count(*)::int as files, coalesce(sum(size), 0)::bigint as bytes from documents where institute_id = ${u.institute_id}`;
  const kb = Number(usage.bytes) / 1024;
  const used = kb < 1024 ? `${Math.ceil(kb)} KB` : `${(kb / 1024).toFixed(1)} MB`;

  return (
    <>
      <Title>{t.settings.title}</Title>
      <Help title={t.settings.helpTitle}>
        {t.settings.help.map((p, i) => <p key={i}>{p}</p>)}
      </Help>
      {ok && <p className="card mb-4 border-accent text-sm">{t.settings.saved}</p>}

      <Form action={saveInstitute} tooBig={t.errors.fileTooBig} className="space-y-4">
        <section className="card grid gap-3 md:grid-cols-2">
          <h2 className="font-semibold md:col-span-2">{t.settings.identity}</h2>
          <label className="block md:col-span-2"><span className="label">{t.settings.instituteName}</span><input className="input" name="name" required defaultValue={i.name} /></label>
          <div className="flex items-center gap-4 md:col-span-2">
            <Logo src={i.logo_url} alt={i.name} className="h-24 w-24 shrink-0 rounded" />
            <div className="grow space-y-2">
              <label className="label" htmlFor="logo">{t.settings.changeLogo}</label>
              <input className="input" id="logo" name="logo" type="file" accept="image/*" />
              {i.logo_url && <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="reset_logo" /> {t.settings.resetLogo}</label>}
            </div>
          </div>
        </section>

        <section className="card grid gap-3 md:grid-cols-3">
          <h2 className="font-semibold md:col-span-3">{t.settings.contact}</h2>
          <label className="block"><span className="label">{t.settings.phoneWa}</span><input className="input" name="phone" inputMode="tel" defaultValue={i.phone ?? ""} /></label>
          <label className="block"><span className="label">{t.common.email}</span><input className="input" name="email" type="email" autoComplete="off" spellCheck={false} defaultValue={i.email ?? ""} /></label>
          <label className="block"><span className="label">{t.settings.address}</span><input className="input" name="address" defaultValue={i.address ?? ""} /></label>
        </section>

        <section className="card grid gap-3 md:grid-cols-2">
          <h2 className="font-semibold md:col-span-2">{t.settings.billing}</h2>
          <label className="block"><span className="label">{t.settings.dueDay}</span><input className="input" name="monthly_due_day" type="number" min="1" max="28" required defaultValue={i.monthly_due_day} /></label>
          <label className="block"><span className="label">{t.settings.enrollmentDue}</span><input className="input" name="enrollment_due" required pattern="(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])" defaultValue={i.enrollment_due} placeholder="03-01" /></label>
        </section>

        <section className="card text-sm">
          <h2 className="mb-1 font-semibold">{t.settings.storage}</h2>
          <p className="text-muted">{t.settings.storageText(usage.files, used)}</p>
        </section>

        <SubmitButton className="btn">{t.settings.save}</SubmitButton>
      </Form>
    </>
  );
}
