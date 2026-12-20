"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { hasFinePointer, isLitePerf } from "@/lib/perf";

/**
 * Lenis smooth scrolling (lerp 0.05) with GSAP ScrollTrigger kept in sync.
 * Falls back to native scrolling for visitors who prefer reduced motion.
 */
export default function SmoothScroll() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    // Native scrolling is smoother and cheaper on touch screens and low-end devices.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || isLitePerf() || !hasFinePointer()) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.05,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.15,
    });

    const onScroll = () => ScrollTrigger.update();
    const onLock = (event: Event) => {
      const locked = (event as CustomEvent<boolean>).detail;
      if (locked) lenis.stop();
      else lenis.start();
    };

    lenis.on("scroll", onScroll);
    window.addEventListener("fitverse:lock-scroll", onLock);

    let frame = 0;
    const raf = (time: number) => {
      if (!document.hidden) lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("fitverse:lock-scroll", onLock);
      lenis.off("scroll", onScroll);
      lenis.destroy();
    };
  }, []);

  return null;
}
