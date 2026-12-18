"use client";

/**
 * Scroll-scrubbed hero (scrollcraft pattern, ported to React).
 *
 * The wheel is the timeline: the pinned section is ~3.2 viewports tall and
 * scroll progress drives video.currentTime (lerped, so seeking glides
 * instead of jumping). The clip is served from a dense-GOP encode
 * (public/assets/hero-scrub*.mp4), which is what makes frame-accurate
 * seeking responsive. Choreography, in order:
 *   1. Giant headline over the opening frame.
 *   2. It dissolves as the drone pushes in; a mid-film statement appears.
 *   3. The offer (copy, CTAs, proof row) resolves at the bottom and the
 *      section releases into the page.
 * Reduced-motion and no-JS visitors get the static poster hero with the
 * offer already visible. No scroll cue, no counter: the film is the cue.
 */
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "./ButtonLink";
import { site } from "../data/site";

const DESKTOP_SRC = "/assets/hero-scrub.mp4";
const MOBILE_SRC = "/assets/hero-scrub-mobile.mp4";
const POSTER = "/assets/hero-scrub-poster.jpg";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (p: number, a: number, b: number) => {
  const t = clamp01((p - a) / (b - a));
  return t * t * (3 - 2 * t); // smoothstep
};

export function HeroScrub() {
  const sectionRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const midRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  const [scrubbing, setScrubbing] = useState(false);
  const [src, setSrc] = useState(DESKTOP_SRC);

  // Enable scrubbing unless the visitor prefers reduced motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mq = window.matchMedia("(max-width: 767px)");
    const pick = () => setSrc(mq.matches ? MOBILE_SRC : DESKTOP_SRC);
    pick();
    mq.addEventListener("change", pick);
    setScrubbing(true);
    return () => mq.removeEventListener("change", pick);
  }, []);

  // On source swap (breakpoint change), restore the same film position.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !scrubbing) return;
    const onMeta = () => {
      const p = clamp01((progressRef.current - 0.06) / 0.84);
      try {
        v.currentTime = Math.max(0.01, p * (v.duration || 1) * 0.99);
      } catch {}
    };
    v.addEventListener("loadedmetadata", onMeta);
    return () => v.removeEventListener("loadedmetadata", onMeta);
  }, [scrubbing, src]);

  useEffect(() => {
    if (!scrubbing) return;
    let raf = 0;
    let current = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const section = sectionRef.current;
      const video = videoRef.current;
      if (!section) return;

      const rect = section.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const targetP = total > 0 ? clamp01(-rect.top / total) : 0;
      // The lerp is the mechanism: wheel jitter in, glide out.
      current += (targetP - current) * 0.12;
      if (Math.abs(targetP - current) < 0.0005) current = targetP;
      progressRef.current = current;
      const p = current;

      // Clip time mapping with a short dwell on the opening frame.
      if (video && video.readyState >= 2 && video.duration && !video.seeking) {
        const clipP = clamp01((p - 0.06) / 0.84);
        const desired = Math.max(0.01, clipP * video.duration * 0.99);
        if (Math.abs(desired - video.currentTime) > 0.03) {
          try {
            video.currentTime = desired;
          } catch {}
        }
      }

      // Slow push-in across the whole act. The current film is a locked-off
      // installers shot, so the push-in carries the dolly motion.
      if (mediaRef.current) {
        mediaRef.current.style.transform = `scale(${1.02 + p * 0.17})`;
      }

      // Cue 1: headline dissolves as the flight begins.
      const i = ramp(p, 0.04, 0.3);
      if (introRef.current) {
        introRef.current.style.opacity = String(1 - i);
        introRef.current.style.transform = `translateY(${i * -56}px) scale(${1 - i * 0.04})`;
      }

      // Cue 2: mid-film statement, in then out.
      const mIn = ramp(p, 0.34, 0.5);
      const mOut = ramp(p, 0.64, 0.78);
      const m = mIn * (1 - mOut);
      if (midRef.current) {
        midRef.current.style.opacity = String(m);
        midRef.current.style.transform = `translateY(${(1 - mIn) * 28 - mOut * 28}px)`;
      }

      // Cue 3: the offer resolves and holds.
      const e = ramp(p, 0.74, 0.94);
      if (endRef.current) {
        endRef.current.style.opacity = String(e);
        endRef.current.style.transform = `translateY(${(1 - e) * 26}px)`;
        endRef.current.inert = e < 0.98;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scrubbing]);

  return (
    <section
      ref={sectionRef}
      aria-label="Green Sunsure Energy — reliable solar power in Nigeria"
      className={`relative bg-[var(--surface)] text-white ${
        scrubbing ? "h-[320dvh]" : "h-[100dvh] min-h-[640px]"
      }`}
    >
      <div className="sticky top-0 h-[100dvh] overflow-hidden">
        <div ref={mediaRef} className="absolute inset-0 will-change-transform">
          {scrubbing ? (
            <video
              ref={videoRef}
              key={src}
              src={src}
              poster={POSTER}
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              aria-hidden="true"
              className="h-full w-full object-cover"
            />
          ) : (
            <Image
              src={POSTER}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          )}
        </div>

        {/* Scrims only where text sits */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(3,21,13,0.82)] via-transparent to-[rgba(3,21,13,0.45)]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[rgba(3,21,13,0.55)] via-transparent to-transparent" />

        {/* Cue 1: the headline (the page's h1) */}
        <div
          ref={introRef}
          className={`absolute inset-0 flex flex-col px-4 will-change-transform ${
            scrubbing
              ? "items-center justify-center text-center"
              : "items-start justify-start pt-[20dvh] text-left md:px-10"
          }`}
        >
          <p className="mb-5 font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-emerald-300">
            Green Sunsure Energy · Warri · Nationwide
          </p>
          <h1
            className={`text-balance font-semibold leading-[0.98] tracking-[-0.045em] ${
              scrubbing ? "max-w-5xl text-[clamp(2.75rem,8vw,6.5rem)]" : "max-w-3xl text-[clamp(2.5rem,6vw,4.5rem)]"
            }`}
          >
            Reliable solar power.
            <br />
            <span className="text-emerald-300">Zero generator stress.</span>
          </h1>
        </div>

        {/* Cue 2: mid-film statement */}
        {scrubbing && (
          <div
            ref={midRef}
            aria-hidden="true"
            className="absolute inset-x-0 bottom-[16dvh] px-4 opacity-0 will-change-transform md:px-10"
          >
            <p className="mx-auto max-w-3xl text-balance text-center text-[clamp(1.5rem,3.4vw,2.75rem)] font-medium leading-[1.12] tracking-[-0.03em]">
              Panels over rooftops. Power without the noise, fumes, or fuel queue.
            </p>
          </div>
        )}

        {/* Cue 3: the offer. Visible immediately for static/reduced motion. */}
        <div
          ref={endRef}
          className="absolute inset-x-0 bottom-0 px-4 pb-10 pt-24 will-change-transform md:px-10 md:pb-12"
          style={scrubbing ? { opacity: 0 } : undefined}
        >
          <div className="mx-auto w-full max-w-6xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-950/70 px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-emerald-300 backdrop-blur-md">
              <span className="size-1.5 rounded-full bg-emerald-300 animate-pulse" aria-hidden="true" />
              Financing available — pay small small, 12–36 months
            </p>
            <p className="max-w-xl text-balance text-lg font-medium leading-relaxed text-white/92 md:text-xl">
              Professional solar installations, battery backup, and 24/7 maintenance for homes and
              businesses across Nigeria. Pay upfront, or pay small small in monthly installments.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <ButtonLink href="/solar-calculator" variant="primary">
                Instant Solar Calculator
              </ButtonLink>
              <ButtonLink href={site.phoneHref} variant="secondary">
                Call {site.phone}
              </ButtonLink>
              <ButtonLink href="/financing#apply" variant="secondary">
                Apply for financing
              </ButtonLink>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-7 gap-y-2 border-t border-white/25 pt-5 text-[13px] text-white/85">
              <span className="inline-flex items-center gap-2">
                <CheckCircle size={17} className="text-emerald-300" /> Designed around your needs
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle size={17} className="text-emerald-300" /> Professional installation
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle size={17} className="text-emerald-300" /> Financing up to 36 months
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle size={17} className="text-emerald-300" /> Local aftercare
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
