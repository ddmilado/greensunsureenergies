"use client";

import { useEffect, useRef, useState } from "react";

export function HeroVideo() {
  const forwardRef = useRef<HTMLVideoElement>(null);
  const reverseRef = useRef<HTMLVideoElement>(null);
  const [playingReverse, setPlayingReverse] = useState(false);
  const [reverseLoaded, setReverseLoaded] = useState(false);

  useEffect(() => {
    const forward = forwardRef.current;
    const reverse = reverseRef.current;
    if (!forward || !reverse) return;

    forward.muted = true;
    reverse.muted = true;

    const playForward = () => {
      reverse.pause();
      reverse.currentTime = 0;
      forward.currentTime = 0;
      forward.play().catch(() => {});
    };

    const playReverse = () => {
      forward.pause();
      forward.currentTime = 0;
      // The reverse clip doubles the hero download, so fetch it only when the
      // first pass actually finishes.
      reverse.currentTime = 0;
      setReverseLoaded(true);
      setPlayingReverse(true);
    };

    const onForwardEnded = () => playReverse();
    const onReverseEnded = () => {
      setPlayingReverse(false);
      playForward();
    };

    forward.addEventListener("ended", onForwardEnded);
    reverse.addEventListener("ended", onReverseEnded);

    forward.play().catch(() => {});

    return () => {
      forward.removeEventListener("ended", onForwardEnded);
      reverse.removeEventListener("ended", onReverseEnded);
    };
  }, []);

  useEffect(() => {
    if (!reverseLoaded) return;
    const reverse = reverseRef.current;
    if (!reverse) return;
    reverse.load();
    reverse.play().catch(() => {});
  }, [reverseLoaded]);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      <video
        ref={forwardRef}
        src="/hero.mp4"
        poster="/hero-2.jpg"
        muted
        playsInline
        autoPlay
        preload="auto"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
          playingReverse ? "opacity-0" : "opacity-100"
        }`}
      />
      <video
        ref={reverseRef}
        src={reverseLoaded ? "/hero-reverse.mp4" : undefined}
        poster="/hero-2.jpg"
        muted
        playsInline
        preload="none"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
          playingReverse ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}



