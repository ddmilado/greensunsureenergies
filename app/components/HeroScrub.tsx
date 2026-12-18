"use client";

/**
 * Picture hero with a scroll effect (scrollcraft pattern, still-image form).
 *
 * One calm photograph — rooftop panels under a wide sunset sky (Pexels
 * 35417742) — and almost no words. The section pins for ~2.8 viewports:
 * the image slowly pulls back (scale 1.14 -> 1.02) while the headline
 * lifts away into open sky, leaving a beat of pure image, then a single
 * line and two buttons resolve at the foot of the frame. Reduced-motion
 * and no-JS visitors get the composed still with everything visible.
 */
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "./ButtonLink";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (p: number, a: number, b: number) => {
  const t = clamp01((p - a) / (b - a));
  return t * t * (3 - 2 * t); // smoothstep
};

export function HeroScrub() {
  const sectionRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  const [scrolling, setScrolling] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setScrolling(true);
  }, []);

  useEffect(() => {
    if (!scrolling) return;
    let raf = 0;
    let current = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const section = sectionRef.current;
      if (!section) return;

      const rect = section.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const targetP = total > 0 ? clamp01(-rect.top / total) : 0;
      current += (targetP - current) * 0.1;
      if (Math.abs(targetP - current) < 0.0005) current = targetP;
      progressRef.current = current;
      const p = current;

      // The picture pulls back and drifts down a touch as you travel.
      if (mediaRef.current) {
        mediaRef.current.style.transform = `scale(${1.14 - p * 0.12}) translateY(${p * 2.5}%)`;
      }

      // Headline lifts into the sky and is gone by mid-scroll.
      const i = ramp(p, 0.06, 0.4);
      if (introRef.current) {
        introRef.current.style.opacity = String(1 - i);
        introRef.current.style.transform = `translateY(${i * -72}px)`;
      }

      // One line and two buttons resolve at the foot of the frame.
      const e = ramp(p, 0.66, 0.88);
      if (endRef.current) {
        endRef.current.style.opacity = String(e);
        endRef.current.style.transform = `translateY(${(1 - e) * 22}px)`;
        endRef.current.inert = e < 0.98;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scrolling]);

  return (
    <section
      ref={sectionRef}
      aria-label="Green Sunsure Energy — reliable solar power in Nigeria"
      className={`relative bg-[var(--surface)] text-white ${
        scrolling ? "h-[280dvh]" : "h-[100dvh] min-h-[640px]"
      }`}
    >
      <div className="sticky top-0 h-[100dvh] overflow-hidden">
        <div ref={mediaRef} className="absolute inset-0 will-change-transform">
          <Image
            src="/assets/hero-home.jpg"
            alt="Rooftop solar panels under a wide sunset sky"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[50%_72%]"
          />
        </div>

        {/* Local scrim only at the foot, where the closing line sits */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[rgba(3,21,13,0.55)] to-transparent" />

        {/* Cue 1: the headline, set in the open sky */}
        <div
          ref={introRef}
          className={`absolute inset-0 flex flex-col px-4 will-change-transform ${
            scrolling
              ? "items-center justify-center text-center"
              : "items-start justify-start pt-[24dvh] text-left md:px-10"
          }`}
        >
          <h1
            className={`text-balance font-semibold leading-[1.02] tracking-[-0.045em] text-[#12291c] ${
              scrolling
                ? "max-w-5xl text-[clamp(2.75rem,8vw,6.25rem)]"
                : "max-w-3xl text-[clamp(2.5rem,6vw,4.5rem)]"
            }`}
          >
            Reliable solar power.
            <br />
            <span className="text-[#0a5c34]">Zero generator stress.</span>
          </h1>
        </div>

        {/* Cue 2: one line, two buttons. Visible immediately when static. */}
        <div
          ref={endRef}
          className="absolute inset-x-0 bottom-0 px-4 pb-10 will-change-transform md:px-10 md:pb-12"
          style={scrolling ? { opacity: 0 } : undefined}
        >
          <div className="mx-auto w-full max-w-6xl">
            <p className="max-w-md text-balance text-lg font-medium leading-relaxed text-white md:text-xl">
              Solar installations &amp; battery backup, nationwide.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonLink href="/solar-calculator" variant="primary">
                Instant Solar Calculator
              </ButtonLink>
              <ButtonLink href="/financing#apply" variant="secondary">
                Pay small small
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
