import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { sendNotification } from "@/lib/actions";
import { waLink } from "@/lib/integrations";
import { Help, Title } from "@/components/ui";

const STATUS: Record<string, [string, string]> = {
  sent: ["enviado", "bg-emerald-100 text-emerald-800"],
  simulated: ["simulado", "bg-amber-100 text-amber-800"],
  error: ["error", "bg-red-100 text-red-800"],
};

export default async function Notifications({ searchParams }: PageProps<"/notifications">) {
  const u = await requireUser("admin.notifications");
  const sent = (await searchParams).sent;
  const courses = await sql`select id, name from courses where institute_id = ${u.institute_id} order by name`;
  const log = await sql`
    select n.*, f.name as family from notifications n left join families f on f.id = n.family_id
    where n.institute_id = ${u.institute_id} order by n.created_at desc limit 100`;
  const live = !!process.env.WHATSAPP_TOKEN;

  return (
    <>
      <Title>Notificaciones por WhatsApp</Title>
      <Help title="Avisos a las familias">
        <p>El mensaje llega al WhatsApp de contacto de cada familia. Podés mandarlo a todas, a las de un curso, o <b>solo a las que tienen cuotas vencidas</b> (recordatorio de pago).</p>
        {!live && <p>⚠️ <b>Modo demo:</b> los envíos quedan registrados como “simulado”. Usá el botón <b>Abrir WhatsApp</b> para mandarlo a mano desde el celular del instituto. Al conectar la cuenta oficial de WhatsApp Business se envían solos.</p>}
      </Help>
      {sent && <p className="card mb-4 border-emerald-300 text-sm">✅ Mensaje procesado para {String(sent)} familias.</p>}

      <form action={sendNotification} className="card mb-6 space-y-3">
        <div>
          <label className="label">Destinatarios</label>
          <select className="input" name="audience" defaultValue="all">
            <option value="all">Todas las familias</option>
            <option value="debtors">Familias con cuotas vencidas</option>
            {courses.map((c) => <option key={c.id} value={`course:${c.id}`}>Familias de {c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Mensaje</label>
          <textarea className="input" name="body" rows={4} required defaultValue="Hola! Les recordamos que la cuota del mes vence el día 10. Pueden pagarla desde el portal del instituto. ¡Gracias!" />
        </div>
        <button className="btn">Enviar</button>
      </form>

      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">Historial</h2>
        <table className="table">
          <thead><tr><th>Fecha</th><th>Familia</th><th>Mensaje</th><th>Estado</th></tr></thead>
          <tbody>
            {log.map((n) => (
              <tr key={n.id}>
                <td className="text-xs whitespace-nowrap">{new Date(n.created_at).toLocaleString("es-AR")}</td>
                <td>{n.family ?? "—"}</td>
                <td className="max-w-xs text-xs">{n.body}</td>
                <td>
                  <span className={`badge ${STATUS[n.status]?.[1] ?? ""}`}>{STATUS[n.status]?.[0] ?? n.status}</span>
                  {n.status !== "sent" && n.phone && <a className="ml-2 text-xs text-indigo-600 underline" target="_blank" href={waLink(n.phone, n.body)}>Abrir WhatsApp</a>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!log.length && <p className="text-sm opacity-60">Todavía no se envió nada.</p>}
      </div>
    </>
  );
}
