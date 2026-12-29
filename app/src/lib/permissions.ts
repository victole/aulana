// Fixed permission catalog. Which role gets which permission is decided per institute in /roles.
// Labels shown to users live in lib/i18n.tsx (perms).
export const PERMISSIONS = [
  "admin.courses",
  "admin.people",
  "admin.billing",
  "admin.promotions",
  "admin.notifications",
  "admin.roles",
  "admin.settings",
  "classes.own",
  "classes.materials",
  "family.account",
  "student.class",
] as const;

export type Perm = (typeof PERMISSIONS)[number];

export const DEFAULT_ROLES: { key: string; name: string; permissions: Perm[] }[] = [
  { key: "admin", name: "Administrador", permissions: PERMISSIONS.filter((p) => p.startsWith("admin.") || p.startsWith("classes.")) },
  { key: "teacher", name: "Profesor", permissions: ["classes.own", "classes.materials"] },
  { key: "parent", name: "Padre / Madre", permissions: ["family.account"] },
  { key: "student", name: "Alumno", permissions: ["student.class"] },
];
