"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SplitType from "split-type";

interface ScrollRevealTextProps {
  text: string;
  className?: string;
}

/**
 * Editorial manifesto reveal. Words lift from warm grey to ink as the
 * section scrolls through the viewport, scrubbed by GSAP ScrollTrigger.
 */
export function ScrollRevealText({ text, className }: ScrollRevealTextProps) {
  const textRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const element = textRef.current;
    if (!element) return;
    gsap.registerPlugin(ScrollTrigger);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.style.color = "#0a0a0a";
      return;
    }

    const split = new SplitType(element, { types: "words" });
    const words = element.querySelectorAll<HTMLElement>(".word");
    const context = gsap.context(() => {
      gsap.fromTo(
        words,
        { color: "#c7c1b8" },
        {
          color: "#0a0a0a",
          stagger: 0.06,
          ease: "none",
          scrollTrigger: {
            trigger: element,
            start: "top 78%",
            end: "bottom 58%",
            scrub: 1,
          },
        },
      );
    }, element);

    return () => {
      context.revert();
      split.revert();
    };
  }, [text]);

  return (
    <p
      ref={textRef}
      aria-label={text}
      className={className ?? "text-[clamp(1.9rem,4.4vw,4.4rem)] font-medium leading-[1.08] tracking-[-0.045em] text-foreground"}
    >
      {text}
    </p>
  );
}
