import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import type { Perm } from "./permissions";

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(password, salt, 32);
  return a.length === b.length && timingSafeEqual(a, b);
}

function sign(value: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("Falta SESSION_SECRET");
  return createHmac("sha256", secret).update(value).digest("base64url");
}

// ponytail: signed cookie holding the user id; add a sessions table if "log out everywhere" is needed
export async function startSession(userId: number) {
  const v = String(userId);
  (await cookies()).set("session", `${v}.${sign(v)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function endSession() {
  (await cookies()).delete("session");
}

export type User = {
  id: number;
  name: string;
  email: string;
  institute_id: number;
  institute_name: string;
  institute_logo: string | null;
  family_id: number | null;
  onboarding_done: boolean;
  role_name: string;
  permissions: string[];
  student_id: number | null;
  student_course_id: number | null;
};

export const getUser = cache(async (): Promise<User | null> => {
  const raw = (await cookies()).get("session")?.value;
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  const expected = sign(id);
  if (!sig || sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const [u] = await sql<User[]>`
    select u.id, u.name, u.email, u.institute_id, i.name as institute_name, i.logo_url as institute_logo, u.family_id, u.onboarding_done,
           r.name as role_name, r.permissions, s.id as student_id, s.course_id as student_course_id
    from users u
    join roles r on r.id = u.role_id
    join institutes i on i.id = u.institute_id
    left join students s on s.user_id = u.id
    where u.id = ${Number(id)}`;
  return u ?? null;
});

export const can = (u: User, perm: Perm | Perm[]) => [perm].flat().some((p) => u.permissions.includes(p));

/** Every page and action goes through here: no session → login; no permission → dashboard. */
export async function requireUser(perm?: Perm | Perm[]) {
  const u = await getUser();
  if (!u) redirect("/login");
  if (perm && !can(u, perm)) redirect("/dashboard");
  return u;
}

/** Who can see a course: admin, its teacher, or a student enrolled in it. */
export async function canSeeCourse(courseId: number) {
  const u = await requireUser();
  const [c] = await sql`select id, teacher_id from courses where id = ${courseId} and institute_id = ${u.institute_id}`;
  if (!c) return null;
  const ok =
    can(u, "admin.courses") ||
    (can(u, "classes.own") && c.teacher_id === u.id) ||
    (can(u, "student.class") && u.student_course_id === courseId);
  return ok ? u : null;
}

/** Current institute: the logged-in user's; without a session, the first one. */
// ponytail: "the first one" holds while there is a single institute; resolve by subdomain when there are several
export async function currentInstitute() {
  const u = await getUser();
  const [i] = await sql<{ id: number; name: string; logo_url: string | null; phone: string | null; email: string | null; address: string | null; monthly_due_day: number; enrollment_due: string }[]>`
    select * from institutes where ${u ? sql`id = ${u.institute_id}` : sql`true`} order by id limit 1`;
  return i;
}
