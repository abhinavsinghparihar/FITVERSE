/**
 * FITVERSE universal layer tests. Run: npm run verify:universal
 * Uses only node:assert, so it needs no test framework.
 */
import assert from "node:assert/strict";
import { PRODUCTS, SHOES, PRODUCT_MAP, getProduct, brandStats } from "../src/data/universal/catalog";
import { UBRANDS } from "../src/data/universal/brands";
import { buildDemoState, DEMO_IDS } from "../src/data/universal/demo";
import { NOT_ENOUGH_INFO, getMemoryAdjustments, recommendForProduct, rankProducts } from "../src/lib/universal/engine";
import { convertShoeSize, genericShoeSize, recommendShoe, sizeSetFromFoot } from "../src/lib/universal/footwear";
import { applyRecordToMember, passportDrift, summarizeGrowth, validateGrowthRecord } from "../src/lib/universal/growth";
import { applyFilters, findProducts, parseFitQuery } from "../src/lib/universal/finder";
import { fieldsFor, requiredKeys, validateMeasurements, sanitizeMember } from "../src/lib/universal/measurements";
import { brandsFor, translateSize, translatorSizes } from "../src/lib/universal/translator";
import * as store from "../src/lib/universal/store";
import { fromCm, toCm, toKg, fromKg, footToMm, parseNumberInput } from "../src/lib/universal/units";
import { ApiGatewayAdapter, LocalStorageAdapter, MockCloudAdapter, resolveBackendConfig } from "../src/lib/universal/adapter";
import { buildAuthorizeUrl, decodeJwtPayload, pkceChallenge, sessionFromTokens, CognitoAuth } from "../src/lib/universal/auth";
import { SEGMENT_CATEGORIES, type Member } from "../src/lib/universal/types";
import { discoverApi, footwearApi, recommendApi, translateApi } from "../src/lib/universal/api";
import { MemoryRepo, route } from "../src/aws/lambda/universal-core";

let passed = 0;
const tests: Array<[string, () => void | Promise<void>]> = [];
function test(name: string, fn: () => void | Promise<void>) {
  tests.push([name, fn]);
}

const demo = buildDemoState();
const by = (id: string): Member => demo.members.find((m) => m.id === id)!;
const rohan = by(DEMO_IDS.men);
const priya = by(DEMO_IDS.women);
const aarav = by(DEMO_IDS.kidsSmall);
const sam = by(DEMO_IDS.unisex);

/* ---------- catalog ---------- */
test("catalog covers every segment, category and carries status fields", () => {
  assert.ok(PRODUCTS.length >= 120, `expected >=120 products, got ${PRODUCTS.length}`);
  assert.ok(UBRANDS.length >= 10);
  for (const brand of ["hm", "zara", "nike", "adidas", "levis", "uniqlo", "puma"]) assert.ok(UBRANDS.some((b) => b.id === brand), brand);
  for (const [segment, cats] of Object.entries(SEGMENT_CATEGORIES)) {
    for (const category of cats) {
      assert.ok(PRODUCTS.some((p) => p.segment === segment && p.category === category), `no ${segment}/${category} product`);
    }
  }
  const ids = new Set(PRODUCTS.map((p) => p.id));
  assert.equal(ids.size, PRODUCTS.length, "duplicate product ids");
  for (const p of PRODUCTS) {
    assert.ok(p.brandId && p.name && p.category && p.fitType && p.availableSizes.length > 0 && p.measurementSource);
    assert.ok(["verified", "demo", "pending"].includes(p.verificationStatus));
    assert.ok(Object.keys(p.sizeChart).length > 0, p.id);
    if (p.verificationStatus !== "verified") assert.equal(p.lastVerifiedAt, null, `${p.id} claims a verification date`);
  }
  assert.equal(PRODUCTS.filter((p) => p.verificationStatus === "verified").length, 0, "no data may be labelled verified without a source");
  assert.ok(PRODUCTS.some((p) => p.verificationStatus === "pending"));
  assert.ok(SHOES.length >= 20);
  for (const type of ["sneakers", "formal", "sandals", "boots", "kids"]) assert.ok(SHOES.some((s) => s.shoeType === type), type);
  assert.ok(brandStats("nike").demo > 0);
});

test("garment charts grow with size", () => {
  for (const p of PRODUCTS) {
    const sizes = p.availableSizes;
    for (const dim of ["chest", "waist", "hip"] as const) {
      const vals = sizes.map((s) => p.sizeChart[s]?.[dim]).filter((v): v is number => typeof v === "number");
      for (let i = 1; i < vals.length; i += 1) assert.ok(vals[i] >= vals[i - 1], `${p.id} ${dim} not monotonic`);
    }
  }
});

/* ---------- units & validation ---------- */
test("measurement conversion round-trips", () => {
  assert.equal(toCm(10, "in"), 25.4);
  assert.equal(fromCm(25.4, "in"), 10);
  assert.equal(toCm(90, "cm"), 90);
  assert.equal(toKg(150, "in"), 68);
  assert.equal(fromKg(68, "in"), 149.9);
  assert.equal(footToMm(10, "in"), 254);
  assert.equal(parseNumberInput("90,5"), 90.5);
  assert.equal(parseNumberInput(""), undefined);
  assert.ok(Number.isNaN(parseNumberInput("abc") as number));
});

