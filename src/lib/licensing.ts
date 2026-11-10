import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/audit";

type Source = "PURCHASE" | "MANUAL" | "PROMO";

/** Busca el user_id asociado a un email (vía profiles, que se llena con un trigger). */
export async function findUserIdByEmail(email: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("id").ilike("email", email).maybeSingle();
  return data?.id ?? null;
}

/**
 * Garantiza que el email tenga cuenta y licencia ACTIVA.
 * - Si ya existe una cuenta con ese email, se le asocia la licencia.
 * - Si no existe, se envía una INVITACIÓN por email: la persona solo puede entrar
 *   si controla esa casilla (así se verifica la identidad del comprador).
 */
export async function grantLicenseToEmail(params: {
  email: string;
  source: Source;
  note?: string;
  actorId?: string | null;
  redirectTo: string;
}): Promise<{ userId: string; invited: boolean }> {
  const admin = createAdminClient();
  const email = params.email.trim().toLowerCase();

  let userId = await findUserIdByEmail(email);
  let invited = false;

  if (!userId) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: params.redirectTo });
    if (error || !data.user) {
      // Si la cuenta existe en Auth pero aún no tiene perfil, se intenta recuperar por el listado.
      const existing = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const match = existing.data?.users.find((u) => u.email?.toLowerCase() === email);
      if (!match) throw new Error(`No se pudo crear/invitar al usuario: ${error?.message ?? "desconocido"}`);
      userId = match.id;
    } else {
      userId = data.user.id;
      invited = true;
    }
  }

  const { error: licenseError } = await admin.from("licenses").upsert(
    { user_id: userId, status: "ACTIVE", source: params.source, note: params.note ?? null },
    { onConflict: "user_id" },
  );
  if (licenseError) throw new Error(`No se pudo guardar la licencia: ${licenseError.message}`);

  await writeAuditLog({
    actorId: params.actorId ?? null,
    action: `license.grant.${params.source.toLowerCase()}`,
    targetUserId: userId,
    targetEmail: email,
    details: { invited, note: params.note ?? null },
  });

  return { userId, invited };
}
