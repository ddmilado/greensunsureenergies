import { processSteps } from "../data/site";
import { Reveal } from "./Reveal";

export function ProcessStack() {
  return (
    <div className="mx-auto grid max-w-7xl gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-4">
      {processSteps.map((step, index) => (
        <Reveal key={step.title} delay={index * 0.06} as="article">
          <div data-float-card className="border-t-2 border-[var(--ink-950)] pt-6 dark:border-white/80">
            <span className="tnum font-mono text-[13px] font-semibold tracking-[0.08em] text-[var(--brand-green-dark)] dark:text-[var(--solar-lime)]">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-4 text-xl font-semibold tracking-[-0.03em] text-[var(--ink-950)]">{step.title}</h3>
            <p className="mt-3 text-[15px] leading-6 text-[var(--ink-600)]">{step.text}</p>
          </div>
        </Reveal>
      ))}
    </div>
  );
}