test("progressive fields differ per category and segment", () => {
  const men = fieldsFor("men", ["tops"]).map((f) => f.key);
  assert.deepEqual(men, ["heightCm", "chestCm", "shoulderCm", "sleeveCm", "weightKg"]);
  const dress = fieldsFor("women", ["dresses"]).map((f) => f.key);
  assert.ok(dress.includes("underbustCm") && dress.includes("hipCm"));
  assert.ok(!fieldsFor("men", ["dresses"]).some((f) => f.key === "underbustCm"));
  assert.deepEqual(fieldsFor("men", ["footwear"]), []);
  assert.equal(fieldsFor("women", ["tops"]).find((f) => f.key === "chestCm")?.label, "Bust");
  assert.deepEqual(requiredKeys("kids", ["tops", "bottoms"]), ["heightCm", "chestCm", "waistCm"]);
  assert.equal(fieldsFor("kids", ["tops"]).find((f) => f.key === "shoulderCm")?.required, false);
});

test("validation rejects bad input and never edits values", () => {
  const bad = validateMeasurements("men", { heightCm: 20, chestCm: 96 }, ["tops"]);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.heightCm);
  const missing = validateMeasurements("men", { heightCm: 175 }, ["tops"]);
  assert.ok(missing.errors.chestCm);
  const kidNoAge = validateMeasurements("kids", { heightCm: 120, chestCm: 60 }, ["tops"]);
  assert.ok(kidNoAge.errors.ageGroup);
  const odd = validateMeasurements("kids", { heightCm: 170, chestCm: 60 }, ["tops"], { ageGroup: "3-5" });
  assert.equal(odd.ok, true);
  assert.ok(odd.warnings.length > 0);
  const foot = validateMeasurements("men", {}, ["footwear"], {});
  assert.ok(foot.errors.foot);
  assert.equal(validateMeasurements("men", { heightCm: 175, chestCm: 96 }, ["tops"]).ok, true);
  assert.ok(validateMeasurements("women", { heightCm: 160, chestCm: 88, underbustCm: 99 }, ["dresses", "tops"]).errors.underbustCm);
});

/* ---------- clothing engine ---------- */
test("all four segments produce recommendations with required outputs", () => {
  const samples: Array<[Member, string]> = [
    [rohan, "hm-everyday-tee"],
    [priya, "hm-women-wrap-midi-dress"],
    [aarav, "hm-kids-kids-printed-tee"],
    [sam, "nike-unisex-club-fleece-pullover-hoodie"],
    [rohan, "hm-men-regular-chino-shorts"],
    [priya, "nike-women-one-high-rise-leggings"],
  ];
  for (const [member, id] of samples) {
    const p = PRODUCT_MAP[id];
    assert.ok(p, id);
    const r = recommendForProduct(member, p);
    assert.equal(r.available, true, id);
    if (!r.available) continue;
    assert.ok(p.availableSizes.includes(r.recommendedSize));
    assert.ok(r.fitScore >= 1 && r.fitScore <= 99);
    assert.ok(r.dimensions.length >= 2);
    for (const d of r.dimensions) assert.ok(["High", "Medium", "Low"].includes(d.compatibility));
    assert.match(r.headline, /closest match based on the available product measurements/);
    assert.ok(r.verification.label.length > 0);
    assert.ok(r.explanation.length > 20);
    assert.doesNotMatch(r.explanation, /probab|guarantee|perfect fit/i);
  }
});

test("recommendation picks a sensible size across sizes", () => {
  const tee = PRODUCT_MAP["hm-everyday-tee"];
  const small = { ...rohan, measurements: { ...rohan.measurements, chestCm: 84, shoulderCm: 40 } };
  const large = { ...rohan, measurements: { ...rohan.measurements, chestCm: 108, shoulderCm: 48 } };
  const order = tee.availableSizes;
  const rs = recommendForProduct(small, tee);
  const rl = recommendForProduct(large, tee);
  assert.ok(rs.available && rl.available);
  if (rs.available && rl.available) assert.ok(order.indexOf(rs.recommendedSize) < order.indexOf(rl.recommendedSize));
});

test("preferred fit changes the result in the expected direction", () => {
  const p = PRODUCT_MAP["hm-everyday-tee"];
  const slim = recommendForProduct({ ...rohan, fitPreference: "slim" }, p);
  const over = recommendForProduct({ ...rohan, fitPreference: "oversized" }, p);
  assert.ok(slim.available && over.available);
  if (slim.available && over.available) assert.ok(p.availableSizes.indexOf(over.recommendedSize) > p.availableSizes.indexOf(slim.recommendedSize));
});

test("missing measurements: refuses to invent a size", () => {
  const p = PRODUCT_MAP["hm-everyday-tee"];
  const noChest: Member = { ...rohan, measurements: { heightCm: 175 } };
  const r = recommendForProduct(noChest, p);
  assert.equal(r.available, false);
  if (!r.available) {
    assert.equal(r.reason, NOT_ENOUGH_INFO);
    assert.deepEqual(r.needs, ["Chest"]);
  }
  const dress = PRODUCT_MAP["hm-women-wrap-midi-dress"];
  const noWaist: Member = { ...priya, measurements: { heightCm: 162, chestCm: 88 } };
  const rd = recommendForProduct(noWaist, dress);
  assert.equal(rd.available, false);
  const bottoms = recommendForProduct({ ...rohan, measurements: { heightCm: 175, chestCm: 96 } }, PRODUCT_MAP["hm-men-regular-chino-shorts"]);
  assert.equal(bottoms.available, false);
});

