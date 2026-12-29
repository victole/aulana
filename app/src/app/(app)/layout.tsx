import Link from "next/link";
import { can, requireUser } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Logo } from "@/components/ui";
import type { Perm } from "@/lib/permissions";

const NAV: [string, string, Perm[]][] = [
  ["/dashboard", "Inicio", []],
  ["/courses", "Cursos", ["admin.courses", "classes.own"]],
  ["/families", "Familias y alumnos", ["admin.people"]],
  ["/teachers", "Profesores", ["admin.people"]],
  ["/billing", "Cuotas y cobros", ["admin.billing"]],
  ["/promotions", "Promociones", ["admin.promotions"]],
  ["/notifications", "WhatsApp", ["admin.notifications"]],
  ["/roles", "Roles y permisos", ["admin.roles"]],
  ["/settings", "Configuración", ["admin.settings"]],
  ["/account", "Cuenta corriente", ["family.account"]],
];

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const u = await requireUser();
  const links = NAV.filter(([, , perms]) => !perms.length || can(u, perms));
  if (u.student_course_id && can(u, "student.class")) links.push([`/courses/${u.student_course_id}`, "Mi curso", []]);

  return (
    <div className="md:flex">
      <aside className="border-b border-black/10 bg-white md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-r md:border-b-0 dark:border-white/10 dark:bg-white/5">
        <div className="flex items-center justify-between p-4 md:block">
          <div className="flex items-center gap-3 md:block">
            <Link href="/dashboard"><Logo src={u.institute_logo} alt={u.institute_name} className="h-14 w-auto md:mb-3 md:h-auto md:w-32" /></Link>
            <div>
            <div className="font-bold">{u.institute_name}</div>
            <div className="text-xs opacity-60">{u.name} · {u.role_name}</div>
            </div>
          </div>
          <form action={logout} className="md:mt-2">
            <button className="text-xs underline opacity-70">Salir</button>
          </form>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:px-2">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="shrink-0 rounded-lg px-3 py-2 text-sm whitespace-nowrap hover:bg-black/5 dark:hover:bg-white/10">
              {label}
            </Link>
          ))}
        </nav>
        <p className="hidden px-5 py-4 text-xs opacity-40 md:block">con <b>Aulana</b></p>
      </aside>
      <main className="mx-auto w-full max-w-5xl p-4 md:p-8">{children}</main>
    </div>
  );
}
