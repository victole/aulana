# Arquitectura — Aulana

## 1. Objetivo

MVP funcional para un instituto (alumnos, cursos, familias, matrícula y mensualidades, promociones,
pagos con MercadoPago, documentos de clase, notificaciones por WhatsApp), diseñado desde el día 1
como **SaaS multi-instituto** para poder venderlo a otros institutos.

Meta de escala inicial: **1 instituto con 1.000 alumnos**. Meta SaaS: **decenas de institutos** sin cambiar la arquitectura.

## 2. Stack (elegido por: gratis para el MVP, cero servidores que mantener, escala sin rediseño)

| Capa | Tecnología | MVP (gratis) | Producción |
|---|---|---|---|
| App web (UI + API) | Next.js 16 (App Router, Server Actions) en **Vercel** | Hobby | Pro |
| Base de datos | **PostgreSQL** (Neon vía Vercel Marketplace) | Free | Launch (pago por uso) |
| Archivos (material, tareas) | **Vercel Blob** | 1 GB incluido | $0,023/GB-mes |
| Pagos | **MercadoPago Checkout Pro** (API REST + webhook) | Credenciales de prueba | Comisión por cobro (la paga el instituto) |
| Notificaciones | **WhatsApp Cloud API** (Meta) | Modo simulado + link `wa.me` | ~USD 0,03 por mensaje utility (AR) |
| Auth | Propia: `scrypt` (stdlib Node) + cookie firmada HMAC | — | Igual, o Clerk/Auth0 si se pide SSO |

Una sola aplicación desplegable (monolito modular). Es responsive: el profesor la usa desde el celular en clase.
No hay app nativa: el navegador del celular alcanza y se puede "Agregar a pantalla de inicio".

```
 Celular / PC (directora, profesor, padre, alumno)
            │ HTTPS
            ▼
 ┌─────────────────────── Vercel ───────────────────────┐
 │ Next.js                                              │
 │  ├─ Páginas (Server Components) por rol/permiso      │
 │  ├─ Server Actions (altas, cuotas, uploads, etc.)    │
 │  ├─ /api/mp/webhook  ◄──────── MercadoPago           │
 │  └─ lib/: auth · pricing · mp · whatsapp · storage   │
 └──────┬──────────────────┬────────────────┬───────────┘
        ▼                  ▼                ▼
   PostgreSQL          Vercel Blob     WhatsApp Cloud API
   (Neon)              (documentos)    (Meta)
```

### Convenciones
Código, rutas (`/courses`, `/families`, `/billing`, `/promotions`, `/notifications`, `/roles`, `/settings`, `/account`),
parámetros, claves de permisos y valores guardados en la base están en **inglés**.

### Idioma de la interfaz
Inglés por defecto, con selector EN/ES en la landing, el login y el menú. Todos los textos viven en
`app/src/lib/i18n.tsx` (un diccionario por idioma con la misma forma: si falta una traducción, no compila).
La elección se guarda en la cookie `lang`, compartida entre `aulana.cloud` y los subdominios; montos y fechas
se formatean según el idioma. Los datos que carga cada instituto (nombres de roles, familias, promociones) no se traducen.

### Búsqueda
Familias y alumnos se buscan sin distinguir acentos ni mayúsculas y tolerando errores de tipeo
(`unaccent` + `pg_trgm` de Postgres, función `search_score` en `schema.sql`): "benjamin", "Benjamín" y "benjamn"
encuentran lo mismo.

## 3. Multi-tenancy (clave para venderlo como servicio)

- Cada tabla tiene `institute_id`. La sesión lleva el usuario → su instituto, y **toda** consulta filtra por él.
- Un solo deploy y una sola base sirven a todos los institutos (costo marginal por instituto ≈ 0).
- Cada instituto tiene su subdominio (`englishplace.aulana.cloud`, `demo.aulana.cloud`): `institutes.slug` se resuelve desde el Host; la sesión queda atada al subdominio y los emails son únicos por instituto.
- Próximo paso con más clientes: Row Level Security en Postgres como segunda barrera, y alta self-service.

## 4. Modelo de datos

```
institutes ─┬─ roles (permissions text[])  ─── users (admin/profesor/padre/alumno)
            ├─ families ──┬── users (padres: family_id)
            │             └── students ── course
            ├─ courses (teacher_id, monthly_fee, enrollment_fee)
            ├─ promotions (reglas configurables)
            ├─ charges (matrícula / mensualidad por alumno y período; estado y pago)
            ├─ documents (material del curso y entregas de tareas)
            └─ notifications (historial de WhatsApp)
```

Ver `app/db/schema.sql` (fuente de verdad).

Decisiones:
- **Cuenta corriente = tabla `charges`**: un registro por alumno + concepto + período (`2027-03`, `2027`).
  Único por `(student_id, kind, period)` → regenerar cuotas es idempotente, nunca duplica.
- El pago se guarda en la misma fila (`paid_at`, `payment_ref`, `payment_method`). Pagos parciales: no en el MVP.
- **Montos con descuento se congelan** al generar la cuota: si mañana cambia una promoción, no se reescriben cuotas ya emitidas.

## 5. Roles y permisos (configurables)

Permisos fijos en código (catálogo), **asignación a roles editable por la directora** desde *Roles y permisos*.
Roles base: Administrador, Profesor, Padre, Alumno. Se pueden crear roles nuevos (ej. "Secretaría": ver cuotas y cobrar, sin tocar promociones).

