"use client";

import { usePathname } from "next/navigation";

// Keeps the public site chrome off the app surfaces (admin + auth), where it
// competes with the dashboard's own navigation and adds unnecessary JS.
const STANDALONE = ["/login", "/signup"];

export function PublicChrome({
  header,
  footer,
  quickBar,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  quickBar: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "/";
  const standalone = pathname.startsWith("/admin") || STANDALONE.includes(pathname);

  if (standalone) return <>{children}</>;

  return (
    <>
      {header}
      {children}
      {footer}
      {quickBar}
    </>
  );
}
