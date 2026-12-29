# Aulana — MVP

*Tu instituto, en orden.* Primer cliente: **English Place**.

**Online:**
- https://aulana.cloud — landing de venta; `/login` pregunta el instituto y redirige a su subdominio.
- https://demo.aulana.cloud — instituto demo público (usuarios de prueba visibles en el login).
- https://englishplace.aulana.cloud — English Place.

Cada instituto vive en `<slug>.aulana.cloud` (columna `institutes.slug`). Un instituto nuevo = un CNAME `<slug>` → Vercel en GoDaddy,
el dominio agregado al proyecto en Vercel, y sus datos (ej. copiar otro: `node --env-file=.env.local db/copy-institute.ts demo nuevo "Nombre"`).
En local: `http://demo.localhost:3000` y `http://englishplace.localhost:3000`.

Sistema web (celular y PC) para administrar alumnos, cursos, familias, matrícula y mensualidades con promociones
automáticas, pagos con MercadoPago, material de clase/tareas y avisos por WhatsApp. Pensado para venderse como SaaS multi-instituto.

| Carpeta | Contenido |
|---|---|
| `docs/ARQUITECTURA.md` | Stack, modelo de datos, roles, motor de promociones, pagos, escalabilidad |
| `docs/COSTOS.md` | Costeo de infraestructura (MVP gratis → producción → SaaS) y precio sugerido |
| `docs/DEMO.md` | Guion para presentarle el sistema a la directora |
| `app/` | Código (Next.js 16 + PostgreSQL) |

## Correr en local

Requisitos: Node 22+ y Docker.

```bash
docker run -d --name aulana-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=aulana -p 5433:5432 postgres:16-alpine
cd app
cp .env.example .env.local          # poner un SESSION_SECRET cualquiera
npm install
npm run db:seed                     # tablas + instituto demo (npm run db:seed -- --reset para empezar de cero)
npm run dev                         # http://demo.localhost:3000 o http://englishplace.localhost:3000
npm test                            # tests del motor de promociones
```

Usuarios demo (clave `demo1234`, iguales en ambos institutos): `directora@demo.com`, `profe.ana@demo.com`, `padre@demo.com`, `alumno@demo.com`.

## Publicar gratis en Vercel (para que la directora lo pruebe)

```bash
cd app
vercel link --project aulana                  # crea el proyecto
vercel integration add neon                   # Postgres gratis; agrega DATABASE_URL al proyecto
vercel blob create-store aulana-files --access private --region gru1   # y: vercel storage connect <storeId> --project aulana --yes
vercel env add SESSION_SECRET production      # valor: openssl rand -hex 32
vercel env pull .env.local --yes
npm run db:seed                               # carga la demo en Neon
vercel deploy --prod
```

## Activar integraciones reales (opcional; sin esto funciona en modo demo)

| Variable | Dónde se obtiene | Sin ella |
|---|---|---|
| `MP_ACCESS_TOKEN` | MercadoPago → Tus integraciones → Credenciales (usar las de **prueba** primero) | Botón "Simular pago" |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | Meta for Developers → app WhatsApp Business | Envío simulado + link `wa.me` |
| `WHATSAPP_TEMPLATE` | Plantilla aprobada por Meta con un parámetro `{{1}}` | Texto libre (solo funciona si la familia escribió en las últimas 24 h) |
| `BLOB_STORE_ID` | Vercel → Storage → Blob (store privado, OIDC) | Archivos en `.uploads/` (solo local) |
| `SALES_EMAIL` | Tu email de ventas | El botón "Quiero Aulana" de la landing lleva a la demo |

Webhook de MercadoPago: se configura solo en cada pago (`https://TU-DOMINIO/api/mp/webhook`), requiere HTTPS (o sea, en Vercel).

Documentación operativa completa (DNS, email, how-tos, diagramas): página **Aulana** en Notion.

## Próximos pasos (después del MVP)

- Generación automática de cuotas el día 1 (Vercel Schedules) y recordatorio automático de deuda.
- Subdominio por instituto + alta self-service para venderlo a otros institutos.
- Credenciales de MercadoPago/WhatsApp por instituto (hoy son globales por deploy).
- Facturación electrónica (ARCA/AFIP), pagos parciales, asistencia y notas.
