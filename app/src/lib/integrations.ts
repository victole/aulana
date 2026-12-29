// External services. Each one has a demo mode when credentials are missing,
// so the MVP can be fully tried without MercadoPago / Meta / Blob accounts.
import { del, get, put } from "@vercel/blob";
import { mkdir, readFile as fsRead, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";

// ---------- MercadoPago (Checkout Pro) ----------
const MP = "https://api.mercadopago.com";
export const mpEnabled = () => !!process.env.MP_ACCESS_TOKEN;
const mpHeaders = () => ({ Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json" });

export async function createPreference(charge: { id: number; title: string; amount: number }, baseUrl: string) {
  const https = baseUrl.startsWith("https://"); // MP rejects webhooks/auto_return to http://localhost
  const res = await fetch(`${MP}/checkout/preferences`, {
    method: "POST",
    headers: mpHeaders(),
    body: JSON.stringify({
      items: [{ title: charge.title, quantity: 1, unit_price: charge.amount, currency_id: "ARS" }],
      external_reference: String(charge.id),
      back_urls: {
        success: `${baseUrl}/account?payment=ok`,
        pending: `${baseUrl}/account?payment=pending`,
        failure: `${baseUrl}/account?payment=error`,
      },
      ...(https && { auto_return: "approved", notification_url: `${baseUrl}/api/mp/webhook` }),
    }),
  });
  if (!res.ok) throw new Error(`MercadoPago: ${res.status} ${await res.text()}`);
  const pref = (await res.json()) as { init_point: string };
  return pref.init_point;
}

export async function getPayment(id: string) {
  const res = await fetch(`${MP}/v1/payments/${encodeURIComponent(id)}`, { headers: mpHeaders() });
  if (!res.ok) return null;
  return (await res.json()) as { id: number; status: string; external_reference: string | null; transaction_amount: number };
}

// ---------- WhatsApp Cloud API (Meta) ----------
export const waLink = (phone: string, body: string) =>
  `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(body)}`;

export async function sendWhatsApp(phone: string, body: string): Promise<{ status: string; error?: string }> {
  const { WHATSAPP_TOKEN: token, WHATSAPP_PHONE_ID: phoneId, WHATSAPP_TEMPLATE: template } = process.env;
  if (!token || !phoneId) return { status: "simulated" };
  // Business-initiated messages require a Meta-approved template (with one {{1}} parameter).
  const message = template
    ? {
        type: "template",
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "es_AR" },
          components: [{ type: "body", parameters: [{ type: "text", text: body }] }],
        },
      }
    : { type: "text", text: { body } };
  const res = await fetch(`https://graph.facebook.com/v23.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: phone.replace(/\D/g, ""), ...message }),
  });
  return res.ok ? { status: "sent" } : { status: "error", error: (await res.text()).slice(0, 500) };
}

// ---------- Files: one private store, one folder per institute ----------
// Pathnames look like "<slug>/documents/course-<id>/<uuid>-<name>" or "<slug>/branding/<uuid>-<name>".
// Nothing is publicly addressable: files are served by /files/[...path], which checks tenant and access.
// Locally (no Blob credentials) they go to .uploads/, outside public/.
const blobEnabled = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL = path.join(process.cwd(), ".uploads");

export async function saveFile(folder: string, file: File) {
  const pathname = `${folder}/${randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
  if (blobEnabled()) await put(pathname, file, { access: "private", contentType: file.type || undefined });
  else {
    await mkdir(path.dirname(path.join(LOCAL, pathname)), { recursive: true });
    await writeFile(path.join(LOCAL, pathname), Buffer.from(await file.arrayBuffer()));
  }
  return pathname;
}

export async function readFile(pathname: string): Promise<{ body: BodyInit; type: string } | null> {
  if (blobEnabled()) {
    const r = await get(pathname, { access: "private" }).catch(() => null);
    return r?.statusCode === 200 ? { body: r.stream, type: r.blob.contentType } : null;
  }
  const full = path.join(LOCAL, pathname);
  if (!full.startsWith(LOCAL + path.sep)) return null; // no ../ escapes
  const data = await fsRead(full).catch(() => null);
  return data && { body: new Uint8Array(data), type: "application/octet-stream" };
}

export async function deleteFile(pathname: string) {
  // Best effort: a failed delete only leaves an orphan file, so log it instead of failing the user's action.
  const done = blobEnabled() ? del(pathname) : unlink(path.join(LOCAL, pathname));
  await done.catch((e) => console.error("deleteFile failed", pathname, e));
}
