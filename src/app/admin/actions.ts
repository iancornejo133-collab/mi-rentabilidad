"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/audit";
import { grantLicenseToEmail, InviteEmailError } from "@/lib/licensing";
import { manualAccessSchema, priceSchema } from "@/lib/validation";
import { siteUrl } from "@/lib/mercadopago";
import { rateLimit } from "@/lib/rate-limit";

export type AdminResult = { ok: true; message?: string } | { ok: false; error: string };

type Status = "ACTIVE" | "SUSPENDED" | "REVOKED";
const ACTION_LABEL: Record<Status, string> = { ACTIVE: "activate", SUSPENDED: "suspend", REVOKED: "revoke" };

/** Activar / suspender / revocar / reactivar el acceso de un usuario. */
export async function setLicenseStatus(userId: string, status: Status): Promise<AdminResult> {
  const session = await requireAdmin();
  if (!["ACTIVE", "SUSPENDED", "REVOKED"].includes(status)) return { ok: false, error: "Estado inválido." };
  if (userId === session.userId && status !== "ACTIVE") {
    return { ok: false, error: "No podés quitarte el acceso a vos mismo." };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("email").eq("id", userId).maybeSingle();
  if (!profile) return { ok: false, error: "Usuario no encontrado." };

  const { data: current } = await admin.from("licenses").select("status").eq("user_id", userId).maybeSingle();
  const { error } = await admin
    .from("licenses")
    .upsert({ user_id: userId, status, source: "MANUAL", note: `Cambio de estado por administrador` }, { onConflict: "user_id" });
  if (error) return { ok: false, error: "No se pudo actualizar la licencia." };

  await writeAuditLog({
    actorId: session.userId,
    action: `license.${ACTION_LABEL[status]}`,
    targetUserId: userId,
    targetEmail: profile.email,
    details: { from: current?.status ?? null, to: status },
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Crea un acceso manual o promocional: invita por email y activa la licencia. */
export async function grantManualAccess(input: { email: string; source: "MANUAL" | "PROMO"; note?: string }): Promise<AdminResult> {
  const session = await requireAdmin();
  const limit = rateLimit(`admin-grant:${session.userId}`, 30, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: "Demasiados accesos creados en poco tiempo. Esperá un rato." };

  const parsed = manualAccessSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };

  try {
    const { invited } = await grantLicenseToEmail({
      email: parsed.data.email,
      source: parsed.data.source,
      note: parsed.data.note,
      actorId: session.userId,
      redirectTo: `${siteUrl()}/actualizar-clave`,
    });
    revalidatePath("/admin", "layout");
    return {
      ok: true,
      message: invited
        ? "Listo. Le enviamos un email de invitación para que cree su contraseña."
        : "Listo. Esa persona ya tenía cuenta: le activamos el acceso.",
    };
  } catch (err) {
    console.error("[admin] grantManualAccess:", err instanceof Error ? err.message : err);
    if (err instanceof InviteEmailError) {
      revalidatePath("/admin", "layout");
      return {
        ok: false,
        error: "Activamos el acceso, pero no pudimos enviar el mail de invitación. Esperá unos minutos y volvé a crear el acceso para reenviarlo.",
      };
    }
    return { ok: false, error: "No se pudo crear el acceso. Revisá los logs." };
  }
}

export async function updatePrice(price: number): Promise<AdminResult> {
  const session = await requireAdmin();
  const parsed = priceSchema.safeParse(price);
  if (!parsed.success) return { ok: false, error: "Ingresá un precio entero mayor a cero." };

  const admin = createAdminClient();
  const { data: previous } = await admin.from("app_settings").select("value").eq("key", "license_price_ars").maybeSingle();
  const { error } = await admin.from("app_settings").upsert({ key: "license_price_ars", value: String(parsed.data) }, { onConflict: "key" });
  if (error) return { ok: false, error: "No se pudo guardar el precio." };

  await writeAuditLog({
    actorId: session.userId,
    action: "settings.price",
    details: { from: previous?.value ?? null, to: parsed.data },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Precio actualizado." };
}
