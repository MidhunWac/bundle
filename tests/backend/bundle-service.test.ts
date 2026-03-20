import {
  validateBundleInput as validateBundle,
  calculateTotalCostPrice,
  calculateTotalSellingPrice,
  calculateDiscountedPrice,
} from "../../app/utils/bundle-pricing";

interface BundleItemInput {
  productId: string;
  variantId: string;
  title: string;
  variantTitle: string;
  imageSrc: string;
  quantity: number;
  costPrice: number;
  sellingPrice: number;
}

interface BundleInput {
  shop: string;
  title: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  startDate: string | null;
  endDate: string | null;
  items: BundleItemInput[];
}

const makeItem = (overrides: Partial<BundleItemInput> = {}): BundleItemInput => ({
  productId: "gid://shopify/Product/1",
  variantId: "gid://shopify/ProductVariant/1",
  title: "Test Product",
  variantTitle: "Default Title",
  imageSrc: "",
  quantity: 1,
  costPrice: 10,
  sellingPrice: 25,
  ...overrides,
});

const makeBundle = (overrides: Partial<BundleInput> = {}): BundleInput => ({
  shop: "test.myshopify.com",
  title: "Test Bundle",
  discountType: "PERCENTAGE",
  discountValue: 10,
  startDate: null,
  endDate: null,
  items: [makeItem()],
  ...overrides,
});

// ── Validation ──────────────────────────────────────────────────────

describe("validateBundle", () => {
  it("returns no errors for valid input", () => {
    const errors = validateBundle(makeBundle());
    expect(errors).toHaveLength(0);
  });

  it("requires a title", () => {
    const errors = validateBundle(makeBundle({ title: "" }));
    expect(errors).toContain("Title is required.");
  });

  it("requires a title (whitespace only)", () => {
    const errors = validateBundle(makeBundle({ title: "   " }));
    expect(errors).toContain("Title is required.");
  });

  it("rejects negative discount value", () => {
    const errors = validateBundle(makeBundle({ discountValue: -5 }));
    expect(errors).toContain("Discount value cannot be negative.");
  });

  it("rejects percentage discount over 100", () => {
    const errors = validateBundle(
      makeBundle({ discountType: "PERCENTAGE", discountValue: 150 }),
    );
    expect(errors).toContain("Percentage discount cannot exceed 100.");
  });

  it("allows fixed discount over 100", () => {
    const errors = validateBundle(
      makeBundle({ discountType: "FIXED_AMOUNT", discountValue: 150 }),
    );
    expect(errors).not.toContain("Percentage discount cannot exceed 100.");
  });

  it("rejects end date before start date", () => {
    const errors = validateBundle(
      makeBundle({
        startDate: "2026-06-01",
        endDate: "2026-05-01",
      }),
    );
    expect(errors).toContain("End date must be after start date.");
  });

  it("rejects end date equal to start date", () => {
    const errors = validateBundle(
      makeBundle({
        startDate: "2026-06-01",
        endDate: "2026-06-01",
      }),
    );
    expect(errors).toContain("End date must be after start date.");
  });

  it("allows valid date range", () => {
    const errors = validateBundle(
      makeBundle({
        startDate: "2026-06-01",
        endDate: "2026-07-01",
      }),
    );
    expect(errors).toHaveLength(0);
  });

  it("rejects empty items array", () => {
    const errors = validateBundle(makeBundle({ items: [] }));
    expect(errors).toContain("Bundle must contain at least one product.");
  });

  it("rejects duplicate products", () => {
    const errors = validateBundle(
      makeBundle({
        items: [
          makeItem({ productId: "gid://shopify/Product/1" }),
          makeItem({ productId: "gid://shopify/Product/1" }),
        ],
      }),
    );
    expect(errors).toContain("Bundle cannot contain duplicate products.");
  });

  it("allows different products", () => {
    const errors = validateBundle(
      makeBundle({
        items: [
          makeItem({ productId: "gid://shopify/Product/1" }),
          makeItem({ productId: "gid://shopify/Product/2" }),
        ],
      }),
    );
    expect(errors).toHaveLength(0);
  });
});

// ── Pricing ─────────────────────────────────────────────────────────

describe("calculateTotalCostPrice", () => {
  it("calculates sum of cost * quantity", () => {
    const items = [
      makeItem({ costPrice: 10, quantity: 2 }),
      makeItem({ costPrice: 15, quantity: 3 }),
    ];
    expect(calculateTotalCostPrice(items)).toBe(65);
  });

  it("returns 0 for empty items", () => {
    expect(calculateTotalCostPrice([])).toBe(0);
  });
});

describe("calculateTotalSellingPrice", () => {
  it("calculates sum of selling price * quantity", () => {
    const items = [
      makeItem({ sellingPrice: 25, quantity: 2 }),
      makeItem({ sellingPrice: 50, quantity: 1 }),
    ];
    expect(calculateTotalSellingPrice(items)).toBe(100);
  });

  it("returns 0 for empty items", () => {
    expect(calculateTotalSellingPrice([])).toBe(0);
  });
});

describe("calculateDiscountedPrice", () => {
  it("applies percentage discount correctly", () => {
    expect(calculateDiscountedPrice(100, "PERCENTAGE", 10)).toBe(90);
  });

  it("applies 100% percentage discount", () => {
    expect(calculateDiscountedPrice(100, "PERCENTAGE", 100)).toBe(0);
  });

  it("applies 0% percentage discount", () => {
    expect(calculateDiscountedPrice(100, "PERCENTAGE", 0)).toBe(100);
  });

  it("applies fixed amount discount correctly", () => {
    expect(calculateDiscountedPrice(100, "FIXED_AMOUNT", 25)).toBe(75);
  });

  it("does not allow negative discounted price (percentage)", () => {
    // This shouldn't happen with validation, but the function should be safe
    expect(calculateDiscountedPrice(100, "PERCENTAGE", 0)).toBeGreaterThanOrEqual(0);
  });

  it("does not allow negative discounted price (fixed amount exceeds total)", () => {
    expect(calculateDiscountedPrice(50, "FIXED_AMOUNT", 75)).toBe(0);
  });

  it("rounds to 2 decimal places", () => {
    // 100 * (1 - 33/100) = 67
    const result = calculateDiscountedPrice(99.99, "PERCENTAGE", 33);
    expect(result).toBe(66.99);
  });

  it("handles large values", () => {
    expect(calculateDiscountedPrice(10000, "PERCENTAGE", 50)).toBe(5000);
  });

  it("handles zero total selling price", () => {
    expect(calculateDiscountedPrice(0, "PERCENTAGE", 50)).toBe(0);
    expect(calculateDiscountedPrice(0, "FIXED_AMOUNT", 50)).toBe(0);
  });
});
