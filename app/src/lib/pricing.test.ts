// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCharges, type Promotion } from "./pricing.ts";

const siblings: Promotion = {
  name: "Hermanos 20%", active: true, scope: "family", target_id: null,
  min_siblings: 2, from_position: 2, applies_to: "monthly", discount_type: "percent", value: 20,
};
const kids = [
  { id: 1, family_id: 1, course_id: 1, enrolled_at: "2025-03-01", monthly_fee: 50000, enrollment_fee: 30000 },
  { id: 2, family_id: 1, course_id: 2, enrolled_at: "2026-03-01", monthly_fee: 40000, enrollment_fee: 30000 },
  { id: 3, family_id: 2, course_id: 1, enrolled_at: "2026-03-01", monthly_fee: 50000, enrollment_fee: 30000 },
];

test("discount on the second child, not the first or an only child", () => {
  const c = buildCharges(kids, [siblings], "monthly", "2027-03", "2027-03-10");
  assert.deepEqual(c.map((x) => x.amount), [50000, 32000, 50000]);
  assert.equal(c[1].promo, "Hermanos 20%");
});

test("monthly promotion does not touch enrollment", () => {
  const c = buildCharges(kids, [siblings], "enrollment", "2027", "2027-03-01");
  assert.ok(c.every((x) => x.discount === 0));
});

test("no stacking: largest discount wins; fixed never exceeds base", () => {
  const scholarship: Promotion = { ...siblings, name: "Beca", scope: "student", target_id: 2, min_siblings: 1, from_position: 1, discount_type: "fixed", value: 999999 };
  const c = buildCharges(kids, [siblings, scholarship], "monthly", "2027-03", "2027-03-10");
  assert.equal(c[1].amount, 0);
  assert.equal(c[1].promo, "Beca");
});

test("inactive or other-course promotion does not apply", () => {
  const course: Promotion = { ...siblings, scope: "course", target_id: 9, min_siblings: 1, from_position: 1 };
  const c = buildCharges(kids, [{ ...siblings, active: false }, course], "monthly", "2027-03", "2027-03-10");
  assert.ok(c.every((x) => x.discount === 0));
});