test("partial optional measurements still work and list what to add", () => {
  const p = PRODUCT_MAP["hm-everyday-tee"];
  const partial: Member = { ...rohan, measurements: { heightCm: 175, chestCm: 96 } };
  const r = recommendForProduct(partial, p);
  assert.equal(r.available, true);
  if (r.available) {
    assert.ok(r.missingMeasurements.includes("Shoulder"));
    assert.ok(r.coverage < 100);
    assert.match(r.explanation, /Add Shoulder/);
  }
});

test("height-based length guide is flagged and never replaces a body measurement", () => {
  const r = recommendForProduct(rohan, PRODUCT_MAP["hm-everyday-tee"]);
  assert.ok(r.available);
  if (r.available) {
    const length = r.dimensions.find((d) => d.dimension === "length");
    assert.equal(length?.basis, "height-guide");
    assert.equal(length?.bodyCm, null);
    assert.equal(r.usesHeightGuide, true);
  }
  const heightOnly = recommendForProduct({ ...rohan, measurements: { heightCm: 175 } }, PRODUCT_MAP["hm-everyday-tee"]);
  assert.equal(heightOnly.available, false);
});

test("demo and pending data are labelled and never presented as verified", () => {
  const demoProduct = PRODUCT_MAP["hm-everyday-tee"];
  const pending = PRODUCTS.find((p) => p.verificationStatus === "pending")!;
  const rd = recommendForProduct(rohan, demoProduct);
  const rp = recommendForProduct(rohan.segment === pending.segment ? rohan : priya, pending);
  assert.ok(rd.available && rp.available);
  if (rd.available) {
    assert.equal(rd.verification.status, "demo");
    assert.match(rd.explanation, /sample demo/i);
  }
  if (rp.available) {
    assert.equal(rp.verification.status, "pending");
    assert.match(rp.explanation, /pending verification/i);
  }
  const fakeVerified = { ...demoProduct, verificationStatus: "verified" as const, lastVerifiedAt: "2026-12-01", measurementSource: "Official chart" };
  const rv = recommendForProduct(rohan, fakeVerified);
  assert.ok(rv.available);
  if (rv.available) assert.doesNotMatch(rv.explanation, /sample demo/i);
});

test("rankProducts orders by compatibility and sinks unavailable results", () => {
  const ranked = rankProducts(rohan, PRODUCTS.filter((p) => p.segment === "men" && p.category === "tshirts"));
  for (let i = 1; i < ranked.length; i += 1) {
    const a = ranked[i - 1].result.available ? (ranked[i - 1].result as { fitScore: number }).fitScore : -1;
    const b = ranked[i].result.available ? (ranked[i].result as { fitScore: number }).fitScore : -1;
    assert.ok(a >= b);
  }
});

/* ---------- Fit Memory ---------- */
test("Fit Memory shifts targets without touching body measurements", () => {
  const before = JSON.stringify(rohan.measurements);
  const tee = PRODUCT_MAP["hm-everyday-tee"];
  const entries = demo.data[rohan.id].feedback;
  const mem = getMemoryAdjustments(tee.segment, tee.category, tee.fitType, entries);
  assert.ok(mem.summary.applied);
  assert.ok((mem.values.chest ?? 0) > 0);
  assert.ok((mem.values.length ?? 0) > 0);
  const base = recommendForProduct(rohan, tee, []);
  const adj = recommendForProduct(rohan, tee, entries);
  assert.ok(base.available && adj.available);
  if (base.available && adj.available) {
    const t0 = base.dimensions.find((d) => d.dimension === "chest")!.targetCm;
    const t1 = adj.dimensions.find((d) => d.dimension === "chest")!.targetCm;
    assert.ok(t1 > t0);
    assert.ok(tee.availableSizes.indexOf(adj.recommendedSize) >= tee.availableSizes.indexOf(base.recommendedSize));
  }
  assert.equal(JSON.stringify(rohan.measurements), before);
});

test("Fit Memory is scoped to the same garment family and hints at preferred fit", () => {
  const jeans = PRODUCT_MAP[PRODUCTS.find((p) => p.segment === "men" && p.category === "jeans")!.id];
  const mem = getMemoryAdjustments(jeans.segment, jeans.category, jeans.fitType, demo.data[rohan.id].feedback);
  assert.equal(mem.summary.applied, false);
  const hoodie = PRODUCT_MAP["nike-unisex-club-fleece-pullover-hoodie"];
  const m2 = getMemoryAdjustments(hoodie.segment, hoodie.category, hoodie.fitType, demo.data[sam.id].feedback);
  assert.match(m2.summary.hint ?? "", /previously preferred a slightly relaxed fit/);
});

