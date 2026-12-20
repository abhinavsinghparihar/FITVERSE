"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Snowflake } from "lucide-react";
import { prefersReducedMotion } from "@/lib/perf";
import { cn } from "@/lib/utils";

/**
 * Winter snow. Flakes fall over the whole page and settle on the top edge of
 * headings and buttons, building small drifts. Move a mouse or drag a finger
 * near a drift and it is swept away in a puff of snow, a little like a game.
 *
 * - Pure canvas, no library. The canvas ignores pointer events.
 * - On by default from November to February; the toggle remembers your choice.
 * - Disabled automatically for visitors who prefer reduced motion.
 */

const SELECTOR = "h1, h2, .btn-primary, .btn-secondary, .btn-accent, .btn-ghost, [data-snow]";
const BIN = 5;
const STORE_KEY = "fitverse:snow";

interface Seg {
  el: Element;
  idx: number;
  left: number;
  right: number;
  top: number;
  height: number;
  cap: number;
}
interface Flake { x: number; y: number; r: number; vy: number; vx: number; ph: number }
interface Puff { x: number; y: number; vx: number; vy: number; life: number; r: number }

function seasonDefault(): boolean {
  const m = new Date().getMonth();
  return m === 10 || m === 11 || m === 0 || m === 1;
}

export function SnowFall() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [allowed, setAllowed] = useState(true);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setAllowed(false);
      setEnabled(false);
      return;
    }
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(STORE_KEY);
    } catch {
      stored = null;
    }
    setEnabled(stored === "on" ? true : stored === "off" ? false : seasonDefault());
  }, []);

  const toggle = useCallback(() => {
    setEnabled((cur) => {
      const next = !cur;
      try {
        window.localStorage.setItem(STORE_KEY, next ? "on" : "off");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const cv = canvas.current;
    if (!enabled || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      cv.width = Math.floor(vw * dpr);
      cv.height = Math.floor(vh * dpr);
      cv.style.width = `${vw}px`;
      cv.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = Math.max(50, Math.min(130, Math.round(vw / 11)));
    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random() * vw,
      y: Math.random() * vh,
      r: 1 + Math.random() * 2.4,
      vy: 0.5 + Math.random() * 1.1,
      vx: 0,
      ph: Math.random() * Math.PI * 2,
    }));
    const puffs: Puff[] = [];
    const piles = new WeakMap<Element, Float32Array[]>();
    let segs: Seg[] = [];
    const pointer = { x: -999, y: -999, active: false };
    let frame = 0;
    let tick = 0;
    let last = 0;

    const pileFor = (seg: Seg): Float32Array => {
      const bins = Math.max(2, Math.ceil((seg.right - seg.left) / BIN));
      let lines = piles.get(seg.el);
      if (!lines) {
        lines = [];
        piles.set(seg.el, lines);
      }
      const cur = lines[seg.idx];
      if (!cur || Math.abs(cur.length - bins) > 2) lines[seg.idx] = new Float32Array(bins);
      return lines[seg.idx];
    };

    const collect = () => {
      const out: Seg[] = [];
      document.querySelectorAll(SELECTOR).forEach((el) => {
        if (el.closest("[data-snow-skip]")) return;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -30 || rect.top > vh + 30 || rect.width < 24 || rect.height < 10) return;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || Number(cs.opacity) < 0.5) return;
        const heading = el.tagName === "H1" || el.tagName === "H2";
        if (heading) {
          const lines: Array<{ left: number; right: number; top: number; bottom: number }> = [];
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let node = walker.nextNode();
          while (node) {
            if ((node.textContent ?? "").trim().length > 0) {
              const range = document.createRange();
              range.selectNodeContents(node);
              for (const r of Array.from(range.getClientRects())) {
                if (r.width < 14 || r.height < 10) continue;
                const hit = lines.find((l) => Math.abs(l.top - r.top) < 6 && r.left <= l.right + 40 && r.right >= l.left - 40);
                if (hit) {
                  hit.left = Math.min(hit.left, r.left);
                  hit.right = Math.max(hit.right, r.right);
                } else lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
              }
            }
            node = walker.nextNode();
          }
          lines.slice(0, 6).forEach((l, idx) => {
            if (l.bottom < -30 || l.top > vh + 30) return;
            out.push({ el, idx, left: l.left + 4, right: l.right - 4, top: l.top + 10, height: l.bottom - l.top, cap: 9 });
          });
        } else {
          out.push({ el, idx: 0, left: rect.left + 6, right: rect.right - 6, top: rect.top, height: rect.height, cap: 7 });
        }
      });
      segs = out;
    };

    const burst = (x: number, y: number, amount: number) => {
      const n = Math.min(8, Math.ceil(amount));
      for (let i = 0; i < n; i += 1) {
        puffs.push({ x, y, vx: (Math.random() - 0.5) * 4.5, vy: -1 - Math.random() * 3, life: 1, r: 1 + Math.random() * 2 });
      }
      if (puffs.length > 260) puffs.splice(0, puffs.length - 260);
    };

    const step = (time: number) => {
      frame = requestAnimationFrame(step);
      if (document.hidden) return;
      if (time - last < 14) return; // cap near 60fps on high-refresh displays
      last = time;
      tick += 1;
      if (tick % 3 === 1) collect();

      // sweep drifts near the pointer or finger
      if (pointer.active) {
        const R = 64;
        for (const seg of segs) {
          if (pointer.y < seg.top - 56 || pointer.y > seg.top + seg.height + 8) continue;
          if (pointer.x < seg.left - R || pointer.x > seg.right + R) continue;
          const arr = pileFor(seg);
          let removed = 0;
          for (let i = 0; i < arr.length; i += 1) {
            const cx = seg.left + i * BIN + BIN / 2;
            if (Math.abs(cx - pointer.x) < R && arr[i] > 0) {
              removed += arr[i];
              arr[i] = 0;
              if (Math.random() < 0.35) burst(cx, seg.top - 2, 1);
            }
          }
          if (removed > 0) burst(pointer.x, seg.top - 4, removed / 3);
        }
      }

      for (const f of flakes) {
        const prevY = f.y;
        f.ph += 0.02;
        f.vx *= 0.94;
        f.x += Math.sin(f.ph) * 0.35 + f.vx;
        f.y += f.vy;
        if (pointer.active) {
          const dx = f.x - pointer.x;
          const dy = f.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 3600 && d2 > 1) {
            const d = Math.sqrt(d2);
            f.vx += (dx / d) * 1.2;
            f.y += (dy / d) * 0.8;
          }
        }
        let landed = false;
        for (const seg of segs) {
          if (f.x < seg.left || f.x > seg.right) continue;
          const arr = pileFor(seg);
          const i = Math.min(arr.length - 1, Math.max(0, Math.floor((f.x - seg.left) / BIN)));
          const surface = seg.top - arr[i];
          if (prevY <= surface && f.y >= surface) {
            if (arr[i] < seg.cap) {
              arr[i] = Math.min(seg.cap, arr[i] + 0.55);
              if (i > 0) arr[i - 1] = Math.min(seg.cap * 0.85, arr[i - 1] + 0.22);
              if (i < arr.length - 1) arr[i + 1] = Math.min(seg.cap * 0.85, arr[i + 1] + 0.22);
            }
            landed = true;
            break;
          }
        }
        if (landed || f.y > vh + 8 || f.x < -10 || f.x > vw + 10) {
          f.y = -8 - Math.random() * 40;
          f.x = Math.random() * vw;
          f.vx = 0;
        }
      }

      for (let i = puffs.length - 1; i >= 0; i -= 1) {
        const p = puffs[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.98;
        p.life -= 0.022;
        if (p.life <= 0) puffs.splice(i, 1);
      }

      // draw
      ctx.clearRect(0, 0, vw, vh);
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = "rgba(120,140,175,0.55)";
      ctx.fillStyle = "#ffffff";
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      for (const p of puffs) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      ctx.shadowColor = "rgba(70,90,130,0.25)";
      ctx.shadowBlur = 3;
      ctx.fillStyle = "#ffffff";
      for (const seg of segs) {
        const arr = pileFor(seg);
        let i = 0;
        while (i < arr.length) {
          if (arr[i] < 0.6) {
            i += 1;
            continue;
          }
          let j = i;
          while (j < arr.length && arr[j] >= 0.6) j += 1;
          if (j - i >= 2) {
            const x0 = seg.left + i * BIN;
            const x1 = seg.left + j * BIN;
            ctx.beginPath();
            ctx.moveTo(x0, seg.top + 1);
            for (let k = i; k < j; k += 1) {
              const edge = Math.min(1, (k - i + 1) / 2, (j - k) / 2);
              ctx.lineTo(seg.left + k * BIN + BIN / 2, seg.top - arr[k] * (0.55 + 0.45 * edge));
            }
            ctx.lineTo(x1, seg.top + 1);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            for (let k = i; k < j; k += 1) {
              const edge = Math.min(1, (k - i + 1) / 2, (j - k) / 2);
              const x = seg.left + k * BIN + BIN / 2;
              const y = seg.top - arr[k] * (0.55 + 0.45 * edge);
              if (k === i) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          i = j;
        }
      }
      ctx.shadowBlur = 0;
    };

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    let touchTimer = 0;
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      window.clearTimeout(touchTimer);
      touchTimer = window.setTimeout(() => (pointer.active = false), 350);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(touchTimer);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("mouseleave", onLeave);
      ctx.clearRect(0, 0, vw, vh);
    };
  }, [enabled]);

  if (enabled === null || !allowed) return null;
  return (
    <>
      {enabled ? <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[65]" /> : null}
      <button
        type="button"
        data-snow-skip
        onClick={toggle}
        aria-pressed={enabled}
        aria-label={enabled ? "Turn snow off" : "Turn snow on"}
        className={cn("fixed bottom-3 left-3 z-[66] inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white/90 px-3.5 text-xs font-semibold shadow-sm backdrop-blur transition-colors hover:bg-white", enabled ? "text-accent" : "text-muted")}
      >
        <Snowflake size={15} /> {enabled ? "Snow on" : "Snow off"}
      </button>
    </>
  );
}
