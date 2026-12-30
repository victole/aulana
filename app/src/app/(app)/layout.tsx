import Link from "next/link";
import { can, requireUser } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { LangSwitch, Logo } from "@/components/ui";
import { getT, type Messages } from "@/lib/i18n";
import type { Perm } from "@/lib/permissions";

const NAV: [string, keyof Messages["nav"], Perm[]][] = [
  ["/dashboard", "dashboard", []],
  ["/courses", "courses", ["admin.courses", "classes.own"]],
  ["/families", "families", ["admin.people"]],
  ["/teachers", "teachers", ["admin.people"]],
  ["/billing", "billing", ["admin.billing"]],
  ["/promotions", "promotions", ["admin.promotions"]],
  ["/notifications", "notifications", ["admin.notifications"]],
  ["/roles", "roles", ["admin.roles"]],
  ["/settings", "settings", ["admin.settings"]],
  ["/account", "account", ["family.account"]],
];

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [u, t] = await Promise.all([requireUser(), getT()]);
  const links = NAV.filter(([, , perms]) => !perms.length || can(u, perms)).map(([href, key]) => [href, t.nav[key]]);
  if (u.student_course_id && can(u, "student.class")) links.push([`/courses/${u.student_course_id}`, t.nav.myCourse]);

  return (
    <div className="md:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-paper">{t.common.skipToContent}</a>
      <aside className="border-b border-line bg-surface md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex items-center justify-between p-4 md:block">
          <div className="flex items-center gap-3 md:block">
            <Link href="/dashboard"><Logo src={u.institute_logo} alt={u.institute_name} className="h-14 w-auto md:mb-3 md:h-auto md:w-32" /></Link>
            <div>
            <div className="font-bold">{u.institute_name}</div>
            <div className="text-xs text-muted">{u.name} · {u.role_name}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 md:mt-2">
            <form action={logout}><button className="py-1 text-xs text-muted underline hover:text-ink">{t.nav.logout}</button></form>
            <LangSwitch />
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:px-2">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="shrink-0 rounded-lg px-3 py-2 text-sm whitespace-nowrap hover:bg-wash">
              {label}
            </Link>
          ))}
        </nav>
        <p className="hidden px-5 py-4 text-xs opacity-40 md:block">{t.common.poweredBy}</p>
      </aside>
      <main id="main" className="mx-auto w-full max-w-5xl p-4 md:p-8">{children}</main>
    </div>
  );
}
