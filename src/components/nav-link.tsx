"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({
  href,
  exclude,
  children,
}: {
  href: string;
  /** A sub-path that has its own nav item, so it shouldn't highlight this one. */
  exclude?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active =
    href === "/"
      ? pathname === "/"
      : (pathname === href || pathname.startsWith(`${href}/`)) &&
        !(exclude && pathname.startsWith(exclude));
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
        active ? "bg-white/10 text-white" : "text-white/70 hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}
