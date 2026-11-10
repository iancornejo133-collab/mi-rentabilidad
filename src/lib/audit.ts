import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function writeAuditLog(entry: {
  actorId: string | null;
  action: string;
  targetUserId?: string | null;
  targetEmail?: string | null;
  details?: Record<string, unknown>;
}) {
  const admin = createAdminClient();
  const { error } = await admin.from("audit_logs").insert({
    actor_id: entry.actorId,
    action: entry.action,
    target_user_id: entry.targetUserId ?? null,
    target_email: entry.targetEmail ?? null,
    details: entry.details ?? {},
  });
  if (error) console.error("[audit] no se pudo registrar:", error.message);
}
