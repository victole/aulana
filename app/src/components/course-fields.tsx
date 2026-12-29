import { getT } from "@/lib/i18n";

export async function CourseFields({ teachers, c }: { teachers: { id: number; name: string }[]; c?: Record<string, unknown> }) {
  const t = await getT();
  return (
    <>
      <div><label className="label">{t.common.name}</label><input className="input" name="name" required defaultValue={c?.name as string} placeholder="Kids 1" /></div>
      <div><label className="label">{t.courses.schedule}</label><input className="input" name="schedule" defaultValue={c?.schedule as string} placeholder={t.courses.schedulePlaceholder} /></div>
      <div>
        <label className="label">{t.courses.teacher}</label>
        <select className="input" name="teacher_id" defaultValue={(c?.teacher_id as number) ?? ""}>
          <option value="">{t.courses.unassigned}</option>
          {teachers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>
      <div><label className="label">{t.courses.monthlyFee}</label><input className="input" name="monthly_fee" type="number" min="0" required defaultValue={c?.monthly_fee as number} /></div>
      <div><label className="label">{t.courses.enrollmentFee}</label><input className="input" name="enrollment_fee" type="number" min="0" required defaultValue={c?.enrollment_fee as number} /></div>
    </>
  );
}
