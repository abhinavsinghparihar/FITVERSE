import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBrand } from "@/data/brands";
import { PRODUCTS, getProductBySlug } from "@/data/products";
import { ProductDetail } from "@/components/ProductDetail";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  const brand = getBrand(product.brandId);
  return {
    title: `${product.name} — ${brand?.name ?? "Demo product"}`,
    description: `${product.description} Get a measurement-based FITVERSE size recommendation. Demo garment measurements, not official brand data.`,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();
  const brand = getBrand(product.brandId);
  if (!brand) notFound();

  const sameBrand = PRODUCTS.filter((item) => item.brandId === brand.id && item.id !== product.id).slice(0, 2);
  const sameCategory = PRODUCTS.filter(
    (item) => item.category === product.category && item.brandId !== brand.id && !sameBrand.some((existing) => existing.id === item.id),
  ).slice(0, 1);
  const related = [...sameBrand, ...sameCategory].slice(0, 3);

  return <ProductDetail product={product} brand={brand} related={related} />;
}
