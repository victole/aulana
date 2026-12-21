# Aulana — costeo de infraestructura y precio sugerido

> Valores en USD, verificados en diciembre 2026 contra las páginas de precios de cada proveedor (ver fuentes al final).
> Revisar antes de firmar: los proveedores cambian precios. El tipo de cambio ARS/USD no está incluido.

## 1. Fase MVP (demo para la directora) — USD 0/mes

| Servicio | Plan | Costo |
|---|---|---|
| Vercel (hosting) | Hobby | 0 |
| Neon Postgres | Free (100 CU-h/mes, almacenamiento chico) | 0 |
| Vercel Blob | 1 GB incluido en Hobby | 0 |
| MercadoPago | Credenciales de prueba (sandbox) | 0 |
| WhatsApp | Modo simulado + link `wa.me` manual | 0 |

⚠️ El plan Hobby de Vercel es **solo para uso no comercial**: sirve para la demo, pero cuando el instituto pague hay que pasar a Pro.

## 2. Producción: 1 instituto, 1.000 alumnos (~600 familias)

| Servicio | Supuesto de uso | USD/mes |
|---|---|---|
| Vercel Pro | 1 asiento; incluye USD 20 de crédito de uso (alcanza de sobra para este tráfico) | 20 |
| Neon Postgres (Launch) | <1 GB de datos; cómputo 0,25 CU que se apaga sin uso (~USD 0,106/CU-h) | 5 – 15 |
| Vercel Blob | ~20 GB de material/tareas × USD 0,023/GB + operaciones | 1 – 2 |
| Dominio propio | ~USD 15/año | 1 – 2 |
| **Subtotal fijo** | | **≈ 27 – 39** |
| WhatsApp Cloud API (variable) | ~2.000 mensajes "utility"/mes (2 recordatorios a 600 familias + avisos a deudores) × ~USD 0,03 | ≈ 60 |
| **Total con WhatsApp automático** | | **≈ 90 – 100** |

Notas sobre WhatsApp (el costo más grande y el más variable):
- Meta cobra **por mensaje enviado con plantilla**. Argentina: utility ≈ USD 0,03; los de tipo *marketing* (promos, publicidad) cuestan ~2× más.
- Las respuestas dentro de las 24 h en que la familia escribió son **gratis**.
- El modo "link `wa.me`" (manual desde el celular del instituto) cuesta 0 — útil para institutos chicos.
- Recomendación: **cobrar WhatsApp aparte, al costo + margen**, o incluir un cupo (ej. 1.000 msgs/mes).

Lo que **no** es costo de infraestructura: la comisión de MercadoPago por cada cobro la paga el instituto
(depende del plazo de acreditación que elija en su cuenta).

## 3. Escalando como SaaS (un solo deploy para todos los institutos)

El costo fijo se reparte. Estimación con institutos de ~500 alumnos promedio:

| Institutos | Vercel | Neon | Blob | Total fijo | Fijo por instituto |
|---|---|---|---|---|---|
| 1 | 20 | 10 | 2 | 32 | 32 |
| 5 | 20 | 20 | 8 | 48 | ~10 |
| 20 | 20–40 | 40 | 30 | ~110 | ~5,5 |
| 50 | 40–80 | 80 | 75 | ~235 | ~4,7 |

(WhatsApp siempre es variable por instituto y se traslada.)

## 4. Precio sugerido al instituto

Referencia de mercado: sistemas de gestión escolar en Argentina cobran típicamente por alumno/mes.
Propuesta simple:

| Plan | Incluye | Precio sugerido |
|---|---|---|
| **Base** | Hasta 300 alumnos, todo el sistema, WhatsApp manual (wa.me) | USD 30/mes |
| **Pro** | Hasta 1.000 alumnos, WhatsApp automático con 1.000 msgs incluidos | USD 90/mes |
| **Excedentes** | Alumno extra / mensaje extra | USD 0,08 por alumno · USD 0,05 por mensaje |
| Implementación (una vez) | Carga inicial de datos, configuración de MercadoPago y WhatsApp, capacitación | USD 150–300 |

Para este instituto (1.000 alumnos), plan Pro a **USD 90/mes**: costo ≈ USD 35 fijo + USD 30 de los 1.000 mensajes
incluidos = USD 65 → margen ~USD 25 siendo el único cliente (los mensajes extra se cobran a USD 0,05 y cuestan ~0,03).
Desde el 2º–3º instituto el margen supera el 60%, porque el costo fijo se comparte.
Alternativa para el primer cliente (piloto): precio reducido a cambio de testimonio/caso de éxito.

## Fuentes
- [Vercel — Pricing](https://vercel.com/pricing) · [Vercel Pro plan](https://vercel.com/docs/plans/pro-plan) · [Vercel Blob — usage and pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing)
- [Neon — Pricing](https://neon.com/pricing) · [Neon — new usage based pricing](https://neon.com/blog/new-usage-based-pricing)
- [WhatsApp Business Platform — Pricing (Meta)](https://developers.facebook.com/docs/whatsapp/pricing) · [SleekFlow — tarifas por país](https://help.sleekflow.io/en_US/whatsapp/pricing)
