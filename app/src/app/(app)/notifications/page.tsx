import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { sendNotification } from "@/lib/actions";
import { waLink } from "@/lib/integrations";
import { Help, Title } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { SubmitButton } from "@/components/client";

const STATUS_STYLE: Record<string, string> = {
  sent: "bg-accent/15 text-accent",
  simulated: "border border-line text-muted",
  error: "bg-alert/15 text-alert",
};

export default async function Notifications({ searchParams }: PageProps<"/notifications">) {
  const [u, t] = await Promise.all([requireUser("admin.notifications"), getT()]);
  const sent = (await searchParams).sent;
  const courses = await sql`select id, name from courses where institute_id = ${u.institute_id} order by name`;
  const log = await sql`
    select n.*, f.name as family from notifications n left join families f on f.id = n.family_id
    where n.institute_id = ${u.institute_id} order by n.created_at desc limit 100`;
  const live = !!process.env.WHATSAPP_TOKEN;

  return (
    <>
      <Title>{t.notifications.title}</Title>
      <Help title={t.notifications.helpTitle}>
        <p>{t.notifications.help}</p>
        {!live && <p>{t.notifications.demo}</p>}
      </Help>
      {sent && <p className="card mb-4 border-accent text-sm">{t.notifications.sent(String(sent))}</p>}

      <form action={sendNotification} className="card mb-6 space-y-3">
        <label className="block">
          <span className="label">{t.notifications.audience}</span>
          <select className="input" name="audience" defaultValue="all">
            <option value="all">{t.notifications.all}</option>
            <option value="debtors">{t.notifications.debtors}</option>
            {courses.map((c) => <option key={c.id} value={`course:${c.id}`}>{t.notifications.courseFamilies(c.name)}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">{t.common.message}</span>
          <textarea className="input" name="body" rows={4} required defaultValue={t.notifications.defaultBody} />
        </label>
        <SubmitButton className="btn">{t.notifications.send}</SubmitButton>
      </form>

      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">{t.notifications.history}</h2>
        <table className="table">
          <thead><tr><th>{t.common.date}</th><th>{t.common.family}</th><th>{t.common.message}</th><th>{t.common.status}</th></tr></thead>
          <tbody>
            {log.map((n) => (
              <tr key={n.id}>
                <td className="text-xs whitespace-nowrap">{t.dateTime(n.created_at)}</td>
                <td>{n.family ?? "—"}</td>
                <td className="max-w-xs text-xs">{n.body}</td>
                <td>
                  <span className={`badge ${STATUS_STYLE[n.status] ?? ""}`}>{t.notifications.status[n.status] ?? n.status}</span>
                  {n.status !== "sent" && n.phone && <a className="ml-2 text-xs link" target="_blank" href={waLink(n.phone, n.body)}>{t.notifications.open}</a>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!log.length && <p className="text-sm text-muted">{t.notifications.empty}</p>}
      </div>
    </>
  );
}
