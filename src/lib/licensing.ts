import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/audit";

type Source = "PURCHASE" | "MANUAL" | "PROMO";

/** Busca el user_id asociado a un email (vía profiles, que se llena con un trigger). */
export async function findUserIdByEmail(email: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("id").eq("email", email.trim().toLowerCase()).maybeSingle();
  return data?.id ?? null;
}

/** El pago/acceso se registró, pero el mail con el enlace para crear la contraseña no se pudo enviar. */
export class InviteEmailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InviteEmailError";
  }
}

function isAlreadyRegistered(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "email_exists" || /already (been )?registered/i.test(error.message ?? "");
}

/**
 * Garantiza que el email tenga cuenta y licencia ACTIVA.
 * - Si ya existe una cuenta con ese email, se le asocia la licencia.
 * - Si no existe, se envía una INVITACIÓN por email: la persona solo puede entrar
 *   si controla esa casilla (así se verifica la identidad del comprador).
 * - Si la cuenta existe pero nunca activó su invitación (por ejemplo, el mail anterior no se pudo enviar),
 *   se REENVÍA la invitación.
 * Si el mail no se puede enviar, la licencia queda activa (la persona ya pagó), se deja registro en la auditoría
 * y se lanza InviteEmailError para que el webhook responda 500 y Mercado Pago reintente más tarde.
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
  let inviteError: string | null = null;

  if (!userId) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: params.redirectTo });
    if (error || !data.user) {
      // Si la cuenta existe en Auth pero aún no tiene perfil, se intenta recuperar por el listado.
      const existing = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const match = existing.data?.users.find((u) => u.email?.toLowerCase() === email);
      if (!match) throw new Error(`No se pudo crear/invitar al usuario: ${error?.message ?? "desconocido"}`);
      userId = match.id;
      // "Ya registrado" es normal (cuenta existente). Cualquier otro error es un mail que no salió.
      if (!isAlreadyRegistered(error)) inviteError = error?.message ?? "desconocido";
    } else {
      userId = data.user.id;
      invited = true;
    }
  } else {
    // Cuenta existente: si nunca confirmó la invitación, se vuelve a enviar.
    const { data: authData } = await admin.auth.admin.getUserById(userId);
    if (authData?.user && !authData.user.email_confirmed_at) {
      const { error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: params.redirectTo });
      if (!error) invited = true;
      else if (!isAlreadyRegistered(error)) inviteError = error.message;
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

  if (inviteError) {
    await writeAuditLog({
      actorId: params.actorId ?? null,
      action: "license.invite_failed",
      targetUserId: userId,
      targetEmail: email,
      details: { error: inviteError, source: params.source },
    });
    throw new InviteEmailError(`La licencia quedó activa pero no se pudo enviar el mail de invitación: ${inviteError}`);
  }

  return { userId, invited };
}

/**
 * Anula una compra reembolsada o con contracargo. La licencia se revoca solo si venía de una compra
 * y el usuario no tiene otra compra aprobada. Se puede repetir sin efectos extra (reintentos de MP).
 */
export async function revokePurchase(paymentId: string, reason: "refunded" | "charged_back"): Promise<void> {
  const admin = createAdminClient();
  const { data: purchase, error } = await admin
    .from("purchases")
    .update({ status: reason.toUpperCase() })
    .eq("mp_payment_id", paymentId)
    .select("user_id, buyer_email")
    .maybeSingle();
  if (error) throw new Error(`No se pudo anular la compra: ${error.message}`);
  if (!purchase?.user_id) return;

  const { count, error: countError } = await admin
    .from("purchases")
    .select("id", { count: "exact", head: true })
    .eq("user_id", purchase.user_id)
    .eq("status", "APPROVED");
  if (countError) throw new Error(`No se pudieron revisar las compras: ${countError.message}`);
  if (count) return;

  const { error: licenseError } = await admin
    .from("licenses")
    .update({ status: "REVOKED", note: `Pago MP ${paymentId}: ${reason}` })
    .eq("user_id", purchase.user_id)
    .eq("source", "PURCHASE");
  if (licenseError) throw new Error(`No se pudo revocar la licencia: ${licenseError.message}`);

  await writeAuditLog({
    actorId: null,
    action: "license.revoke.payment",
    targetUserId: purchase.user_id,
    targetEmail: purchase.buyer_email,
    details: { paymentId, reason },
  });
}
