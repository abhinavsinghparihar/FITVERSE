import type { Category } from "@/lib/types";

export interface LookbookPhoto {
  id: string;
  /** File lives in /public/photos. Drop a JPG/WebP with this exact name to replace the placeholder art. */
  src: string;
  alt: string;
  title: string;
  caption: string;
  fallbackCategory: Category;
  fallbackColor: string;
}

export const LOOKBOOK: readonly LookbookPhoto[] = [
  {
    id: "oversized-tee",
    src: "/photos/lookbook-1.jpg",
    alt: "Person wearing a black oversized cotton T-shirt with a relaxed, dropped shoulder",
    title: "Dropped shoulder, relaxed body",
    caption: "Oversized T-shirt · chest ease and shoulder drop matter more than the size letter.",
    fallbackCategory: "T-Shirts",
    fallbackColor: "#16161a",
  },
  {
    id: "regular-shirt",
    src: "/photos/lookbook-2.jpg",
    alt: "Person wearing a regular-fit light shirt with a structured shoulder line",
    title: "Structured, regular fit",
    caption: "Shirt · the shoulder seam should land on the edge of your shoulder.",
    fallbackCategory: "Shirts",
    fallbackColor: "#d9d4ca",
  },
  {
    id: "straight-jeans",
    src: "/photos/lookbook-3.jpg",
    alt: "Person wearing straight-leg blue jeans with a mid rise",
    title: "Waist, rise and inseam",
    caption: "Jeans · waist and inseam decide the fit, not the label on the tag.",
    fallbackCategory: "Jeans",
    fallbackColor: "#3b5170",
  },
] as const;
