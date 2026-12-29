// Deep-copies an institute (roles, people, courses, promotions, charges) into a new one, remapping ids.
// Documents and notifications are not copied. Used by the seed to build the "demo" tenant.
// CLI: node --env-file=.env.local db/copy-institute.ts <fromSlug> <toSlug> "<Name>" [logoUrl]
import postgres from "postgres";

type Sql = postgres.Sql;
type Overrides = { slug: string; name: string; logo_url?: string | null; email?: string | null };

export async function copyInstitute(sql: Sql, fromSlug: string, to: Overrides) {
  return sql.begin(async (tx) => {
    const [src] = await tx`select * from institutes where slug = ${fromSlug}`;
    if (!src) throw new Error(`Institute "${fromSlug}" not found`);
    const instData: Record<string, unknown> = { ...src, ...to };
    delete instData.id;
    delete instData.created_at;
    const [dst] = await tx`insert into institutes ${tx(instData)} returning id`;
    const I = dst.id as number;

    // Copy every row of `table` for the source institute; `remap` maps fk columns through earlier id maps
    // (or a function of the row, for polymorphic columns).
    type Ids = Map<number, number>;
    async function copy(table: string, remap: Record<string, Ids | ((row: postgres.Row) => Ids)> = {}) {
      const ids: Ids = new Map();
      for (const row of await tx`select * from ${tx(table)} where institute_id = ${src.id} order by id`) {
        const { id, ...data } = row;
        for (const [col, m] of Object.entries(remap)) {
          const map = typeof m === "function" ? m(row) : m;
          if (data[col] != null) data[col] = map.get(data[col]) ?? null;
        }
        const [n] = await tx`insert into ${tx(table)} ${tx({ ...data, institute_id: I })} returning id`;
        ids.set(id, n.id);
      }
      return ids;
    }
    const roles = await copy("roles");
    const families = await copy("families");
    const users = await copy("users", { role_id: roles, family_id: families });
    const courses = await copy("courses", { teacher_id: users });
    const students = await copy("students", { family_id: families, course_id: courses, user_id: users });
    await copy("promotions", { target_id: (p) => ({ family: families, course: courses, student: students })[p.scope as "family"] });
    await copy("charges", { student_id: students, family_id: families });
    return I;
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [from, slug, name, logo_url] = process.argv.slice(2);
  if (!from || !slug || !name) throw new Error('Usage: copy-institute.ts <fromSlug> <toSlug> "<Name>" [logoUrl]');
  const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
  console.log("✔ Created institute id", await copyInstitute(sql, from, { slug, name, logo_url: logo_url ?? null }));
  await sql.end();
}
