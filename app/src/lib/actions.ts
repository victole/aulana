"use server";
// All mutations. Every action checks permissions and filters by institute_id (multi-tenant isolation).
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "./db";
import { can, canSeeCourse, checkPassword, currentInstitute, endSession, hashPassword, requireUser, startSession, tenantUrl } from "./auth";
import { PERMISSIONS } from "./permissions";
import { getT } from "./i18n";
import { buildCharges, type BillableStudent, type Kind, type Promotion } from "./pricing";
import { createPreference, deleteFile, mpEnabled, saveFile, sendWhatsApp } from "./integrations";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(f.get(k) || 0);
const optNum = (f: FormData, k: string) => (f.get(k) ? Number(f.get(k)) : null);
const refresh = () => revalidatePath("/", "layout");

/** Validation error returned (not thrown) so <Form> can show it on the field; thrown errors are redacted in production. */
export type FormError = { field?: string; error: string };
const isDuplicate = (e: unknown) => (e as { code?: string })?.code === "23505"; // Postgres unique_violation

async function roleId(instituteId: number, key: string) {
  const [r] = await sql`select id from roles where institute_id = ${instituteId} and key = ${key}`;
  return r.id as number;
}

// ---------- Language ----------
/** Saves the UI language in a cookie shared by aulana.cloud and every institute subdomain. */
export async function setLocale(f: FormData) {
  const lang = str(f, "lang") === "es" ? "es" : "en";
  const host = ((await headers()).get("host") ?? "").split(":")[0];
  const root = process.env.APP_DOMAIN ?? "aulana.cloud";
  (await cookies()).set("lang", lang, {
    path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax",
    ...(host === root || host.endsWith(`.${root}`) ? { domain: root } : {}),
  });
  refresh();
}

