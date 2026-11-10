"use server";

import { revalidatePath } from "next/cache";
import { requireLicensedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { productSchema, type ProductInput } from "@/lib/validation";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

/** Crea o actualiza un producto del usuario con sus costos. RLS garantiza que solo toque lo propio. */
export async function saveProduct(id: string | null, input: ProductInput): Promise<ActionResult> {
  const session = await requireLicensedUser();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  const data = parsed.data;

  const supabase = await createClient();
  const values = {
    name: data.name,
    purchase_cost: data.purchaseCost,
    overhead_per_unit: data.overheadPerUnit,
    desired_margin_pct: data.desiredMarginPct,
    current_price: data.currentPrice,
    notes: data.notes ?? null,
  };

  let productId = id;
  if (id) {
    const { error } = await supabase.from("products").update(values).eq("id", id).eq("user_id", session.userId);
    if (error) return { ok: false, error: "No pudimos guardar los cambios." };
    const { error: delError } = await supabase.from("product_costs").delete().eq("product_id", id);
    if (delError) return { ok: false, error: "No pudimos actualizar los costos." };
  } else {
    const { data: created, error } = await supabase
      .from("products")
      .insert({ ...values, user_id: session.userId })
      .select("id")
      .single();
    if (error || !created) return { ok: false, error: "No pudimos guardar el producto." };
    productId = created.id;
  }

  if (data.costs.length > 0 && productId) {
    const { error } = await supabase.from("product_costs").insert(
      data.costs.map((c) => ({ product_id: productId, user_id: session.userId, name: c.name, kind: c.kind, amount: c.amount })),
    );
    if (error) return { ok: false, error: "El producto se guardó pero fallaron sus costos. Probá guardar de nuevo." };
  }

  revalidatePath("/productos");
  revalidatePath("/dashboard");
  return { ok: true, id: productId ?? undefined };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const session = await requireLicensedUser();
  const supabase = await createClient();
  const { error } = await supabase.from("products").delete().eq("id", id).eq("user_id", session.userId);
  if (error) return { ok: false, error: "No pudimos eliminar el producto." };
  revalidatePath("/productos");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function duplicateProduct(id: string): Promise<ActionResult> {
  const session = await requireLicensedUser();
  const supabase = await createClient();

  const { data: original } = await supabase.from("products").select("*").eq("id", id).eq("user_id", session.userId).maybeSingle();
  if (!original) return { ok: false, error: "No encontramos el producto." };
  const { data: costs } = await supabase.from("product_costs").select("*").eq("product_id", id);

  const { data: copy, error } = await supabase
    .from("products")
    .insert({
      user_id: session.userId,
      name: `${original.name} (copia)`.slice(0, 120),
      purchase_cost: original.purchase_cost,
      overhead_per_unit: original.overhead_per_unit,
      desired_margin_pct: original.desired_margin_pct,
      current_price: original.current_price,
      notes: original.notes,
    })
    .select("id")
    .single();
  if (error || !copy) return { ok: false, error: "No pudimos duplicar el producto." };

  if (costs && costs.length > 0) {
    const { error: costError } = await supabase.from("product_costs").insert(
      costs.map((c) => ({ product_id: copy.id, user_id: session.userId, name: c.name, kind: c.kind, amount: c.amount })),
    );
    if (costError) return { ok: false, error: "Se duplicó el producto pero no sus costos." };
  }

  revalidatePath("/productos");
  revalidatePath("/dashboard");
  return { ok: true, id: copy.id };
}
