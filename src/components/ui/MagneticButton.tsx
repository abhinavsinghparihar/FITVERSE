"use client";

import { useEffect, useRef, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import Link from "next/link";
import gsap from "gsap";
import { cn } from "@/lib/utils";
import { hasFinePointer, isLitePerf } from "@/lib/perf";

interface MagneticButtonProps {
  href: string;
  children: ReactNode;
  className?: string;
  strength?: number;
  onClick?: () => void;
}

/**
 * CTA that leans toward the cursor, then settles back with an elastic snap.
 */
export function MagneticButton({ href, children, className, strength = 0.24, onClick }: MagneticButtonProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || isLitePerf() || !hasFinePointer()) return;

    const onMove = (event: MouseEvent) => {
      const rect = wrap.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const maxX = 20;
      const maxY = 14;
      gsap.to(inner, {
        x: Math.max(-maxX, Math.min(maxX, dx * strength)),
        y: Math.max(-maxY, Math.min(maxY, dy * strength)),
        duration: 0.6,
        ease: "power4.out",
        overwrite: "auto",
      });
    };

    const onLeave = () => {
      gsap.to(inner, {
        x: 0,
        y: 0,
        duration: 0.95,
        ease: "elastic.out(1, 0.35)",
        overwrite: "auto",
      });
    };

    wrap.addEventListener("mousemove", onMove);
    wrap.addEventListener("mouseleave", onLeave);
    return () => {
      wrap.removeEventListener("mousemove", onMove);
      wrap.removeEventListener("mouseleave", onLeave);
      gsap.killTweensOf(inner);
    };
  }, [strength]);

  const handleClick = (_event: ReactMouseEvent<HTMLAnchorElement>) => {
    onClick?.();
  };

  return (
    <div ref={wrapRef} className="-m-3 inline-flex p-3">
      <Link ref={innerRef} href={href} onClick={handleClick} className={cn("will-change-transform", className)}>
        {children}
      </Link>
    </div>
  );
}
