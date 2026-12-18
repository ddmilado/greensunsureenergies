import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "dark";
  className?: string;
  showIcon?: boolean;
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
  showIcon = true,
}: ButtonLinkProps) {
  const base =
    "group relative inline-flex min-h-[2.875rem] items-center justify-center gap-2.5 rounded-full pl-5 pr-2 py-1.5 text-[13.5px] font-semibold tracking-[-0.01em] transition-[transform,background-color,color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-px active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400 select-none";

  const variants = {
    primary:
      "bg-[var(--solar-lime)] text-[#03150d] shadow-[0_6px_20px_rgba(0,100,50,0.12)] hover:bg-[#9af4bf] hover:shadow-[0_8px_24px_rgba(0,100,50,0.16)]",
    secondary:
      "border border-white/20 bg-white/10 text-white backdrop-blur-xl hover:border-white/40 hover:bg-white/18 shadow-[0_8px_30px_rgba(0,0,0,0.12)]",
    dark:
      "border border-white/12 bg-[var(--surface)] text-white hover:bg-[var(--ink-900)] hover:border-white/24 shadow-[0_12px_40px_rgba(3,21,13,0.35)]",
    ghost:
      "border border-[var(--line)] bg-white text-[var(--ink-950)] hover:border-[var(--brand-green)] hover:bg-[var(--mist)] dark:bg-[var(--shell)] dark:text-white",
  };

  const iconVariants = {
    primary: "bg-black/10 text-[#03150d] group-hover:bg-[#03150d] group-hover:text-white",
    secondary: "bg-white/15 text-white group-hover:bg-white group-hover:text-[var(--ink-950)]",
    dark: "bg-white/12 text-white group-hover:bg-[var(--solar-lime)] group-hover:text-[var(--ink-950)]",
    ghost: "bg-[var(--mist)] text-[var(--ink-950)] group-hover:bg-[var(--brand-green)] group-hover:text-white dark:bg-white/10 dark:text-white",
  };

  return (
    <Link href={href} className={`${base} ${variants[variant]} ${className}`}>
      <span className="whitespace-nowrap font-medium">{children}</span>
      {showIcon && (
        <span
          className={`grid size-7 shrink-0 place-items-center rounded-full transition-transform duration-200 group-hover:translate-x-px group-hover:-translate-y-px ${iconVariants[variant]}`}
        >
          <ArrowUpRight size={14} weight="bold" />
        </span>
      )}
    </Link>
  );
}

