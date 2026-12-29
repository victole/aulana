// Serves private files. Isolation: the first path segment must be the current subdomain's institute.
// Branding (logo) is public within its subdomain; documents need a session with access to the course.
import { canSeeCourse, can, tenantSlug } from "@/lib/auth";
import { sql } from "@/lib/db";
import { readFile } from "@/lib/integrations";

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  const pathname = parts.map(decodeURIComponent).join("/");
  const [slug, area] = parts;
  if (!slug || slug !== (await tenantSlug())) return new Response("Not found", { status: 404 });

  if (area === "documents") {
    const [d] = await sql`select course_id, kind, student_id from documents where file_path = ${pathname}`;
    const u = d && (await canSeeCourse(d.course_id));
    // Submissions: staff of the course or the student who handed it in.
    const staff = u && (can(u, "admin.courses") || can(u, "classes.own"));
    if (!u || (d.kind === "submission" && !staff && d.student_id !== u.student_id)) return new Response("Not found", { status: 404 });
  } else if (area !== "branding") return new Response("Not found", { status: 404 });

  const file = await readFile(pathname);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.body, {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": area === "branding" ? "public, max-age=31536000, immutable" : "private, no-store",
      // User uploads never run as part of the app (e.g. an uploaded .html or .svg).
      "Content-Security-Policy": "sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