test("memory adjustments are clamped", () => {
  const tee = PRODUCT_MAP["hm-everyday-tee"];
  const many = Array.from({ length: 30 }, (_, i) => ({ ...demo.data[rohan.id].feedback[0], id: `x${i}` }));
  const m = getMemoryAdjustments(tee.segment, tee.category, tee.fitType, many);
  assert.ok((m.values.chest ?? 0) <= 6);
});

/* ---------- footwear ---------- */
test("shoe size conversion is consistent across systems", () => {
  const set = convertShoeSize("uk-india", 8, "men")!;
  assert.equal(set.us, "9");
  assert.equal(set.eu, "42");
  assert.equal(convertShoeSize("us", 9, "men")!.uk, "8");
  assert.equal(convertShoeSize("eu", 42, "men")!.uk, "8");
  assert.equal(convertShoeSize("uk-india", 6, "women")!.us, "8");
  assert.equal(convertShoeSize("uk-india", 10, "kids")!.uk, "10C");
  assert.equal(convertShoeSize("uk-india", 14, "kids")!.uk, "1Y");
  assert.equal(convertShoeSize("uk-india", 99, "men"), null);
  assert.equal(convertShoeSize("uk-india", Number.NaN, "men"), null);
  const fromFoot = sizeSetFromFoot(262, "men");
  assert.equal(fromFoot.uk, "8");
});

test("footwear engine uses real shoe measurements and reports width honestly", () => {
  const shoe = SHOES.find((s) => s.id === "nike-men-shoe-air-max-everyday")!;
  const r = recommendShoe(rohan, shoe);
  assert.ok(r.available);
  if (r.available) {
    assert.ok(r.toeRoomMm >= 5 && r.toeRoomMm <= 20, `toe room ${r.toeRoomMm}`);
    assert.ok(["fits", "tight", "wide"].includes(r.width.status));
    assert.ok(r.fitScore > 60);
  }
  const noWidth = recommendShoe({ ...rohan, foot: { lengthMm: 262, shoeFit: "regular" } }, shoe);
  assert.ok(noWidth.available);
  if (noWidth.available) assert.equal(noWidth.width.status, "unknown");
  const missing = recommendShoe({ ...rohan, foot: { shoeFit: "regular" } }, shoe);
  assert.equal(missing.available, false);
  if (!missing.available) assert.equal(missing.reason, NOT_ENOUGH_INFO);
  const snug = recommendShoe({ ...rohan, foot: { ...rohan.foot, shoeFit: "snug" } }, shoe);
  const roomy = recommendShoe({ ...rohan, foot: { ...rohan.foot, shoeFit: "roomy" } }, shoe);
  assert.ok(snug.available && roomy.available);
  if (snug.available && roomy.available) assert.ok(roomy.recommended.ukValue >= snug.recommended.ukValue);
  const kid = recommendShoe(aarav, SHOES.find((s) => s.id === "nike-kids-shoe-star-runner-kids")!);
  assert.ok(kid.available);
  if (kid.available) assert.match(kid.explanation, /growth room/);
  const generic = genericShoeSize(rohan, "sneakers");
  assert.ok(generic && generic.set.uk);
});

test("clothing recommendations never use footwear data and vice versa", () => {
  const noFoot: Member = { ...rohan, foot: { shoeFit: "regular" } };
  assert.equal(recommendForProduct(noFoot, PRODUCT_MAP["hm-everyday-tee"]).available, true);
  const noBody: Member = { ...rohan, measurements: {} };
  assert.equal(recommendShoe(noBody, SHOES[0]).available, true);
});

/* ---------- growth ---------- */
test("growth tracker summarises records and never edits the passport by itself", () => {
  const records = demo.data[aarav.id].growth;
  const s = summarizeGrowth(records);
  assert.equal(s.recordCount, 4);
  assert.ok((s.heightPerMonthCm ?? 0) > 0);
  assert.ok((s.footPerMonthMm ?? 0) > 0);
  assert.equal(s.points[0].heightDeltaCm, null);
  const drift = passportDrift(aarav, records);
  assert.equal(drift.changed, true);
  assert.equal(aarav.measurements.heightCm, 125);
  const applied = applyRecordToMember(aarav, records[records.length - 1]);
  assert.equal(applied.measurements.heightCm, 127.5);
  assert.equal(aarav.measurements.heightCm, 125);
  assert.equal(validateGrowthRecord({ date: "2999-01-01", heightCm: 100 })?.length ? true : false, true);
  assert.equal(validateGrowthRecord({ date: "2026-12-01", heightCm: 100 }), null);
  assert.ok(validateGrowthRecord({ date: "2026-12-01", heightCm: 5 }));
  assert.ok(validateGrowthRecord({ date: "nope", heightCm: 100 }));
});

