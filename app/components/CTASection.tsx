import { site } from "../data/site";
import { ButtonLink } from "./ButtonLink";
import { Reveal } from "./Reveal";

export function CTASection() {
  return (
    <section className="px-4 py-20 md:px-8 md:py-28">
      <Reveal className="mx-auto max-w-7xl">
        <div className="border-t-2 border-[var(--ink-950)] pt-10 dark:border-white/80 md:pt-14">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_auto] lg:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--brand-green-dark)] dark:text-[var(--solar-lime)]">
                Green Sunsure Energy
              </p>
              <h2 className="mt-4 max-w-[18ch] text-balance text-[clamp(2rem,4.5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-[var(--ink-950)]">
                Stop burning money on generator diesel.
              </h2>
              <p className="mt-5 max-w-[56ch] text-base leading-7 text-[var(--ink-600)] md:text-lg">
                Calculate your load in 60 seconds, apply for financing, or talk to our engineers in Warri.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/solar-calculator" variant="dark">
                Instant load calculator
              </ButtonLink>
              <ButtonLink href="/financing#apply" variant="primary">
                Apply for financing
              </ButtonLink>
              <ButtonLink href={site.phoneHref} variant="ghost">
                Call {site.phone}
              </ButtonLink>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
