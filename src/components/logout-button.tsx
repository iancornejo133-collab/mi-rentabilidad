"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();

  async function logout() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <Button type="button" variant={compact ? "ghost" : "outline"} size={compact ? "sm" : "default"} onClick={logout} className={compact ? "" : "flex-1"}>
      <LogOut aria-hidden className="h-4 w-4" />
      Cerrar sesión
    </Button>
  );
}