/* ---------- translator ---------- */
test("size translator compares measurements, not labels", () => {
  const t = translateSize({ segment: "men", category: "tshirts", fromBrandId: "hm", fromSize: "M", toBrandId: "zara" });
  assert.ok(t.ok);
  if (t.ok) {
    assert.match(t.headline, /H&M M → Zara \w+ \(estimated equivalent\)/);
    assert.ok(t.best.dimensions.length >= 2);
    assert.ok(t.alternative);
    assert.equal(t.dataStatus, "demo");
    assert.match(t.dataQuality, /sample/i);
    assert.ok(t.sameLabelCaution || t.best.size !== "M");
  }
  const same = translateSize({ segment: "men", category: "tshirts", fromBrandId: "hm", fromSize: "M", toBrandId: "hm" });
  assert.ok(same.ok && same.best.size === "M" && same.best.score === 100);
  const bad = translateSize({ segment: "men", category: "dresses", fromBrandId: "hm", fromSize: "M", toBrandId: "zara" });
  assert.equal(bad.ok, false);
  const kids = translateSize({ segment: "kids", category: "tshirts", fromBrandId: "hm", fromSize: "6-7Y", toBrandId: "nike" });
  assert.ok(kids.ok);
  const unknownSize = translateSize({ segment: "men", category: "tshirts", fromBrandId: "hm", fromSize: "ZZ", toBrandId: "zara" });
  assert.equal(unknownSize.ok, false);
});

/* ---------- finder ---------- */
test("reverse fit finder parses natural language and ranks by passport", () => {
  const q = parseFitQuery("Find black oversized T-shirts with relaxed shoulders and regular length");
  assert.equal(q.filters.category, "tshirts");
  assert.equal(q.filters.fit, "oversized");
  assert.ok(q.filters.colors.includes("black"));
  assert.equal(q.filters.shoulderFit, "Relaxed");
  assert.equal(q.filters.lengthFit, "Regular");
  const q2 = parseFitQuery("Women's dresses under ₹3,000 in my size");
  assert.equal(q2.filters.segment, "women");
  assert.equal(q2.filters.category, "dresses");
  assert.equal(q2.filters.maxPrice, 3000);
  assert.equal(q2.filters.inMySize, true);
  const q3 = parseFitQuery("Nike kids hoodies in grey cotton");
  assert.deepEqual(q3.filters.brandIds, ["nike"]);
  assert.equal(q3.filters.segment, "kids");
  assert.ok(q3.filters.materials.includes("cotton"));
  const q4 = parseFitQuery("white sneakers under 8000");
  assert.equal(q4.filters.wantsShoes, true);
  assert.equal(q4.filters.shoeType, "sneakers");
  const q5 = parseFitQuery("levi's trucker jacket size L");
  assert.deepEqual(q5.filters.brandIds, ["levis"]);
  assert.equal(q5.filters.size, "L");
  assert.ok(parseFitQuery("zzzz qqqq").ignored.length > 0);

  const rows = findProducts(priya, PRODUCTS, parseFitQuery("women's dresses under 3000").filters);
  assert.ok(rows.length > 0);
  for (const r of rows) {
    assert.equal(r.product.category, "dresses");
    assert.ok(r.product.price <= 3000);
    assert.ok(r.product.segment === "women" || r.product.segment === "unisex");
  }
  const scores = rows.map((r) => (r.result.available ? r.result.fitScore : -1));
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
  assert.ok(rows[0].reasons.length > 0);
  const filtered = applyFilters(PRODUCTS, parseFitQuery("grey hoodie").filters);
  assert.ok(filtered.length > 0 && filtered.every((p) => p.category === "hoodies"));
  const noPassport = findProducts(null, PRODUCTS, parseFitQuery("black tshirt").filters);
  assert.ok(noPassport.length > 0 && noPassport.every((r) => !r.result.available));
});

/* ---------- family store ---------- */
test("family profiles are independent: add, edit, delete", () => {
  let s = store.emptyState();
  const a = store.addMember(s, { name: "Me", relation: "self", segment: "men", unit: "cm", measurements: { heightCm: 175, chestCm: 96 }, fitPreference: "regular", shoppingFor: ["tops"], foot: { shoeFit: "regular" } });
  s = a.state;
  const b = store.addMember(s, { name: "Child 1", relation: "child", segment: "kids", ageGroup: "3-5", unit: "cm", measurements: { heightCm: 100, chestCm: 54 }, fitPreference: "relaxed", shoppingFor: ["tops"], foot: { shoeFit: "regular" } });
  s = b.state;
  const c = store.addMember(s, { name: "Child 2", relation: "child", segment: "kids", ageGroup: "6-8", unit: "in", measurements: { heightCm: 120, chestCm: 60 }, fitPreference: "regular", shoppingFor: ["tops"], foot: { shoeFit: "regular" } });
  s = c.state;
  assert.equal(s.members.length, 3);
  assert.equal(s.activeMemberId, a.id);
  s = store.toggleSaved(s, a.id!, "hm-everyday-tee");
  assert.deepEqual(store.dataFor(s, a.id!).saved, ["hm-everyday-tee"]);
  assert.deepEqual(store.dataFor(s, b.id!).saved, []);
  const tee = PRODUCT_MAP["hm-everyday-tee"];
  s = store.addFeedback(s, a.id!, { productId: tee.id, productName: tee.name, brandId: tee.brandId, segment: tee.segment, category: tee.category, fitType: tee.fitType, feedback: { chest: "too-tight" } });
  assert.equal(store.dataFor(s, a.id!).feedback.length, 1);
  assert.equal(store.dataFor(s, b.id!).feedback.length, 0);
  const entryId = store.dataFor(s, a.id!).feedback[0].id;
  s = store.updateFeedback(s, a.id!, entryId, { chest: "perfect" });
  assert.equal(store.dataFor(s, a.id!).feedback[0].feedback.chest, "perfect");
  assert.equal(s.members[0].measurements.chestCm, 96, "feedback must not edit measurements");
  s = store.deleteFeedback(s, a.id!, entryId);
  assert.equal(store.dataFor(s, a.id!).feedback.length, 0);
  s = store.updateMember(s, b.id!, { name: "Kid A", measurements: { heightCm: 102, chestCm: 55 } });
  assert.equal(s.members[1].name, "Kid A");
  assert.equal(s.members[0].measurements.heightCm, 175);
  s = store.setActiveMember(s, c.id!);
  s = store.deleteMember(s, c.id!);
  assert.equal(s.members.length, 2);
  assert.equal(s.activeMemberId, a.id);
  assert.equal(s.data[c.id!], undefined);
  assert.equal(store.addFeedback(s, a.id!, { productId: "x", productName: "x", brandId: "hm", segment: "men", category: "tshirts", fitType: "regular", feedback: {} }), s);
});

