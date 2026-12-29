// npm run db:setup  → creates/updates tables (safe, deletes nothing)
// npm run db:seed   → tables + demo institute (aborts if data exists; --reset wipes everything)
import postgres from "postgres";
import { readFileSync } from "node:fs";
import { randomBytes, scryptSync } from "node:crypto";
import { DEFAULT_ROLES } from "../src/lib/permissions.ts";
import { buildCharges, type BillableStudent, type Promotion } from "../src/lib/pricing.ts";
import { copyInstitute } from "./copy-institute.ts";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, onnotice: () => {} });
const args = process.argv.slice(2);

const hash = (p: string) => {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(p, salt, 32).toString("hex")}`;
};

await sql.unsafe(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
console.log("✔ Schema applied");
if (args.includes("--schema-only")) { await sql.end(); process.exit(); }

const [{ n }] = await sql`select count(*)::int as n from institutes`;
if (n && !args.includes("--reset")) {
  console.log("Data already exists. Run `npm run db:seed -- --reset` to WIPE everything and recreate the demo.");
  { await sql.end(); process.exit(); }
}
await sql`truncate institutes restart identity cascade`;

const [inst] = await sql`insert into institutes (slug, name, phone, email, logo_url) values ('englishplace', 'English Place', '5493815550000', 'info@englishplace.demo', '/english-place.svg') returning id`;
const I = inst.id as number;
const roles: Record<string, number> = {};
for (const r of DEFAULT_ROLES) {
  const [row] = await sql`insert into roles ${sql({ institute_id: I, ...r })} returning id`;
  roles[r.key] = row.id;
}

const pw = hash("demo1234");
const user = async (name: string, email: string, role: string, family_id: number | null = null, phone: string | null = null) =>
  (await sql`insert into users ${sql({ institute_id: I, name, email, password_hash: pw, role_id: roles[role], family_id, phone })} returning id`)[0].id as number;

await user("Miss Virginia", "directora@demo.com", "admin");
const ana = await user("Ana Rodríguez", "profe.ana@demo.com", "teacher", null, "5493815550001");
const juan = await user("Juan Pérez", "profe.juan@demo.com", "teacher", null, "5493815550002");

const courses: Record<string, number> = {};
for (const [name, teacher, schedule, monthly, enrollment] of [
  ["Kids 1", ana, "Lun y Mié 17:00", 45000, 30000],
  ["Kids 2", ana, "Mar y Jue 17:00", 45000, 30000],
  ["Teens Intermediate", juan, "Lun y Mié 18:30", 55000, 35000],
  ["Adults FCE", juan, "Mar y Jue 19:30", 60000, 35000],
] as const) {
  const [c] = await sql`insert into courses ${sql({ institute_id: I, name, teacher_id: teacher, schedule, monthly_fee: monthly, enrollment_fee: enrollment })} returning id`;
  courses[name] = c.id;
}

const families: [string, string, [string, string, string][]][] = [
  ["Familia Gómez", "5493815551001", [["Sofía Gómez", "Teens Intermediate", "2024-03-01"], ["Mateo Gómez", "Kids 2", "2025-03-01"], ["Emma Gómez", "Kids 1", "2026-03-01"]]],
  ["Familia Fernández", "5493815551002", [["Lucas Fernández", "Kids 1", "2025-03-01"], ["Mía Fernández", "Kids 2", "2026-03-01"]]],
  ["Familia López", "5493815551003", [["Valentina López", "Teens Intermediate", "2025-03-01"]]],
  ["Familia Díaz", "5493815551004", [["Benjamín Díaz", "Kids 2", "2026-03-01"]]],
  ["Familia Torres", "5493815551005", [["Martina Torres", "Adults FCE", "2024-03-01"]]],
];
let gomez = 0, sofia = 0;
for (const [name, phone, kids] of families) {
  const [fam] = await sql`insert into families ${sql({ institute_id: I, name, phone, email: null })} returning id`;
  gomez ||= fam.id;
  for (const [kid, course, enrolled] of kids) {
    const [s] = await sql`insert into students ${sql({ institute_id: I, family_id: fam.id, course_id: courses[course], name: kid, enrolled_at: enrolled })} returning id`;
    sofia ||= s.id;
  }
}
await user("Carolina Gómez", "padre@demo.com", "parent", gomez, "5493815551001");
const sofiaUser = await user("Sofía Gómez", "alumno@demo.com", "student");
await sql`update students set user_id = ${sofiaUser} where id = ${sofia}`;

await sql`insert into promotions ${sql([
  { institute_id: I, name: "Hermanos: 20% desde el 2º hijo", scope: "family", target_id: null, min_siblings: 2, from_position: 2, applies_to: "monthly", discount_type: "percent", value: 20 },
  { institute_id: I, name: "Tercer hijo: matrícula 50%", scope: "family", target_id: null, min_siblings: 3, from_position: 3, applies_to: "enrollment", discount_type: "percent", value: 50 },
])}`;

const students = await sql<BillableStudent[]>`
  select s.id, s.family_id, s.course_id, s.enrolled_at, c.monthly_fee, c.enrollment_fee
  from students s join courses c on c.id = s.course_id where s.institute_id = ${I}`;
const promos = await sql<Promotion[]>`select * from promotions where institute_id = ${I}`;
const rows = [
  ...buildCharges(students, promos, "enrollment", "2026", "2026-03-01"),
  ...buildCharges(students, promos, "monthly", "2026-10", "2026-10-10"),
  ...buildCharges(students, promos, "monthly", "2026-11", "2026-11-10"),
  ...buildCharges(students, promos, "monthly", "2026-12", "2026-12-10"),
].map((c) => ({ ...c, institute_id: I }));
await sql`insert into charges ${sql(rows)}`;
// Realistic history: everything paid except Nov/Dec for some families.
await sql`update charges set status = 'paid', paid_at = due_date, payment_method = 'cash'
          where kind = 'enrollment' or period = '2026-10' or (period = '2026-11' and family_id % 2 = 1)`;

const demoId = await copyInstitute(sql, "englishplace", { slug: "demo", name: "Instituto Demo", logo_url: "/demo-institute.svg", email: "hola@institutodemo.example" });
// The public demo shouldn't carry a real person's name.
await sql`update users set name = 'Laura Méndez' where institute_id = ${demoId} and email = 'directora@demo.com'`;
console.log(`✔ Demo created: 4 courses, ${students.length} students, ${rows.length} charges, for englishplace and demo. Password for all users: demo1234`);
await sql.end();
