// Promotion engine and charge generation. Pure functions (no DB) → testable.

export type Kind = "monthly" | "enrollment";

export type Promotion = {
  name: string;
  active: boolean;
  scope: "family" | "course" | "student";
  target_id: number | null; // family scope: null = every family
  min_siblings: number; // family must have at least N active students
  from_position: number; // applies from the Nth child on (enrollment order)
  applies_to: Kind | "both";
  discount_type: "percent" | "fixed";
  value: number;
};

export type BillableStudent = {
  id: number;
  family_id: number;
  course_id: number | null;
  enrolled_at: string | Date;
  monthly_fee: number;
  enrollment_fee: number;
};

type Ctx = { id: number; family_id: number; course_id: number | null; position: number; siblings: number };

/** Best applicable discount. Promotions don't stack: the largest discount wins. */
export function bestDiscount(base: number, kind: Kind, s: Ctx, promos: Promotion[]) {
  let best = { discount: 0, promo: null as string | null };
  for (const p of promos) {
    if (!p.active) continue;
    if (p.applies_to !== "both" && p.applies_to !== kind) continue;
    if (p.scope === "family" && p.target_id != null && p.target_id !== s.family_id) continue;
    if (p.scope === "course" && p.target_id !== s.course_id) continue;
    if (p.scope === "student" && p.target_id !== s.id) continue;
    if (s.siblings < p.min_siblings || s.position < p.from_position) continue;
    const d = Math.min(base, p.discount_type === "percent" ? Math.round((base * p.value) / 100) : p.value);
    if (d > best.discount) best = { discount: d, promo: p.name };
  }
  return best;
}

/** Builds the charges of a period for the given active students. */
export function buildCharges(students: BillableStudent[], promos: Promotion[], kind: Kind, period: string, dueDate: string) {
  const families = new Map<number, BillableStudent[]>();
  for (const s of students) families.set(s.family_id, [...(families.get(s.family_id) ?? []), s]);
  for (const list of families.values())
    list.sort((a, b) => new Date(a.enrolled_at).getTime() - new Date(b.enrolled_at).getTime() || a.id - b.id);

  return students.flatMap((s) => {
    const base = kind === "monthly" ? s.monthly_fee : s.enrollment_fee;
    if (!base) return [];
    const siblings = families.get(s.family_id)!;
    const ctx = { ...s, position: siblings.indexOf(s) + 1, siblings: siblings.length };
    const { discount, promo } = bestDiscount(base, kind, ctx, promos);
    return [{ student_id: s.id, family_id: s.family_id, kind, period, base, discount, amount: base - discount, promo, due_date: dueDate }];
  });
}
