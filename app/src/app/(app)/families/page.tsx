import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { createFamily } from "@/lib/actions";
import { Help, Title, today } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { SubmitButton } from "@/components/client";

const MIN_SCORE = 0.4; // fuzzy-match threshold for search_score(), see db/schema.sql

export default async function Families({ searchParams }: PageProps<"/families">) {
  const [u, t] = await Promise.all([requireUser("admin.people"), getT()]);
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const view = sp.view === "students" ? "students" : "families";
  const tab = (v: string, label: string) => (
    <Link href={`/families?view=${v}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
      className={`rounded-lg px-3 py-1.5 text-sm ${view === v ? "bg-accent text-paper" : "hover:bg-wash"}`}>
      {label}
    </Link>
  );

  return (
    <>
      <Title>{t.families.title}</Title>
      <Help title={t.families.helpTitle}>
        {t.families.help.map((p, i) => <p key={i}>{p}</p>)}
      </Help>
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center">
        <div className="flex gap-1">{tab("families", t.families.tabFamilies)}{tab("students", t.families.tabStudents)}</div>
        <form className="flex grow gap-2">
          <input type="hidden" name="view" value={view} />
          <input className="input" name="q" defaultValue={q} placeholder={view === "students" ? t.families.searchStudents : t.families.searchFamilies} aria-label={view === "students" ? t.families.searchStudents : t.families.searchFamilies} />
          <button className="btn-ghost">{t.common.search}</button>
          {q && <Link href={`/families?view=${view}`} className="btn-ghost">{t.common.clear}</Link>}
        </form>
      </div>
      {view === "students" ? <StudentList instituteId={u.institute_id} q={q} /> : <FamilyList instituteId={u.institute_id} q={q} />}

      <form action={createFamily} className="card mt-6 grid gap-3 md:grid-cols-3">
        <h2 className="font-semibold md:col-span-3">{t.families.newFamily}</h2>
        <label className="block"><span className="label">{t.common.name}</span><input className="input" name="name" required placeholder={t.families.namePlaceholder} /></label>
        <label className="block"><span className="label">{t.families.whatsapp}</span><input className="input" name="phone" inputMode="tel" placeholder="5493811234567" /></label>
        <label className="block"><span className="label">{t.common.email}</span><input className="input" name="email" type="email" autoComplete="off" spellCheck={false} /></label>
        <SubmitButton className="btn md:col-span-3">{t.families.create}</SubmitButton>
      </form>
    </>
  );
}

async function FamilyList({ instituteId, q }: { instituteId: number; q: string }) {
  const t = await getT();
  const families = await sql`
    select * from (
      select f.id, f.name, f.phone,
        coalesce(string_agg(s.name || coalesce(' (' || c.name || ')', ''), ', ' order by s.enrolled_at) filter (where s.active), '') as kids,
        (select coalesce(sum(amount), 0)::int from charges ch where ch.family_id = f.id and ch.status = 'pending' and ch.due_date < ${today()}) as overdue,
        greatest(search_score(${q}, f.name), coalesce(max(search_score(${q}, s.name)), 0)) as score
      from families f
      left join students s on s.family_id = f.id
      left join courses c on c.id = s.course_id
      where f.institute_id = ${instituteId}
      group by f.id
    ) x where score >= ${MIN_SCORE}
    order by score desc, name`;

  return (
    <div className="card overflow-x-auto">
      <table className="table">
        <thead><tr><th>{t.common.family}</th><th>{t.common.students}</th><th>WhatsApp</th><th>{t.families.overdue}</th></tr></thead>
        <tbody>
          {families.map((f) => (
            <tr key={f.id}>
              <td><Link href={`/families/${f.id}`} className="font-medium link">{f.name}</Link></td>
              <td className="text-xs">{f.kids || "—"}</td>
              <td className="text-xs">{f.phone ?? "—"}</td>
              <td className={f.overdue ? "font-semibold text-alert" : "text-muted"}>{t.money(f.overdue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!families.length && <p className="text-sm text-muted">{t.common.noResults}</p>}
    </div>
  );
}

async function StudentList({ instituteId, q }: { instituteId: number; q: string }) {
  const t = await getT();
  const students = await sql`
    select * from (
      select s.id, s.name, s.active, s.family_id, f.name as family, c.name as course,
        greatest(search_score(${q}, s.name), search_score(${q}, f.name), search_score(${q}, c.name)) as score
      from students s
      join families f on f.id = s.family_id
      left join courses c on c.id = s.course_id
      where s.institute_id = ${instituteId}
    ) x where score >= ${MIN_SCORE}
    order by score desc, active desc, name`;

  return (
    <div className="card overflow-x-auto">
      <table className="table">
        <thead><tr><th>{t.common.student}</th><th>{t.common.course}</th><th>{t.common.family}</th><th>{t.common.status}</th></tr></thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id} className={s.active ? "" : "text-muted"}>
              <td className="font-medium">{s.name}</td>
              <td>{s.course ?? "—"}</td>
              <td><Link href={`/families/${s.family_id}`} className="link">{s.family}</Link></td>
              <td>{s.active ? t.common.active : t.common.inactive}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!students.length && <p className="text-sm text-muted">{t.common.noResults}</p>}
    </div>
  );
}