test("age never changes measurements; ages and units are stored as given", () => {
  let s = store.emptyState();
  const added = store.addMember(s, { name: "Kid", relation: "child", segment: "kids", ageGroup: "0-2", unit: "in", measurements: { heightCm: 70, chestCm: 46 }, fitPreference: "regular", shoppingFor: ["tops"], foot: { shoeFit: "regular" } });
  s = store.updateMember(added.state, added.id!, { ageGroup: "3-5" });
  assert.equal(s.members[0].measurements.heightCm, 70);
  assert.equal(s.members[0].ageGroup, "3-5");
  assert.equal(s.members[0].unit, "in");
});

test("member cap, sanitising and export/delete", () => {
  let s = store.emptyState();
  for (let i = 0; i < 20; i += 1) {
    s = store.addMember(s, { name: `P${i}`, relation: "other", segment: "men", unit: "cm", measurements: { heightCm: 170 }, fitPreference: "regular", shoppingFor: ["tops"], foot: { shoeFit: "regular" } }).state;
  }
  assert.equal(s.members.length, store.MAX_MEMBERS);
  assert.equal(sanitizeMember({ id: "a", name: "", segment: "men" }), null);
  assert.equal(sanitizeMember({ id: "a", name: "X", segment: "alien" }), null);
  const messy = store.sanitizeState({ members: [{ id: "a", name: "A", segment: "men", measurements: { heightCm: "170", chestCm: 96, evil: 1 } }, 5, null], data: { a: { saved: ["hm-everyday-tee", "nope"], feedback: [{ junk: true }] } } }, (id) => id === "hm-everyday-tee");
  assert.equal(messy.members.length, 1);
  assert.equal(messy.members[0].measurements.heightCm, undefined);
  assert.equal(messy.members[0].measurements.chestCm, 96);
  assert.deepEqual(messy.data.a.saved, ["hm-everyday-tee"]);
  assert.equal(messy.data.a.feedback.length, 0);
  assert.equal(store.sanitizeState("garbage").members.length, 0);
  const exp = store.exportState(demo, DEMO_IDS.kidsSmall);
  assert.equal(exp.state.members.length, 1);
  assert.equal(Object.keys(exp.state.data).length, 1);
  assert.equal(store.exportState(demo).state.members.length, 5);
});

test("demo workspace is fully labelled and valid", () => {
  assert.equal(demo.members.length, 5);
  assert.deepEqual(new Set(demo.members.map((m) => m.segment)), new Set(["men", "women", "kids", "unisex"]));
  for (const m of demo.members) {
    assert.equal(m.isDemo, true);
    assert.match(m.name, /Demo/);
    const d = demo.data[m.id];
    for (const id of d.saved) assert.ok(PRODUCT_MAP[id] || id.includes("-shoe-"), id);
    for (const e of d.feedback) assert.equal(e.isSample, true);
  }
  const rt = store.sanitizeState(JSON.parse(JSON.stringify(demo)));
  assert.equal(rt.members.length, 5);
  assert.equal(rt.data[DEMO_IDS.unisex].feedback.length, 2);
});

/* ---------- adapters & auth ---------- */
test("local adapter persists and isolates; cloud mock isolates users", async () => {
  const mem = new Map<string, string>();
  const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  const local = new LocalStorageAdapter(storage, "k");
  assert.equal(await local.load(), null);
  await local.save(demo);
  assert.equal((await local.load())!.members.length, 5);
  await local.deleteAll();
  assert.equal(await local.load(), null);
  mem.set("k", "{not json");
  assert.equal(await local.load(), null);

  const cloud = new Map<string, string>();
  const u1 = new MockCloudAdapter("user-1", cloud);
  const u2 = new MockCloudAdapter("user-2", cloud);
  await u1.save(demo);
  assert.equal(await u2.load(), null);
  assert.equal((await u1.load())!.members.length, 5);
  await u1.deleteAll();
  assert.equal(await u1.load(), null);
});

