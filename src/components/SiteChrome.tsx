"use client";

import { usePathname } from "next/navigation";

/** Shows its content (public header, footer, background) everywhere except in the admin panel. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return path === "/admin" || path.startsWith("/admin/") ? null : <>{children}</>;
}