| Permiso | Admin | Profesor | Padre | Alumno |
|---|---|---|---|---|
| Ver/editar cursos, familias, alumnos, profesores | ✔ | | | |
| Ver sus propias clases y alumnos | ✔ | ✔ | | |
| Subir material a una clase | ✔ | ✔ | | |
| Ver y gestionar cuotas / cobros | ✔ | | | |
| Promociones | ✔ | | | |
| Enviar notificaciones | ✔ | | | |
| Roles y permisos | ✔ | | | |
| Configuración del instituto (nombre, logo, contacto, vencimientos) | ✔ | | | |
| Ver cuenta corriente de su familia y pagar | | | ✔ | |
| Ver material de su curso y entregar tareas | | | | ✔ |

### Configuración por instituto
Pantalla *Configuración* (permiso `admin.settings`, ruta `/settings`, solo admin por defecto): nombre, logo, teléfono/email/dirección
(visibles en el portal de padres), día de vencimiento de la mensualidad y fecha de vencimiento de la matrícula
(usados al generar cuotas). Se guardan como columnas de `institutes`. Credenciales de MercadoPago/WhatsApp por
instituto quedan para la etapa SaaS (requieren guardarlas cifradas).

## 6. Motor de promociones

Una promoción es una regla:

| Campo | Significado |
|---|---|
| `scope` | `family` (todas las familias o una), `course` (un curso), `student` (un alumno puntual) |
| `min_siblings` | La familia debe tener al menos N alumnos activos |
| `from_position` | Aplica desde el N-ésimo hijo (orden de inscripción) |
| `applies_to` | `monthly`, `enrollment` o `both` |
| `discount_type` / `value` | `percent` (20 = 20%) o `fixed` ($) |

Ejemplo pedido: *"si la familia tiene 2 o más alumnos, al segundo aplicar 20% en la mensualidad"* →
`scope=family, min_siblings=2, from_position=2, applies_to=monthly, percent 20`.

Si varias promociones aplican a la misma cuota, **se toma la de mayor descuento** (no se acumulan) — evita sorpresas
de cobrar de menos. Implementado como función pura en `app/src/lib/pricing.ts`, con tests en `pricing.test.ts`.

## 7. Pagos (MercadoPago Checkout Pro)

1. Padre ve sus cuotas → "Pagar" → el servidor crea una *preference* con `external_reference = id de la cuota`.
2. Redirige a MercadoPago (tarjeta, dinero en cuenta, efectivo en Rapipago/Pago Fácil).
3. MercadoPago llama a `/api/mp/webhook`. **No se confía en el body**: se consulta el pago a la API de MP con nuestro token
   y solo si `status = approved` se marca la cuota como pagada (idempotente).
4. Pagos en efectivo en el mostrador: la administración marca "Cobrado (efectivo)".

Sin `MP_ACCESS_TOKEN` el sistema funciona en **modo demo**: el botón "Simular pago" marca la cuota pagada.

## 8. Notificaciones WhatsApp

- WhatsApp Cloud API oficial de Meta (no librerías no oficiales: riesgo de bloqueo del número).
- Destinatarios: todas las familias, las de un curso, o **solo las que deben** (recordatorio de deuda).
- Meta exige **plantillas aprobadas** para mensajes iniciados por la empresa. Se configura `WHATSAPP_TEMPLATE`
  con un parámetro `{{1}}` donde va el texto.
- Sin credenciales → **modo simulado**: se registra el envío y se ofrece el link `wa.me` para mandarlo manualmente desde el celular del instituto (costo 0).
- Para el SaaS: cada instituto puede tener su propio número (credenciales por instituto, próximo paso).

## 9. Documentos

Material de clase y entregas de tareas en Vercel Blob (local: `public/uploads`).
Límite MVP: 4 MB por archivo (límite de body de funciones). Para archivos más grandes: upload directo cliente → Blob.
Las URLs son públicas pero no adivinables; para documentación sensible pasar a Blob privado.

## 10. Escalabilidad — 1.000 alumnos y luego SaaS

Volumen estimado para 1.000 alumnos/año:
- `charges`: ~13.000 filas/año (12 cuotas + matrícula). Postgres lo maneja trivialmente por décadas.
- Documentos: ~5–20 GB/año.
- Tráfico: picos al inicio de mes (pagos) — funciones serverless escalan solas.

Lo que **ya** está preparado: multi-tenant, índices por `institute_id`, cuotas idempotentes, webhook idempotente, sin estado en servidor.

Lo que se agrega **cuando haga falta** (no antes):
| Cuándo | Qué |
|---|---|
| >1 instituto | Subdominios, alta self-service, RLS en Postgres |
| Envíos masivos >1.000 msgs | Cola (Vercel Queues) para WhatsApp con reintentos |
| Generación automática de cuotas | Vercel Schedules (cron) el día 1 de cada mes |
| Archivos >4 MB | Upload directo cliente→Blob |
| Auditoría/contabilidad | Tabla de movimientos y facturación electrónica AFIP/ARCA |

## 11. Seguridad

- Contraseñas con `scrypt` + salt; sesión en cookie `httpOnly`, `secure`, firmada con HMAC (`SESSION_SECRET`).
- Cada página y acción verifica permiso en el servidor (no solo ocultar botones).
- Aislamiento por `institute_id` en cada query.
- Webhook de pagos verificado contra la API de MercadoPago.
