import Image from "next/image";
import { ButtonLink } from "./ButtonLink";

export function PageHero({
  title,
  kicker,
  text,
  image = "/hero-2.jpg",
}: {
  title: string;
  kicker: string;
  text: string;
  image?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-[var(--surface)] px-4 pb-16 pt-32 text-white md:px-8 md:pb-24 md:pt-44">
      <div className="mx-auto grid max-w-7xl items-end gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="relative z-10">
          <p className="mb-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--solar-lime)] md:text-xs">
            <span className="h-px w-6 bg-[var(--solar-lime)]" aria-hidden="true" />
            {kicker}
          </p>
          <h1 className="max-w-[16ch] text-balance text-[clamp(2.4rem,5.5vw,4.75rem)] font-semibold leading-[1.0] tracking-[-0.045em]">
            {title}
          </h1>
          <p className="mt-6 max-w-[52ch] text-base leading-7 text-white/72 md:text-lg md:leading-8">{text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/contact-us#quote">Request quote</ButtonLink>
            <ButtonLink href="/services" variant="secondary">Explore services</ButtonLink>
          </div>
        </div>
        <div className="relative z-10">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] ring-1 ring-white/14 lg:aspect-[16/10]">
            <Image src={image} alt="Solar energy installation by Green Sunsure Energy" fill sizes="(min-width: 1024px) 42vw, 100vw" className="object-cover" />
          </div>
        </div>
      </div>
    </section>
  );
}
