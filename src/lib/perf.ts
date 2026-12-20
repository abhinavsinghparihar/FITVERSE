/**
 * Performance tier. `layout.tsx` sets <html data-perf="lite|full"> before first
 * paint using the inline script below. "lite" is chosen only for Save-Data, slow (2G)
 * connections or reduced-motion preferences, so ordinary laptops and phones keep the 3D effects.
 */
export const PERF_DETECT_SCRIPT = `(function(){try{var d=document.documentElement,n=navigator,c=n.connection||{};var lite=c.saveData===true||/(^|-)2g$/.test(c.effectiveType||"")||window.matchMedia("(prefers-reduced-motion: reduce)").matches;d.setAttribute("data-perf",lite?"lite":"full");}catch(e){document.documentElement.setAttribute("data-perf","lite");}})();`;

export function isLitePerf(): boolean {
  if (typeof document === "undefined") return true;
  return document.documentElement.getAttribute("data-perf") === "lite";
}

export function hasFinePointer(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