test("API Gateway adapter sends bearer auth and validates responses", async () => {
  const calls: Array<{ url: string; method: string; auth: string | null }> = [];
  const fakeFetch = async (url: string, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    calls.push({ url, method: init?.method ?? "GET", auth: headers.get("authorization") });
    if (init?.method === "GET") return new Response(JSON.stringify({ state: { members: [{ id: "a", name: "A", segment: "men" }], data: {} } }), { status: 200 });
    return new Response("", { status: 200 });
  };
  const adapter = new ApiGatewayAdapter("https://api.example.com/prod/", async () => "TOKEN", fakeFetch);
  const loaded = await adapter.load();
  assert.equal(loaded!.members.length, 1);
  await adapter.save(demo);
  await adapter.deleteAll();
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), ["GET https://api.example.com/prod/v2/state", "PUT https://api.example.com/prod/v2/state", "DELETE https://api.example.com/prod/v2/account"]);
  assert.ok(calls.every((c) => c.auth === "Bearer TOKEN"));
  const anon = new ApiGatewayAdapter("https://x", async () => null, fakeFetch);
  await assert.rejects(() => anon.load(), /Not signed in/);
  const notFound = new ApiGatewayAdapter("https://x", async () => "t", async () => new Response("", { status: 404 }));
  assert.equal(await notFound.load(), null);
  const broken = new ApiGatewayAdapter("https://x", async () => "t", async () => new Response("no", { status: 500 }));
  await assert.rejects(() => broken.load(), /500/);
});

test("backend config falls back to local when AWS settings are missing", () => {
  assert.equal(resolveBackendConfig({}).mode, "local");
  assert.equal(resolveBackendConfig({ NEXT_PUBLIC_FITVERSE_BACKEND: "mock-aws" }).mode, "mock-aws");
  const missing = resolveBackendConfig({ NEXT_PUBLIC_FITVERSE_BACKEND: "aws" });
  assert.equal(missing.mode, "local");
  assert.ok(missing.warning);
  const ok = resolveBackendConfig({ NEXT_PUBLIC_FITVERSE_BACKEND: "aws", NEXT_PUBLIC_FITVERSE_API_URL: "https://a/prod", NEXT_PUBLIC_COGNITO_DOMAIN: "https://d.auth.amazoncognito.com/", NEXT_PUBLIC_COGNITO_CLIENT_ID: "cid" }, "https://site.test");
  assert.equal(ok.mode, "aws");
  assert.equal(ok.cognito?.domain, "d.auth.amazoncognito.com");
  assert.equal(ok.cognito?.redirectUri, "https://site.test/auth/callback");
});

test("Cognito PKCE helpers", async () => {
  const challenge = await pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk");
  assert.equal(challenge, "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"); // RFC 7636 appendix B
  const url = buildAuthorizeUrl({ domain: "d.example.com", clientId: "c", redirectUri: "https://s/auth/callback", logoutUri: "https://s/" }, challenge, "st");
  assert.match(url, /^https:\/\/d\.example\.com\/oauth2\/authorize\?/);
  assert.match(url, /code_challenge_method=S256/);
  const payload = { sub: "abc-123", email: "a@b.co", exp: Math.floor(Date.now() / 1000) + 3600 };
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const jwt = `${b64({ alg: "none" })}.${b64(payload)}.sig`;
  assert.equal(decodeJwtPayload(jwt)?.sub, "abc-123");
  assert.equal(decodeJwtPayload("garbage"), null);
  const session = sessionFromTokens({ id_token: jwt, refresh_token: "r" });
  assert.equal(session?.sub, "abc-123");
  assert.equal(sessionFromTokens({}), null);

  const mem = new Map<string, string>();
  const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  let navigated = "";
  const auth = new CognitoAuth(
    { domain: "d.example.com", clientId: "c", redirectUri: "https://s/auth/callback", logoutUri: "https://s/" },
    storage,
    async () => new Response(JSON.stringify({ id_token: jwt, refresh_token: "r", expires_in: 3600 }), { status: 200 }),
    (u) => { navigated = u; },
  );
  await auth.signIn();
  const state = new URL(navigated).searchParams.get("state")!;
  assert.equal(await auth.handleCallback("?code=x&state=WRONG"), null);
  await auth.signIn();
  const state2 = new URL(navigated).searchParams.get("state")!;
  assert.notEqual(state, state2);
  const s = await auth.handleCallback(`?code=x&state=${state2}`);
  assert.equal(s?.sub, "abc-123");
  assert.equal(await auth.getIdToken(), jwt);
  auth.signOut();
  assert.equal(auth.current(), null);
});

/* ---------- API + Lambda core ---------- */
test("API handlers validate input and return engine output", () => {
  const ok = recommendApi({ member: rohan, productId: "hm-everyday-tee", memory: demo.data[rohan.id].feedback });
  assert.equal(ok.status, 200);
  assert.equal((ok.body as { data: { available: boolean } }).data.available, true);
  assert.equal(recommendApi({ member: rohan, productId: "nope" }).status, 404);
  assert.equal(recommendApi({ productId: "hm-everyday-tee" }).status, 400);
  assert.equal(recommendApi("x").status, 400);
  const outOfRange = recommendApi({ member: { ...rohan, measurements: { heightCm: 400, chestCm: 96 } }, productId: "hm-everyday-tee" });
  assert.equal(outOfRange.status, 400);
  const junkMemory = recommendApi({ member: rohan, productId: "hm-everyday-tee", memory: [{ nonsense: true }, 5] });
  assert.equal(junkMemory.status, 200);
  assert.equal(footwearApi({ member: rohan, shoeId: "nike-men-shoe-air-max-everyday" }).status, 200);
  assert.equal(footwearApi({ member: rohan, shoeId: "x" }).status, 404);
  assert.equal(translateApi({ segment: "men", category: "tshirts", fromBrandId: "hm", fromSize: "M", toBrandId: "zara" }).status, 200);
  assert.equal(translateApi({ segment: "alien", category: "tshirts", fromBrandId: "hm", fromSize: "M", toBrandId: "zara" }).status, 400);
  assert.equal(translateApi({ segment: "men", category: "dresses", fromBrandId: "hm", fromSize: "M", toBrandId: "zara" }).status, 422);
  const d = discoverApi({ query: "black oversized t-shirts", member: rohan });
  assert.equal(d.status, 200);
  assert.ok((d.body as { data: { results: unknown[] } }).data.results.length > 0);
  assert.equal(discoverApi({ query: "   " }).status, 400);
});

