import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface SessionInfo {
  userId: string;
  email: string;
  role: "ADMIN" | "USER";
  licenseActive: boolean;
}

/** Devuelve la sesión validada contra Supabase (getUser, no confía en la cookie sola). */
export async function getSession(): Promise<SessionInfo | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Rol y licencia se leen con service role: así no dependen de RLS ni de lo que mande el navegador.
  const admin = createAdminClient();
  const [{ data: profile }, { data: license }] = await Promise.all([
    admin.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    admin.from("licenses").select("status").eq("user_id", user.id).maybeSingle(),
  ]);

  return {
    userId: user.id,
    email: user.email ?? "",
    role: profile?.role === "ADMIN" ? "ADMIN" : "USER",
    licenseActive: license?.status === "ACTIVE",
  };
}

/** Para páginas privadas de la calculadora: exige sesión y licencia activa (los ADMIN pasan siempre). */
export async function requireLicensedUser(): Promise<SessionInfo> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.licenseActive && session.role !== "ADMIN") redirect("/sin-licencia");
  return session;
}

export async function requireUser(): Promise<SessionInfo> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** Para el panel admin y sus acciones: verificación SIEMPRE en servidor. */
export async function requireAdmin(): Promise<SessionInfo> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/dashboard");
  return session;
}
