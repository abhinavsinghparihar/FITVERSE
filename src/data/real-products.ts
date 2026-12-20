import type { Category } from "@/lib/types";

/**
 * REAL PRODUCT LINKS
 * ------------------
 * Each entry points at a real product page on the brand's own website, found
 * in December 2026. Brand sites change prices, stock, colours and URLs often, so:
 *   - `price` is the price shown on that regional site when it was checked;
 *   - always confirm price and availability on the brand page;
 *   - FITVERSE has no affiliation or affiliate arrangement with any brand.
 * `kind: "collection"` means no single product page was verified, so the link
 * opens the brand's matching collection page instead.
 */
export interface RealProduct {
  brandId: string;
  category: Category;
  name: string;
  /** Short fit/material facts taken from the brand's own page. */
  facts: string;
  price: string;
  priceNote?: string;
  region: string;
  url: string;
  kind: "product" | "collection";
  checked: string;
  /** Product photo served by the brand's own image CDN (hot-linked, never copied into this repo). */
  imageUrl?: string;
  brandCredit: string;
}

export const REAL_PRODUCTS: readonly RealProduct[] = [
  {
    brandId: "hm",
    category: "T-Shirts",
    name: "Cooling Regular Fit T-shirt",
    facts: "Regular fit · moisture-wicking, quick-dry fabric · round neck",
    price: "£12.99",
    region: "H&M UK",
    url: "https://www2.hm.com/en_gb/productpage.1303486002.html",
    imageUrl: "https://image.hm.com/assets/hm/4f/82/4f82afff1c4fb5c3da1051972dcf672c749c564e.jpg?imwidth=1260",
    brandCredit: "H&M",
    kind: "product",
    checked: "Dec 2026",
  },
  {
    brandId: "uniqlo",
    category: "T-Shirts",
    name: "Crew Neck T-Shirt (Uniqlo U)",
    facts: "Regular fit · heavyweight 100% cotton jersey · unisex men's sizing",
    price: "$19.90",
    priceNote: "Price from a recent review; confirm on Uniqlo",
    region: "Uniqlo US",
    url: "https://www.uniqlo.com/us/en/products/E422992-000/00",
    imageUrl: "https://image.uniqlo.com/UQ/ST3/us/imagesgoods/422992/item/usgoods_00_422992_3x4.jpg?width=600",
    brandCredit: "UNIQLO",
    kind: "product",
    checked: "Dec 2026",
  },
  {
    brandId: "levis",
    category: "Jeans",
    name: "501® Original Men's Jeans",
    facts: "Straight leg · regular through the thigh · button fly · 100% cotton denim",
    price: "$84.95",
    priceNote: "List price; $50.97 on sale when checked",
    region: "Levi's US",
    url: "https://www.levi.com/US/en_US/clothing/men/jeans/straight/501-original-mens-jeans/p/005010194",
    imageUrl:
      "https://lscoglobal.scene7.com/is/image/lscoglobal/MB_00501-0194_GLO_CM_FV?fmt=jpeg&qlt=70&resMode=sharp2&fit=crop,1&op_usm=0.6,0.6,8&wid=917&hei=1223",
    brandCredit: "Levi's",
    kind: "product",
    checked: "Dec 2026",
  },
  {
    brandId: "nike",
    category: "Hoodies",
    name: "Sportswear Club Fleece Pullover Hoodie",
    facts: "Standard fit · brushed-back fleece · kangaroo pocket",
    price: "$65",
    priceNote: "List price; $55.97 on sale when checked",
    region: "Nike US",
    url: "https://www.nike.com/t/sportswear-club-fleece-pullover-hoodie-Gw4Nwq/BV2654-063",
    imageUrl:
      "https://static.nike.com/a/images/t_PDP_1728_v1/f_auto,q_auto:eco,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/ee51aea6-1ba3-45a2-8225-d4dc12143105/M+NSW+CLUB+HOODIE+PO+BB.png",
    brandCredit: "Nike",
    kind: "product",
    checked: "Dec 2026",
  },
  {
    brandId: "adidas",
    category: "T-Shirts",
    name: "3-Stripes T-Shirt (Originals)",
    facts: "Men's Originals tee · available in 17 colours on the site",
    price: "£25",
    region: "adidas UK",
    url: "https://www.adidas.co.uk/3-stripes-t-shirt/KE3538.html",
    imageUrl:
      "https://assets.adidas.com/images/w_383,h_383,f_auto,q_auto,fl_lossy,c_fill,g_auto/1d9512c3724944f7815a442db34a20c1_9366/3-Stripes_T-Shirt_Black_KE3538_000_plp_model.jpg",
    brandCredit: "adidas",
    kind: "product",
    checked: "Dec 2026",
  },
  {
    brandId: "puma",
    category: "T-Shirts",
    name: "Essentials No. 1 Logo Tee",
    facts: "Regular fit · regular length · crew neck · single jersey",
    price: "$25.00",
    priceNote: "List price; $9.99 on sale when checked",
    region: "PUMA US",
    url: "https://us.puma.com/us/en/pd/ess-no-1-logo-tee/682370",
    imageUrl:
      "https://images.puma.com/image/upload/f_auto,q_auto,b_rgb:fafafa,w_600,h_600/global/682370/01/mod01/fnd/PNA/fmt/png/ESS-No.-1-Logo-Tee",
    brandCredit: "PUMA",
    kind: "product",
    checked: "Dec 2026",
  },
  {
    brandId: "zara",
    category: "T-Shirts",
    name: "Men's Oversized T-shirts",
    facts: "Zara's oversized tee collection",
    price: "See on Zara",
    region: "Zara Spain",
    url: "https://www.zara.com/es/en/man-tshirts-oversized-l2542.html",
    brandCredit: "Zara",
    kind: "collection",
    checked: "Dec 2026",
  },
] as const;

export function getRealMatch(brandId: string, category: Category): RealProduct | undefined {
  return REAL_PRODUCTS.find((item) => item.brandId === brandId && item.category === category);
}
