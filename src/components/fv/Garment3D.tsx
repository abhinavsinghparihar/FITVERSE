"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/perf";
import type { CategoryId } from "@/lib/universal/types";
import { cn } from "@/lib/utils";
import { GarmentSilhouette } from "./ui";

/**
 * A volumetric garment built from stacked SVG slices in real CSS 3D space
 * (preserve-3d + translateZ). It spins on its own and can be dragged with a
 * mouse or a finger. No WebGL or extra library needed.
 */
export function Garment3D({ category, color, className, layers = 11 }: { category: CategoryId | "shoe"; color: string; className?: string; layers?: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    const inner = body.current;
    if (!el || !inner) return;
    const still = prefersReducedMotion();
    let ry = still ? -24 : 0;
    let rx = -8;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let velocity = 0;
    let frame = 0;

    const paint = () => {
      inner.style.transform = `rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
    };
    const tick = () => {
      if (!dragging) {
        velocity *= 0.95;
        ry += still ? 0 : 0.45 + velocity;
        rx += (-8 - rx) * 0.04;
      }
      paint();
      frame = requestAnimationFrame(tick);
    };
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture?.(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      ry += dx * 0.7;
      rx = Math.max(-35, Math.min(25, rx - dy * 0.35));
      velocity = dx * 0.08;
    };
    const up = () => {
      dragging = false;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, []);

  const slices = Array.from({ length: layers }, (_, i) => i);
  const mid = (layers - 1) / 2;

  return (
    <div ref={stage} className={cn("relative aspect-square w-full cursor-grab touch-pan-y select-none active:cursor-grabbing [perspective:900px]", className)} aria-label="3D garment preview. Drag to rotate.">
      <div className="pointer-events-none absolute inset-x-[18%] bottom-[6%] h-[10%] rounded-full bg-black/15 blur-xl" aria-hidden="true" />
      <div ref={body} className="absolute inset-0 [transform-style:preserve-3d]">
        {slices.map((i) => {
          const edge = i === 0 || i === layers - 1;
          return (
            <div key={i} className="absolute inset-0" style={{ transform: `translateZ(${((i - mid) * 3.4).toFixed(1)}px)`, filter: edge ? undefined : `brightness(${0.78 + (i / layers) * 0.2})` }}>
              <GarmentSilhouette category={category} color={color} stroke={edge ? undefined : "rgba(0,0,0,0.08)"} className="h-full w-full p-[8%]" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
