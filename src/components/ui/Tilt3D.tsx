"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { isLitePerf, prefersReducedMotion } from "@/lib/perf";
import { cn } from "@/lib/utils";

interface Tilt3DProps {
  children: ReactNode;
  className?: string;
  /** Maximum rotation in degrees. */
  max?: number;
}

/**
 * Lightweight 3D depth: one CSS transform, updated at most once per frame,
 * only on devices with a real mouse and only when the device is not in lite mode.
 * No WebGL, no canvas, no extra libraries.
 */
export function Tilt3D({ children, className, max = 8 }: Tilt3DProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || isLitePerf() || prefersReducedMotion()) return;

    let frame = 0;
    let rx = 0;
    let ry = 0;

    const apply = () => {
      frame = 0;
      el.style.transform = `perspective(1400px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onEnter = () => {
      el.style.transition = "transform 120ms linear";
    };
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      ry = px * max * 2;
      rx = -py * max * 2;
      schedule();
    };
    const onLeave = () => {
      rx = 0;
      ry = 0;
      el.style.transition = "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)";
      schedule();
    };

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.style.transform = "";
    };
  }, [max]);

  return (
    <div ref={ref} className={cn("will-change-transform [transform-style:preserve-3d]", className)}>
      {children}
    </div>
  );
}