test("Lambda core enforces authentication and per-user isolation", async () => {
  const repo = new MemoryRepo();
  const ev = (method: string, path: string, sub: string | null, body?: unknown) => ({ httpMethod: method, resource: path, body: body === undefined ? null : JSON.stringify(body), requestContext: { authorizer: { claims: (sub ? { sub } : {}) as Record<string, string> } } });
  assert.equal((await route(ev("GET", "/v2/state", null), repo)).statusCode, 401);
  assert.equal((await route(ev("GET", "/v2/state", "alice"), repo)).statusCode, 404);
  const put = await route(ev("PUT", "/v2/state", "alice", { state: demo }), repo);
  assert.equal(put.statusCode, 200);
  const alice = JSON.parse((await route(ev("GET", "/v2/state", "alice"), repo)).body);
  assert.equal(alice.state.members.length, 5);
  assert.equal((await route(ev("GET", "/v2/state", "bob"), repo)).statusCode, 404);
  const exported = JSON.parse((await route(ev("GET", "/v2/export", "alice"), repo)).body);
  assert.equal(exported.app, "FITVERSE");
  assert.equal((await route(ev("PUT", "/v2/state", "alice", { nope: 1 }), repo)).statusCode, 400);
  assert.equal((await route({ ...ev("PUT", "/v2/state", "alice"), body: "{bad" }, repo)).statusCode, 400);
  assert.equal((await route({ ...ev("PUT", "/v2/state", "alice"), body: "x".repeat(950_000) }, repo)).statusCode, 413);
  const hostile = await route(ev("PUT", "/v2/state", "carol", { state: { members: [{ id: "m", name: "<script>", segment: "men", measurements: { chestCm: "999" } }], data: {} } }), repo);
  assert.equal(hostile.statusCode, 200);
  assert.equal(JSON.parse((await route(ev("GET", "/v2/state", "carol"), repo)).body).state.members[0].measurements.chestCm, undefined);
  const rec = await route(ev("POST", "/v2/recommend", "alice", { member: rohan, productId: "hm-everyday-tee" }), repo);
  assert.equal(rec.statusCode, 200);
  assert.equal((await route(ev("DELETE", "/v2/account", "alice"), repo)).statusCode, 200);
  assert.equal((await route(ev("GET", "/v2/state", "alice"), repo)).statusCode, 404);
  assert.equal((await route(ev("GET", "/v2/state", "carol"), repo)).statusCode, 200);
  assert.equal((await route(ev("GET", "/v2/unknown", "alice"), repo)).statusCode, 404);
  assert.equal((await route(ev("OPTIONS", "/v2/state", null), repo)).statusCode, 204);
});

test("Brand Size Wall: every brand translates a size for every collection", () => {
  assert.ok(UBRANDS.length >= 24, `expected 24+ brands, got ${UBRANDS.length}`);
  for (const segment of ["men", "women", "kids", "unisex"] as const) {
    const category = segment === "women" ? "tops" : "tshirts";
    const brands = brandsFor(segment, category);
    assert.ok(brands.length >= (segment === "kids" ? 7 : 8), `${segment} wall too small: ${brands.length}`);
    const sizes = translatorSizes(brands[0], segment, category);
    const from = sizes[Math.floor(sizes.length / 2)];
    for (const to of brands) {
      const t = translateSize({ segment, category, fromBrandId: brands[0], fromSize: from, toBrandId: to });
      assert.ok(t.ok, `${segment} ${brands[0]}->${to}`);
      if (t.ok) assert.ok(t.best.size && t.best.score >= 0 && t.best.score <= 100);
    }
  }
  const sizesForBrand = new Set(PRODUCTS.filter((p) => p.brandId === "gap").map((p) => p.segment));
  assert.ok(sizesForBrand.size >= 3);
});

async function main() {
  const failures: string[] = [];
  for (const [name, fn] of tests) {
    try {
      await fn();
      passed += 1;
      console.log(`  ok  ${name}`);
    } catch (error) {
      failures.push(name);
      console.log(`FAIL  ${name}\n      ${(error as Error).message.split("\n").slice(0, 6).join("\n      ")}`);
    }
  }
  console.log(`\n${passed}/${tests.length} universal tests passed.`);
  if (failures.length > 0) process.exit(1);
}
void main();
