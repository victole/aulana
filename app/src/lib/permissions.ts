// Fixed permission catalog. Which role gets which permission is decided per institute in /roles.
// Values are UI labels (Spanish, user-facing).
export const PERMISSIONS = {
  "admin.courses": "Ver y editar todos los cursos",
  "admin.people": "Ver y editar familias, alumnos y profesores",
  "admin.billing": "Generar cuotas y registrar cobros",
  "admin.promotions": "Configurar promociones y descuentos",
  "admin.notifications": "Enviar notificaciones por WhatsApp",
  "admin.roles": "Editar roles y permisos",
  "admin.settings": "Configurar datos y parámetros del instituto",
  "classes.own": "Ver sus clases y sus alumnos (profesor)",
  "classes.materials": "Subir material a sus clases",
  "family.account": "Ver la cuenta corriente de su familia y pagar",
  "student.class": "Ver el material de su curso y entregar tareas",
} as const;

export type Perm = keyof typeof PERMISSIONS;

export const DEFAULT_ROLES: { key: string; name: string; permissions: Perm[] }[] = [
  { key: "admin", name: "Administrador", permissions: (Object.keys(PERMISSIONS) as Perm[]).filter((p) => p.startsWith("admin.") || p.startsWith("classes.")) },
  { key: "teacher", name: "Profesor", permissions: ["classes.own", "classes.materials"] },
  { key: "parent", name: "Padre / Madre", permissions: ["family.account"] },
  { key: "student", name: "Alumno", permissions: ["student.class"] },
];
