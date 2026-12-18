import type { ReactNode } from "react";

export function SectionHeading({
  eyebrow,
  title,
  children,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  align?: "left" | "center";
}) {
  return (
    <div className={`mx-auto section-heading max-w-7xl ${align === "center" ? "text-center" : ""}`}>
      {eyebrow ? (
        <p className="section-eyebrow">
          {eyebrow}
        </p>
      ) : null}
      <div className={`grid gap-5 ${children ? "lg:grid-cols-[1.1fr_0.75fr] lg:items-end lg:gap-12" : ""}`}>
        <h2 className="max-w-[22ch] text-balance text-[clamp(1.9rem,4.2vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[var(--ink-950)]">
          {title}
        </h2>
        {children ? (
          <div className="max-w-[52ch] text-[15px] leading-7 text-[var(--ink-600)] md:text-base">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}
