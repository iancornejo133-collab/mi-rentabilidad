import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 font-bold text-brand-900", className)}>
      <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-lg text-white">
        %
      </span>
      <span className="text-lg">Mi Rentabilidad</span>
    </Link>
  );
}
