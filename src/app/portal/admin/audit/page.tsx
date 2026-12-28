import { requireRole } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function summarizePayload(
  action: string,
  oldData: Record<string, unknown> | null,
  newData: Record<string, unknown> | null
): string {
  const source = action === "DELETE" ? oldData : newData;
  if (!source) return "—";

  if (typeof source.receipt_code === "string") {
    return `Receipt ${source.receipt_code} · ${source.currency ?? ""} ${source.amount ?? ""}`.trim();
  }
  if (typeof source.subject === "string") {
    return `${source.subject} (CA ${source.ca_score ?? 0}, Exam ${source.exam_score ?? 0})`;
  }
  if (typeof source.full_name === "string") {
    return `${source.full_name} (${source.role ?? "user"})`;
  }
  return "Record updated";
}

export default async function AdminAuditPage() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const { data: logs, error } = await supabase
    .from("audit_logs")
    .select("id, actor_id, actor_role, table_name, record_id, action, old_data, new_data, created_at")
    .order("created_at", { ascending: false })
    .limit(150);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--brand-950)]">
          Audit Trail
        </h1>
        <p className="mt-1 text-sm text-[var(--brand-700)]">
          Append-only log of changes to profiles, payments, and student results. Records cannot be altered or deleted.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          Unable to load audit logs. Please try again.
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[var(--brand-300)]/70 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--brand-100)]/70 text-xs uppercase tracking-wider text-[var(--brand-950)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Table</th>
                <th className="px-4 py-3 font-semibold">Actor Role</th>
                <th className="px-4 py-3 font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-300)]/40">
              {!logs || logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-sm text-[var(--brand-700)]"
                  >
                    No audit events recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--brand-100)]/30">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--brand-700)]">
                      {formatTimestamp(log.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                          log.action === "DELETE"
                            ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                            : log.action === "UPDATE"
                              ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                              : "bg-[var(--brand-100)] text-[var(--brand-950)] ring-1 ring-[var(--brand-300)]"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--brand-950)]">
                      {log.table_name}
                    </td>
                    <td className="px-4 py-3 text-xs uppercase text-[var(--brand-700)]">
                      {log.actor_role ?? "system"}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--brand-950)]">
                      {summarizePayload(
                        log.action,
                        log.old_data as Record<string, unknown> | null,
                        log.new_data as Record<string, unknown> | null
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