// ---------- Session ----------
export async function login(f: FormData) {
  const inst = await currentInstitute();
  if (!inst) redirect("/login");
  const [u] = await sql`select id, password_hash from users where institute_id = ${inst.id} and email = ${str(f, "email").toLowerCase()}`;
  if (!u || !checkPassword(str(f, "password"), u.password_hash)) redirect("/login?error=1");
  await startSession(u.id);
  redirect("/dashboard");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

export async function dismissOnboarding() {
  const u = await requireUser();
  await sql`update users set onboarding_done = true where id = ${u.id}`;
  refresh();
}

/** Root-domain login: "which institute are you from?" → that institute's subdomain. */
export async function goToInstitute(f: FormData) {
  const slug = str(f, "slug").toLowerCase().replace(/\.aulana\.cloud$/, "");
  const [i] = await sql`select slug from institutes where slug = ${slug}`;
  if (!i) redirect("/login?unknown=1");
  redirect(await tenantUrl(i.slug, "/login"));
}

// ---------- Institute settings ----------
export async function saveInstitute(f: FormData) {
  const u = await requireUser("admin.settings");
  const dueDay = num(f, "monthly_due_day");
  const enrollmentDue = str(f, "enrollment_due");
  if (!str(f, "name")) throw new Error("Name is required");
  if (dueDay < 1 || dueDay > 28) throw new Error("Due day must be between 1 and 28");
  if (!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(enrollmentDue)) throw new Error("Invalid enrollment due date (MM-DD)");
  const logo = f.get("logo") as File | null;
  if (logo?.size && !logo.type.startsWith("image/")) return { field: "logo", error: (await getT()).errors.logoNotImage };
  const [{ logo_url: oldLogo }] = await sql`select logo_url from institutes where id = ${u.institute_id}`;
  await sql`update institutes set ${sql({
    name: str(f, "name"),
    phone: str(f, "phone") || null,
    email: str(f, "email") || null,
    address: str(f, "address") || null,
    monthly_due_day: dueDay,
    enrollment_due: enrollmentDue,
    ...(logo?.size ? { logo_url: `/files/${await saveFile(`${u.institute_slug}/branding`, logo)}` } : {}),
    ...(f.get("reset_logo") === "on" ? { logo_url: null } : {}),
  })} where id = ${u.institute_id}`;
  // Replaced or reset an uploaded logo → delete the old file (static logos like /english-place.svg are not ours to delete).
  const [{ logo_url: newLogo }] = await sql`select logo_url from institutes where id = ${u.institute_id}`;
  if (oldLogo !== newLogo && oldLogo?.startsWith("/files/")) await deleteFile(oldLogo.slice("/files/".length));
  redirect("/settings?saved=1");
}

// ---------- Courses and people ----------
export async function saveCourse(f: FormData) {
  const u = await requireUser("admin.courses");
  const data = {
    name: str(f, "name"),
    teacher_id: optNum(f, "teacher_id"),
    schedule: str(f, "schedule"),
    monthly_fee: num(f, "monthly_fee"),
    enrollment_fee: num(f, "enrollment_fee"),
  };
  const id = optNum(f, "id");
  if (id) await sql`update courses set ${sql(data)} where id = ${id} and institute_id = ${u.institute_id}`;
  else await sql`insert into courses ${sql({ ...data, institute_id: u.institute_id })}`;
  refresh();
}

async function createUser(instituteId: number, f: FormData, roleKey: string, familyId: number | null = null): Promise<number | FormError> {
  try {
    const [row] = await sql`insert into users ${sql({
      institute_id: instituteId,
      name: str(f, "name"),
      email: str(f, "email").toLowerCase(),
      phone: str(f, "phone") || null,
      password_hash: hashPassword(str(f, "password") || "demo1234"),
      role_id: await roleId(instituteId, roleKey),
      family_id: familyId,
    })} returning id`;
    return row.id as number;
  } catch (e) {
    if (isDuplicate(e)) return { field: "email", error: (await getT()).errors.emailTaken };
    throw e;
  }
}

export async function createTeacher(f: FormData) {
  const u = await requireUser("admin.people");
  const r = await createUser(u.institute_id, f, "teacher");
  if (typeof r !== "number") return r;
  refresh();
}

export async function createFamily(f: FormData) {
  const u = await requireUser("admin.people");
  const [fam] = await sql`insert into families ${sql({
    institute_id: u.institute_id, name: str(f, "name"), phone: str(f, "phone") || null, email: str(f, "email") || null,
  })} returning id`;
  redirect(`/families/${fam.id}`);
}

async function ownFamily(instituteId: number, familyId: number) {
  const [fam] = await sql`select id from families where id = ${familyId} and institute_id = ${instituteId}`;
  if (!fam) throw new Error("Family not found");
}

export async function addParent(f: FormData) {
  const u = await requireUser("admin.people");
  await ownFamily(u.institute_id, num(f, "family_id"));
  const r = await createUser(u.institute_id, f, "parent", num(f, "family_id"));
  if (typeof r !== "number") return r;
  refresh();
}

export async function addStudent(f: FormData) {
  const u = await requireUser("admin.people");
  const familyId = num(f, "family_id");
  await ownFamily(u.institute_id, familyId);
  const userId = str(f, "email") ? await createUser(u.institute_id, f, "student") : null;
  if (userId !== null && typeof userId !== "number") return userId;
  await sql`insert into students ${sql({
    institute_id: u.institute_id, family_id: familyId, course_id: optNum(f, "course_id"), user_id: userId,
    name: str(f, "name"), birthdate: str(f, "birthdate") || null,
  })}`;
  refresh();
}

export async function updateStudent(f: FormData) {
  const u = await requireUser("admin.people");
  await sql`update students set course_id = ${optNum(f, "course_id")}, active = ${f.get("active") === "on"}
            where id = ${num(f, "id")} and institute_id = ${u.institute_id}`;
  refresh();
}

// ---------- Promotions ----------
export async function savePromotion(f: FormData) {
  const u = await requireUser("admin.promotions");
  const [scope, target] = (str(f, "target") || "family:").split(":"); // "" | family:ID | course:ID | student:ID
  if (!["family", "course", "student"].includes(scope)) throw new Error("Invalid scope");
  await sql`insert into promotions ${sql({
    institute_id: u.institute_id,
    name: str(f, "name"),
    scope,
    target_id: target ? Number(target) : null,
    min_siblings: num(f, "min_siblings") || 1,
    from_position: num(f, "from_position") || 1,
    applies_to: str(f, "applies_to"),
    discount_type: str(f, "discount_type"),
    value: num(f, "value"),
  })}`;
  refresh();
}

export async function togglePromotion(f: FormData) {
  const u = await requireUser("admin.promotions");
  await sql`update promotions set active = not active where id = ${num(f, "id")} and institute_id = ${u.institute_id}`;
  refresh();
}

export async function deletePromotion(f: FormData) {
  const u = await requireUser("admin.promotions");
  await sql`delete from promotions where id = ${num(f, "id")} and institute_id = ${u.institute_id}`;
  refresh();
}

// ---------- Charges and payments ----------
export async function generateCharges(f: FormData) {
  const u = await requireUser("admin.billing");
  const kind = str(f, "kind") as Kind;
  const period = str(f, "period"); // '2027' or '2027-03'
  if (kind === "monthly" ? !/^\d{4}-\d{2}$/.test(period) : !/^\d{4}$/.test(period)) throw new Error("Invalid period");
  const [inst] = await sql`select monthly_due_day, enrollment_due from institutes where id = ${u.institute_id}`;
  const due = str(f, "due_date") ||
    (kind === "monthly" ? `${period}-${String(inst.monthly_due_day).padStart(2, "0")}` : `${period}-${inst.enrollment_due}`);
  const students = await sql<BillableStudent[]>`
    select s.id, s.family_id, s.course_id, s.enrolled_at, c.monthly_fee, c.enrollment_fee
    from students s join courses c on c.id = s.course_id
    where s.institute_id = ${u.institute_id} and s.active`;
  const promos = await sql<Promotion[]>`select * from promotions where institute_id = ${u.institute_id} and active`;
  const rows = buildCharges(students, promos, kind, period, due).map((c) => ({ ...c, institute_id: u.institute_id }));
  if (rows.length) await sql`insert into charges ${sql(rows)} on conflict (student_id, kind, period) do nothing`;
  redirect(`/billing?generated=${rows.length}&period=${period}`);
}

export async function markPaid(f: FormData) {
  const u = await requireUser("admin.billing");
  await sql`update charges set status = 'paid', paid_at = now(), payment_method = 'cash'
            where id = ${num(f, "id")} and institute_id = ${u.institute_id} and status = 'pending'`;
  refresh();
}

/** Parent pays one of their family charges: MercadoPago if configured, otherwise simulated (demo). */
export async function payCharge(f: FormData) {
  const u = await requireUser("family.account");
  const [c] = await sql`
    select ch.id, ch.amount, ch.kind, ch.period, s.name as student
    from charges ch join students s on s.id = ch.student_id
    where ch.id = ${num(f, "id")} and ch.family_id = ${u.family_id} and ch.status = 'pending'`;
  if (!c) redirect("/account");
  if (!mpEnabled()) {
    await sql`update charges set status = 'paid', paid_at = now(), payment_method = 'demo' where id = ${c.id}`;
    redirect("/account?payment=ok");
  }
  const h = await headers();
  const baseUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const t = await getT();
  const title = `${t.kind[c.kind]} ${c.period} - ${c.student}`;
  redirect(await createPreference({ id: c.id, title, amount: c.amount }, baseUrl));
}

// ---------- Notifications ----------
export async function sendNotification(f: FormData) {
  const u = await requireUser("admin.notifications");
  const audience = str(f, "audience"); // all | debtors | course:<id>
  const body = str(f, "body");
  if (!body) throw new Error("Empty message");
  const courseId = audience.startsWith("course:") ? Number(audience.slice(7)) : null;
  const families = await sql`
    select distinct fa.id, fa.phone from families fa
    where fa.institute_id = ${u.institute_id} and fa.phone is not null
      and (${audience !== "debtors"} or exists (
        select 1 from charges ch where ch.family_id = fa.id and ch.status = 'pending' and ch.due_date < current_date))
      and (${courseId}::int is null or exists (
        select 1 from students s where s.family_id = fa.id and s.course_id = ${courseId} and s.active))`;
  // ponytail: sequential sends; move to Vercel Queues if a broadcast exceeds ~1,000 families
  for (const fam of families) {
    const r = await sendWhatsApp(fam.phone, body);
    await sql`insert into notifications ${sql({
      institute_id: u.institute_id, family_id: fam.id, phone: fam.phone, body, status: r.status, error: r.error ?? null,
    })}`;
  }
  redirect(`/notifications?sent=${families.length}`);
}

// ---------- Roles ----------
export async function saveRole(f: FormData) {
  const u = await requireUser("admin.roles");
  const perms = [...PERMISSIONS].filter((p) => f.get(p) === "on");
  const [role] = await sql`select key from roles where id = ${num(f, "id")} and institute_id = ${u.institute_id}`;
  if (role?.key === "admin" && !perms.includes("admin.roles")) perms.push("admin.roles"); // never lock admins out
  await sql`update roles set permissions = ${perms}, name = ${str(f, "name")}
            where id = ${num(f, "id")} and institute_id = ${u.institute_id}`;
  refresh();
}

export async function createRole(f: FormData) {
  const u = await requireUser("admin.roles");
  const name = str(f, "name");
  try {
    await sql`insert into roles ${sql({ institute_id: u.institute_id, key: name.toLowerCase().replace(/\W+/g, "-"), name, permissions: [] })}`;
  } catch (e) {
    if (isDuplicate(e)) return { field: "name", error: (await getT()).errors.roleExists };
    throw e;
  }
  refresh();
}

export async function setUserRole(f: FormData) {
  const u = await requireUser("admin.roles");
  if (num(f, "user_id") === u.id) throw new Error("You can't change your own role");
  await sql`update users set role_id = ${num(f, "role_id")}
            where id = ${num(f, "user_id")} and institute_id = ${u.institute_id}
              and exists (select 1 from roles where id = ${num(f, "role_id")} and institute_id = ${u.institute_id})`;
  refresh();
}

// ---------- Documents ----------
export async function uploadDocument(f: FormData) {
  const courseId = num(f, "course_id");
  const u = await canSeeCourse(courseId);
  if (!u) throw new Error("No access to this course");
  const kind = str(f, "kind");
  if (kind === "material" && !can(u, ["classes.materials", "admin.courses"])) throw new Error("Not allowed");
  if (kind === "submission" && !u.student_id) throw new Error("Only students can hand in homework");
  const file = f.get("file") as File;
  if (!file?.size) throw new Error("Choose a file");
  const file_path = await saveFile(`${u.institute_slug}/documents/course-${courseId}`, file);
  try {
    await sql`insert into documents ${sql({
      institute_id: u.institute_id, course_id: courseId, uploaded_by: u.id, kind,
      student_id: kind === "submission" ? u.student_id : null,
      title: str(f, "title") || file.name, size: file.size, file_path,
    })}`;
  } catch (e) {
    await deleteFile(file_path); // don't leave orphan files behind
    throw e;
  }
  refresh();
}

export async function deleteDocument(f: FormData) {
  const u = await requireUser();
  const [d] = await sql`delete from documents where id = ${num(f, "id")} and institute_id = ${u.institute_id}
            and (uploaded_by = ${u.id} or ${can(u, "admin.courses")}) returning file_path`;
  if (d) await deleteFile(d.file_path);
  refresh();
}
