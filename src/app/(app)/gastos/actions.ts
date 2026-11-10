"use server";

import { revalidatePath } from "next/cache";
import { requireLicensedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { expenseSchema } from "@/lib/validation";

export type ExpenseResult = { ok: true } | { ok: false; error: string };

export async function addExpense(input: { name: string; monthlyAmount: number }): Promise<ExpenseResult> {
  const session = await requireLicensedUser();
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("business_expenses")
    .insert({ user_id: session.userId, name: parsed.data.name, monthly_amount: parsed.data.monthlyAmount });
  if (error) return { ok: false, error: "No pudimos guardar el gasto." };
  revalidatePath("/gastos");
  return { ok: true };
}

export async function deleteExpense(id: string): Promise<ExpenseResult> {
  const session = await requireLicensedUser();
  const supabase = await createClient();
  const { error } = await supabase.from("business_expenses").delete().eq("id", id).eq("user_id", session.userId);
  if (error) return { ok: false, error: "No pudimos eliminar el gasto." };
  revalidatePath("/gastos");
  return { ok: true };
}
