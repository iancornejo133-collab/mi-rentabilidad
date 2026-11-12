import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Precio de la licencia en ARS: primero el que fijó el admin en el panel, si no la variable de entorno. */
export async function getLicensePrice(): Promise<number> {
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("app_settings").select("value").eq("key", "license_price_ars").maybeSingle();
    const fromDb = Number(data?.value);
    if (Number.isFinite(fromDb) && fromDb > 0) return fromDb;
  } catch {
    // si la DB no responde, se usa el valor del entorno
  }
  const fromEnv = Number(process.env.LICENSE_PRICE_ARS);
  return Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : 19900;
}

/**
 * Precio "de lista" (el que se muestra tachado en la oferta). Opcional: si no está
 * configurado, o no es mayor al precio real, devuelve null y no se muestra nada.
 * Es solo visual: lo que se cobra siempre es getLicensePrice().
 */
export async function getListPrice(): Promise<number | null> {
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("app_settings").select("value").eq("key", "license_list_price_ars").maybeSingle();
    const fromDb = Number(data?.value);
    if (Number.isFinite(fromDb) && fromDb > 0) return fromDb;
  } catch {
    // si la DB no responde, se usa el valor del entorno
  }
  const fromEnv = Number(process.env.LICENSE_LIST_PRICE_ARS);
  return Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : null;
}
