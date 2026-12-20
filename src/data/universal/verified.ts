import type { UProduct, UShoe } from "../../lib/universal/types";

/**
 * VERIFIED DATA SLOT
 * ------------------
 * This project ships with NO verified brand data: FITVERSE has not checked any
 * official size chart, so nothing may be labelled "verified".
 *
 * To add official measurements, append records here with:
 *   verificationStatus: "verified"
 *   measurementSource:  "<URL or document name of the official size chart>"
 *   lastVerifiedAt:     "YYYY-MM-DD"
 * The catalog and engine pick them up automatically.
 */
export const VERIFIED_PRODUCTS: UProduct[] = [];
export const VERIFIED_SHOES: UShoe[] = [];
