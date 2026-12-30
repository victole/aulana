import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { deletePromotion, savePromotion, togglePromotion } from "@/lib/actions";
import { Help, Title } from "@/components/ui";
import { getT, type T } from "@/lib/i18n";
import type { Promotion } from "@/lib/pricing";
import { SubmitButton } from "@/components/client";

function describe(p: Promotion, names: Map<string, string>, t: T) {
  const target = p.target_id ? names.get(`${p.scope[0]}${p.target_id}`) ?? null : null;
  return t.promotions.describe({
    amount: p.discount_type === "percent" ? `${p.value}%` : t.money(p.value),
    applies: p.applies_to, scope: p.scope, target, minSiblings: p.min_siblings, fromPosition: p.from_position,
  });
}

export default async function Promotions() {
  const [u, t] = await Promise.all([requireUser("admin.promotions"), getT()]);
  const I = u.institute_id;
  const promos = await sql<(Promotion & { id: number })[]>`select * from promotions where institute_id = ${I} order by id`;
  const [families, courses, students] = await Promise.all([
    sql`select id, name from families where institute_id = ${I} order by name`,
    sql`select id, name from courses where institute_id = ${I} order by name`,
    sql`select id, name from students where institute_id = ${I} and active order by name`,
  ]);
  const names = new Map([
    ...families.map((x) => [`f${x.id}`, x.name] as [string, string]),
    ...courses.map((x) => [`c${x.id}`, x.name] as [string, string]),
    ...students.map((x) => [`s${x.id}`, x.name] as [string, string]),
  ]);

  return (
    <>
      <Title>{t.promotions.title}</Title>
      <Help title={t.promotions.helpTitle}>
        <p>{t.promotions.helpIntro}</p>
        <ul className="list-disc pl-5">{t.promotions.examples.map((e, i) => <li key={i}>{e}</li>)}</ul>
        <p>{t.promotions.helpOutro}</p>
      </Help>

      <div className="mb-6 space-y-2">
        {promos.map((p) => (
          <div key={p.id} className={`card flex flex-wrap items-center justify-between gap-2 ${p.active ? "" : "text-muted"}`}>
            <div>
              <div className="font-semibold">{p.name} {!p.active && <span className="badge bg-line">{t.promotions.paused}</span>}</div>
              <div className="text-sm text-muted">{describe(p, names, t)}</div>
            </div>
            <div className="flex gap-2">
              <form action={togglePromotion}><input type="hidden" name="id" value={p.id} /><SubmitButton className="btn-ghost">{p.active ? t.promotions.pause : t.promotions.activate}</SubmitButton></form>
              <form action={deletePromotion}><input type="hidden" name="id" value={p.id} /><SubmitButton className="btn-ghost text-alert" confirm={t.common.confirmDelete(p.name)}>{t.common.delete}</SubmitButton></form>
            </div>
          </div>
        ))}
        {!promos.length && <p className="text-sm text-muted">{t.promotions.empty}</p>}
      </div>

      <form action={savePromotion} className="card grid gap-3 md:grid-cols-3">
        <h2 className="font-semibold md:col-span-3">{t.promotions.newPromotion}</h2>
        <label className="block md:col-span-3"><span className="label">{t.common.name}</span><input className="input" name="name" required placeholder={t.promotions.namePlaceholder} /></label>
        <label className="block md:col-span-3">
          <span className="label">{t.promotions.target}</span>
          <select className="input" name="target" defaultValue="">
            <option value="">{t.promotions.allFamilies}</option>
            <optgroup label={t.promotions.oneFamily}>{families.map((x) => <option key={`f${x.id}`} value={`family:${x.id}`}>{x.name}</option>)}</optgroup>
            <optgroup label={t.promotions.oneCourse}>{courses.map((x) => <option key={`c${x.id}`} value={`course:${x.id}`}>{x.name}</option>)}</optgroup>
            <optgroup label={t.promotions.oneStudent}>{students.map((x) => <option key={`s${x.id}`} value={`student:${x.id}`}>{x.name}</option>)}</optgroup>
          </select>
        </label>
        <label className="block"><span className="label">{t.promotions.minSiblings}</span><input className="input" type="number" name="min_siblings" min="1" defaultValue="1" /></label>
        <label className="block"><span className="label">{t.promotions.fromPosition}</span><input className="input" type="number" name="from_position" min="1" defaultValue="1" /></label>
        <label className="block">
          <span className="label">{t.promotions.appliesTo}</span>
          <select className="input" name="applies_to" defaultValue="monthly">
            <option value="monthly">{t.promotions.monthly}</option>
            <option value="enrollment">{t.promotions.enrollment}</option>
            <option value="both">{t.promotions.both}</option>
          </select>
        </label>
        <label className="block">
          <span className="label">{t.promotions.type}</span>
          <select className="input" name="discount_type" defaultValue="percent">
            <option value="percent">{t.promotions.percent}</option>
            <option value="fixed">{t.promotions.fixed}</option>
          </select>
        </label>
        <label className="block"><span className="label">{t.promotions.value}</span><input className="input" type="number" name="value" min="0" required placeholder="20" /></label>
        <SubmitButton className="btn md:col-span-3">{t.promotions.create}</SubmitButton>
      </form>
    </>
  );
}
