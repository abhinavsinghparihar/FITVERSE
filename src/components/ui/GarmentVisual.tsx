import { useId } from "react";
import type { Category, FitPreference } from "@/lib/types";
import { cn } from "@/lib/utils";

interface GarmentVisualProps {
  category: Category;
  colorHex: string;
  colorName?: string;
  fitType?: FitPreference;
  className?: string;
  compact?: boolean;
}

function isLightColour(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

function fitScale(fitType: FitPreference | undefined): number {
  if (fitType === "slim") return 0.93;
  if (fitType === "relaxed") return 1;
  if (fitType === "oversized") return 1.055;
  return 1;
}

/**
 * Original vector garment artwork drawn in-house. These are intentionally
 * illustrations rather than photos: the demo does not pretend to have official
 * product photography. `imageKey` on each product is the future S3 object key.
 */
export function GarmentVisual({
  category,
  colorHex,
  colorName,
  fitType,
  className,
  compact = false,
}: GarmentVisualProps) {
  const rawId = useId();
  const gradientId = `garment-shade-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const light = isLightColour(colorHex);
  const seam = light ? "#0A0A0A" : "#FFFFFF";
  const seamOpacity = light ? 0.22 : 0.24;
  const shadeOpacity = light ? 0.1 : 0.28;
  const scaleX = fitScale(fitType);
  const garmentTransform = `translate(200 260) scale(${scaleX} 1) translate(-200 -260)`;

  return (
    <div
      className={cn(
        "relative isolate aspect-[4/5] w-full overflow-hidden rounded-[20px]",
        className,
      )}
      style={{
        background:
          "radial-gradient(120% 90% at 50% 12%, #fffefc 0%, #f0ede7 52%, #e4e0d8 100%)",
      }}
      role="img"
      aria-label={`${colorName ? `${colorName} ` : ""}${fitType ? `${fitType} fit ` : ""}${category.toLowerCase()} illustration`}
    >
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-30" />
      <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/70 blur-3xl" />
      <svg
        viewBox="0 0 400 500"
        className="absolute inset-0 h-full w-full transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.035]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={light ? 0.2 : 0.16} />
            <stop offset="46%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity={shadeOpacity} />
          </linearGradient>
        </defs>

        {!compact && (
          <ellipse cx="200" cy="462" rx="118" ry="14" fill="#0a0a0a" opacity="0.09" />
        )}

        <g transform={garmentTransform}>
          {category === "T-Shirts" && (
            <g>
              <path
                d="M150 86 L115 96 L52 128 L30 210 L92 230 L108 178 L108 438 Q200 456 292 438 L292 178 L308 230 L370 210 L348 128 L285 96 L250 86 Q200 126 150 86 Z"
                fill={colorHex}
              />
              <path
                d="M150 86 L115 96 L52 128 L30 210 L92 230 L108 178 L108 438 Q200 456 292 438 L292 178 L308 230 L370 210 L348 128 L285 96 L250 86 Q200 126 150 86 Z"
                fill={`url(#${gradientId})`}
              />
              <path
                d="M153 87 Q200 128 247 87 Q200 140 153 87 Z"
                fill="#000000"
                opacity={light ? 0.1 : 0.3}
              />
              <path
                d="M150 86 Q200 128 250 86"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M150 86 L200 104 L250 86"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.65}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M116 100 L106 175 M284 100 L294 175"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.7}
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <path
                d="M93 227 L100 204 M307 227 L300 204"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.55}
                strokeWidth="1.2"
              />
              <path
                d="M130 250 Q142 326 132 422 M270 250 Q258 326 268 422 M166 300 Q176 360 172 430 M238 306 Q230 368 232 432"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.45}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M108 432 Q200 448 292 432"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.7}
                strokeWidth="1.4"
              />
              <rect x="271" y="404" width="9" height="25" rx="2" fill="#4c3df5" transform="rotate(8 275 416)" />
            </g>
          )}

          {category === "Shirts" && (
            <g>
              <path
                d="M152 80 L112 94 L76 118 L42 374 L86 386 L112 196 L112 440 Q200 452 288 440 L288 196 L314 386 L358 374 L324 118 L288 94 L248 80 Q200 112 152 80 Z"
                fill={colorHex}
              />
              <path
                d="M152 80 L112 94 L76 118 L42 374 L86 386 L112 196 L112 440 Q200 452 288 440 L288 196 L314 386 L358 374 L324 118 L288 94 L248 80 Q200 112 152 80 Z"
                fill={`url(#${gradientId})`}
              />
              <path
                d="M152 80 L200 118 L248 80 L264 92 L224 114 L200 132 L176 114 L136 92 Z"
                fill={colorHex}
                stroke={seam}
                strokeOpacity={seamOpacity}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M164 74 L152 80 L180 108 L200 114 L178 92 Z M236 74 L248 80 L220 108 L200 114 L222 92 Z"
                fill="#ffffff"
                opacity={light ? 0.4 : 0.13}
                stroke={seam}
                strokeOpacity={seamOpacity}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M200 126 L200 441"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity}
                strokeWidth="1.4"
              />
              {[160, 204, 248, 292, 336, 380, 420].map((y) => (
                <circle key={y} cx="200" cy={y} r="3" fill={light ? "#0a0a0a" : "#ffffff"} opacity={light ? 0.34 : 0.45} />
              ))}
              <path
                d="M119 100 L104 190 M281 100 L296 190"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.7}
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <path
                d="M88 366 L86 386 M312 366 L314 386"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity}
                strokeWidth="1.2"
              />
              <path
                d="M142 222 L168 222 L168 266 L142 272 Z"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.55}
                strokeWidth="1.2"
              />
              <path
                d="M140 292 Q148 350 138 424 M260 292 Q252 350 262 424"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.4}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M112 434 Q200 446 288 434"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.6}
                strokeWidth="1.3"
              />
              <rect x="269" y="404" width="9" height="24" rx="2" fill="#4c3df5" transform="rotate(8 273 416)" />
            </g>
          )}

          {category === "Hoodies" && (
            <g>
              <path
                d="M126 80 Q88 44 72 96 Q58 132 86 160 L118 150 Z M274 80 Q312 44 328 96 Q342 132 314 160 L282 150 Z"
                fill={colorHex}
                opacity="0.92"
              />
              <path
                d="M148 88 Q128 42 200 36 Q272 42 252 88 Q200 128 148 88 Z"
                fill={colorHex}
              />
              <path
                d="M148 88 Q128 42 200 36 Q272 42 252 88 Q200 128 148 88 Z"
                fill="#000000"
                opacity={light ? 0.08 : 0.22}
              />
              <path
                d="M160 84 Q154 54 200 50 Q246 54 240 84 Q200 116 160 84 Z"
                fill="#000000"
                opacity={light ? 0.08 : 0.3}
              />
              <path
                d="M150 86 L100 104 Q66 118 54 148 L28 354 Q26 378 50 384 L90 394 L108 318 L108 426 Q200 446 292 426 L292 318 L310 394 L350 384 Q374 378 372 354 L346 148 Q334 118 300 104 L250 86 Q200 126 150 86 Z"
                fill={colorHex}
              />
              <path
                d="M150 86 L100 104 Q66 118 54 148 L28 354 Q26 378 50 384 L90 394 L108 318 L108 426 Q200 446 292 426 L292 318 L310 394 L350 384 Q374 378 372 354 L346 148 Q334 118 300 104 L250 86 Q200 126 150 86 Z"
                fill={`url(#${gradientId})`}
              />
              <path
                d="M150 86 Q200 128 250 86"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M176 112 Q172 152 180 188 M224 112 Q228 152 220 188"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.9}
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="180" cy="190" r="3.2" fill={seam} opacity={seamOpacity * 1.3} />
              <circle cx="220" cy="190" r="3.2" fill={seam} opacity={seamOpacity * 1.3} />
              <path
                d="M146 326 L254 326 L270 402 Q200 414 130 402 Z"
                fill="#000000"
                opacity={light ? 0.04 : 0.12}
                stroke={seam}
                strokeOpacity={seamOpacity * 0.75}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M116 104 L104 310 M284 104 L296 310"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.55}
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <path
                d="M84 392 L103 326 M316 392 L297 326"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.5}
                strokeWidth="1.2"
              />
              <path
                d="M108 412 Q200 429 292 412"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.8}
                strokeWidth="1.6"
              />
              <path
                d="M138 224 Q148 290 138 322 M262 224 Q252 290 262 322"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.4}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <rect x="273" y="392" width="9" height="24" rx="2" fill="#4c3df5" transform="rotate(8 277 404)" />
            </g>
          )}

          {category === "Jeans" && (
            <g>
              <path
                d="M108 86 L292 86 L308 146 L296 448 L224 448 L202 208 L178 448 L104 448 L92 146 Z"
                fill={colorHex}
              />
              <path
                d="M108 86 L292 86 L308 146 L296 448 L224 448 L202 208 L178 448 L104 448 L92 146 Z"
                fill={`url(#${gradientId})`}
              />
              <path
                d="M108 86 L292 86 L295 111 L105 111 Z"
                fill="#000000"
                opacity={light ? 0.06 : 0.2}
              />
              <path
                d="M105 111 L295 111 M109 88 L105 111 M291 88 L295 111"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity}
                strokeWidth="1.4"
              />
              {[126, 200, 274].map((x) => (
                <rect key={x} x={x - 4} y="86" width="8" height="25" rx="2" fill="none" stroke={seam} strokeOpacity={seamOpacity * 0.85} strokeWidth="1.4" />
              ))}
              <path
                d="M116 113 Q128 146 160 148 M284 113 Q272 146 240 148"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.8}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <circle cx="160" cy="148" r="2.4" fill={seam} opacity={seamOpacity * 1.2} />
              <circle cx="240" cy="148" r="2.4" fill={seam} opacity={seamOpacity * 1.2} />
              <path
                d="M202 111 L202 178 Q202 195 208 204 M226 112 Q240 148 230 186"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.85}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M128 186 Q146 252 134 436 M272 186 Q254 252 268 436"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.45}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M178 286 L180 450 M224 286 L222 450"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.6}
                strokeWidth="1.2"
                strokeDasharray="4 5"
              />
              <path
                d="M104 438 L178 438 M224 438 L296 438"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.6}
                strokeWidth="1.3"
              />
              <rect x="274" y="398" width="9" height="24" rx="2" fill="#4c3df5" transform="rotate(8 278 410)" />
            </g>
          )}

          {category === "Trousers" && (
            <g>
              <path
                d="M112 86 L288 86 L306 440 L224 440 L200 200 L176 440 L94 440 Z"
                fill={colorHex}
              />
              <path
                d="M112 86 L288 86 L306 440 L224 440 L200 200 L176 440 L94 440 Z"
                fill={`url(#${gradientId})`}
              />
              <path
                d="M112 86 L288 86 L292 112 L108 112 Z"
                fill="#000000"
                opacity={light ? 0.05 : 0.18}
              />
              <path
                d="M108 112 L292 112 M113 88 L108 112 M287 88 L292 112"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity}
                strokeWidth="1.4"
              />
              {[132, 200, 268].map((x) => (
                <rect key={x} x={x - 4} y="86" width="8" height="26" rx="2" fill="none" stroke={seam} strokeOpacity={seamOpacity * 0.85} strokeWidth="1.4" />
              ))}
              <path
                d="M154 112 Q150 148 140 170 M246 112 Q250 148 260 170"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.75}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M201 112 L201 196 M155 124 Q180 140 198 174 M245 124 Q220 140 202 174"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.6}
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <path
                d="M148 214 L130 432 M252 214 L270 432"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.42}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M174 440 L172 466 M226 440 L228 466"
                fill="none"
                stroke={seam}
                strokeOpacity={seamOpacity * 0.6}
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <rect x="274" y="396" width="9" height="24" rx="2" fill="#4c3df5" transform="rotate(8 278 408)" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
