export function CourseFields({ teachers, c }: { teachers: { id: number; name: string }[]; c?: Record<string, unknown> }) {
  return (
    <>
      <div><label className="label">Nombre</label><input className="input" name="name" required defaultValue={c?.name as string} placeholder="Kids 1" /></div>
      <div><label className="label">Horario</label><input className="input" name="schedule" defaultValue={c?.schedule as string} placeholder="Lun y Mié 17:00" /></div>
      <div>
        <label className="label">Profesor</label>
        <select className="input" name="teacher_id" defaultValue={(c?.teacher_id as number) ?? ""}>
          <option value="">— Sin asignar —</option>
          {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      <div><label className="label">Mensualidad ($)</label><input className="input" name="monthly_fee" type="number" min="0" required defaultValue={c?.monthly_fee as number} /></div>
      <div><label className="label">Matrícula anual ($)</label><input className="input" name="enrollment_fee" type="number" min="0" required defaultValue={c?.enrollment_fee as number} /></div>
    </>
  );
}
